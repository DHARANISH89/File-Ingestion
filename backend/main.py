from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.orm import Session
import os
from pathlib import Path
import json
from datetime import datetime
from typing import Dict, Any, List
import asyncio
import shutil
import uuid
import logging

from database import init_db, get_db, Upload, UploadStatus, ProcessingJob
from models import UploadResponse, UploadUpdate
from storage import save_file, delete_file, get_file_path
from validators import validate_file, validate_file_content, sanitize_filename
from errors import FileIngestionException, exception_to_http, UploadNotFoundException

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="File Ingestion Pipeline API",
    description="Async file processing service for multi-format data",
    version="1.0.0"
)

# Initialize database
init_db()

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handler for custom exceptions
@app.exception_handler(FileIngestionException)
async def file_ingestion_exception_handler(request, exc: FileIngestionException):
    return JSONResponse(
        status_code=400,
        content={
            "error": exc.code,
            "message": exc.message,
            "request": str(request.url)
        }
    )

# Create upload directory
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "ok",
        "service": "file-ingestion-pipeline",
        "timestamp": datetime.utcnow().isoformat()
    }


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload a file and initiate processing"""
    try:
        # Read file content
        content = await file.read()
        
        # Validate file
        validate_file(file.filename, len(content), file.content_type or "")
        
        # Sanitize filename
        safe_filename = sanitize_filename(file.filename)
        
        # Detect file type
        file_ext = Path(safe_filename).suffix.lower()
        file_type = detect_file_type(file_ext, file.content_type)
        
        # Validate file content
        if not validate_file_content(file_type, content):
            logger.warning(f"File content validation failed: {safe_filename}")
            raise FileIngestionException(
                f"File content validation failed for type {file_type}",
                "INVALID_FILE_CONTENT"
            )
        
        file_id = f"file_{uuid.uuid4().hex[:8]}"
        
        # Save file to storage
        file_path = save_file(file_id, safe_filename, content)
        logger.info(f"File saved: {file_id} - {safe_filename}")
        
        # Create database record
        upload = Upload(
            id=file_id,
            filename=safe_filename,
            file_type=file_type,
            status=UploadStatus.PROCESSING,
            size=len(content),
            file_path=file_path
        )
        db.add(upload)
        db.commit()
        db.refresh(upload)
        
        # Start async processing
        asyncio.create_task(process_file(file_id, file_path, file_type, db))
        
        logger.info(f"Upload initiated: {file_id}")
        return {
            "status": "success",
            "upload_id": file_id,
            "message": "File uploaded and processing started",
            "filename": safe_filename
        }
    
    except FileIngestionException as e:
        logger.error(f"File validation error: {e.message}")
        raise exception_to_http(e)
    except Exception as e:
        logger.error(f"Unexpected error during upload: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@app.get("/api/status/{upload_id}")
async def get_upload_status(upload_id: str, db: Session = Depends(get_db)):
    """Get current status of an upload"""
    try:
        upload = db.query(Upload).filter(Upload.id == upload_id).first()
        if not upload:
            raise UploadNotFoundException(upload_id)
        
        return {
            "id": upload.id,
            "filename": upload.filename,
            "type": upload.file_type,
            "status": upload.status.value,
            "size": upload.size,
            "created_at": upload.created_at.isoformat(),
            "updated_at": upload.updated_at.isoformat(),
            "preview": upload.preview,
            "schema": upload.schema,
            "error": upload.error
        }
    except FileIngestionException as e:
        raise exception_to_http(e)


@app.get("/api/uploads")
async def list_uploads(
    status: str = None,
    file_type: str = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """List all uploads with optional filtering"""
    try:
        query = db.query(Upload).order_by(Upload.created_at.desc())
        
        if status:
            query = query.filter(Upload.status == status)
        if file_type:
            query = query.filter(Upload.file_type == file_type)
        
        total = query.count()
        uploads = query.offset(skip).limit(limit).all()
        
        return {
            "count": len(uploads),
            "total": total,
            "skip": skip,
            "limit": limit,
            "uploads": [
                {
                    "id": u.id,
                    "filename": u.filename,
                    "type": u.file_type,
                    "status": u.status.value,
                    "size": u.size,
                    "created_at": u.created_at.isoformat(),
                    "updated_at": u.updated_at.isoformat(),
                    "preview": u.preview,
                    "schema": u.schema,
                    "error": u.error,
                    "row_count": u.row_count,
                    "column_count": u.column_count
                }
                for u in uploads
            ]
        }
    except Exception as e:
        logger.error(f"Error listing uploads: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to list uploads")


@app.delete("/api/uploads/{upload_id}")
async def delete_upload(upload_id: str, db: Session = Depends(get_db)):
    """Delete an upload and clean up storage"""
    try:
        upload = db.query(Upload).filter(Upload.id == upload_id).first()
        if not upload:
            raise UploadNotFoundException(upload_id)
        
        # Delete from storage
        delete_file(upload_id)
        logger.info(f"Files deleted from storage: {upload_id}")
        
        # Delete from database
        db.delete(upload)
        db.commit()
        
        logger.info(f"Upload deleted: {upload_id}")
        return {"status": "deleted", "upload_id": upload_id}
    except FileIngestionException as e:
        raise exception_to_http(e)
    except Exception as e:
        logger.error(f"Error deleting upload: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete upload")


def detect_file_type(extension: str, content_type: str) -> str:
    """Detect file type from extension and content-type"""
    type_map = {
        ".csv": "csv",
        ".xlsx": "excel",
        ".xls": "excel",
        ".json": "json",
        ".ndjson": "json",
        ".parquet": "parquet",
        ".pq": "parquet",
        ".txt": "text",
        ".log": "text",
        ".pdf": "pdf"
    }
    return type_map.get(extension, "unknown")


async def process_file(file_id: str, file_path: str, file_type: str, db: Session):
    """Process uploaded file based on type with error handling"""
    upload = None
    try:
        upload = db.query(Upload).filter(Upload.id == file_id).first()
        if not upload:
            logger.error(f"Upload record not found: {file_id}")
            return
        
        upload.status = UploadStatus.PROCESSING
        db.commit()
        
        logger.info(f"Processing started: {file_id} ({file_type})")
        
        if file_type == "csv":
            result = await process_csv(file_path)
        elif file_type == "excel":
            result = await process_excel(file_path)
        elif file_type == "json":
            result = await process_json(file_path)
        elif file_type == "parquet":
            result = await process_parquet(file_path)
        elif file_type == "text":
            result = await process_text(file_path)
        else:
            result = {"error": f"Unsupported file type: {file_type}"}
        
        if "error" in result:
            upload.status = UploadStatus.FAILED
            upload.error = result["error"]
            logger.error(f"Processing failed: {file_id} - {result['error']}")
        else:
            upload.status = UploadStatus.COMPLETED
            upload.preview = result.get("preview")
            upload.schema = result.get("schema")
            upload.row_count = result.get("row_count")
            upload.column_count = result.get("column_count")
            logger.info(f"Processing completed: {file_id}")
        
        db.commit()
    
    except Exception as e:
        logger.error(f"Unexpected error processing file {file_id}: {str(e)}")
        if upload:
            upload.status = UploadStatus.FAILED
            upload.error = f"Processing error: {str(e)}"
            db.commit()


async def process_csv(file_path: str) -> Dict[str, Any]:
    """Process CSV file with error handling"""
    try:
        import pandas as pd
        
        df = pd.read_csv(file_path)
        
        if len(df) == 0:
            return {"error": "CSV file is empty"}
        
        return {
            "preview": df.head(5).to_dict(orient="records"),
            "schema": {
                "columns": [
                    {
                        "name": col,
                        "type": str(df[col].dtype),
                        "nullable": bool(df[col].isnull().any()),
                        "unique_count": int(df[col].nunique()) if df[col].dtype == 'object' else None
                    }
                    for col in df.columns
                ],
                "row_count": len(df),
                "column_count": len(df.columns)
            },
            "row_count": len(df),
            "column_count": len(df.columns)
        }
    except Exception as e:
        return {"error": f"CSV processing error: {str(e)}"}


async def process_excel(file_path: str) -> Dict[str, Any]:
    """Process Excel file with error handling"""
    try:
        import pandas as pd
        
        df = pd.read_excel(file_path, sheet_name=0)
        
        if len(df) == 0:
            return {"error": "Excel sheet is empty"}
        
        return {
            "preview": df.head(5).to_dict(orient="records"),
            "schema": {
                "columns": [
                    {
                        "name": col,
                        "type": str(df[col].dtype),
                        "nullable": bool(df[col].isnull().any()),
                        "unique_count": int(df[col].nunique()) if df[col].dtype == 'object' else None
                    }
                    for col in df.columns
                ],
                "row_count": len(df),
                "column_count": len(df.columns)
            },
            "row_count": len(df),
            "column_count": len(df.columns)
        }
    except Exception as e:
        return {"error": f"Excel processing error: {str(e)}"}


async def process_json(file_path: str) -> Dict[str, Any]:
    """Process JSON file with error handling"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        if isinstance(data, list):
            if len(data) == 0:
                return {"error": "JSON array is empty"}
            records = data[:5]
            total_records = len(data)
        else:
            records = [data]
            total_records = 1
        
        return {
            "preview": records,
            "schema": {
                "type": "json",
                "records": total_records,
                "sample_keys": list(records[0].keys()) if isinstance(records[0], dict) else []
            },
            "row_count": total_records
        }
    except Exception as e:
        return {"error": f"JSON processing error: {str(e)}"}


async def process_parquet(file_path: str) -> Dict[str, Any]:
    """Process Parquet file with error handling"""
    try:
        import pandas as pd
        
        df = pd.read_parquet(file_path)
        
        if len(df) == 0:
            return {"error": "Parquet file is empty"}
        
        return {
            "preview": df.head(5).to_dict(orient="records"),
            "schema": {
                "columns": [
                    {
                        "name": col,
                        "type": str(df[col].dtype),
                        "nullable": bool(df[col].isnull().any()),
                        "unique_count": int(df[col].nunique()) if df[col].dtype == 'object' else None
                    }
                    for col in df.columns
                ],
                "row_count": len(df),
                "column_count": len(df.columns)
            },
            "row_count": len(df),
            "column_count": len(df.columns)
        }
    except Exception as e:
        return {"error": f"Parquet processing error: {str(e)}"}


async def process_text(file_path: str) -> Dict[str, Any]:
    """Process text/log files with error handling"""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            lines = f.readlines()
        
        if not lines:
            return {"error": "Text file is empty"}
        
        preview = lines[:20]
        
        return {
            "preview": preview,
            "schema": {
                "type": "text",
                "total_lines": len(lines),
                "preview_lines": len(preview)
            },
            "row_count": len(lines)
        }
    except Exception as e:
        return {"error": f"Text processing error: {str(e)}"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
