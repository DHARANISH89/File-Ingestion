import os
from pathlib import Path
from typing import Tuple
from errors import FileSizeException, UnsupportedFileTypeException

# Configuration
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 100 * 1024 * 1024))  # 100MB default
SUPPORTED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".json", ".ndjson", ".parquet", ".pq", ".txt", ".log", ".pdf"}


def validate_file(filename: str, file_size: int, content_type: str) -> Tuple[bool, str]:
    """Validate uploaded file"""
    
    if not filename:
        return False, "Filename is required"
    
    if file_size == 0:
        return False, "File is empty"
    
    if file_size > MAX_FILE_SIZE:
        raise FileSizeException(file_size, MAX_FILE_SIZE)
    
    # Check extension
    file_ext = Path(filename).suffix.lower()
    if file_ext not in SUPPORTED_EXTENSIONS:
        raise UnsupportedFileTypeException(file_ext)
    
    return True, "File validation passed"


def validate_file_content(file_type: str, content: bytes) -> bool:
    """Validate file content (magic bytes, etc.)"""
    if file_type == "json":
        try:
            import json
            json.loads(content.decode('utf-8'))
            return True
        except:
            return False
    
    elif file_type == "csv":
        try:
            content.decode('utf-8')
            return True
        except:
            return False
    
    elif file_type == "parquet":
        # Check parquet magic bytes
        return content.startswith(b"PAR1")
    
    elif file_type == "excel":
        # Check Excel zip signature
        return content.startswith(b"PK\x03\x04") or content.startswith(b"D0CF11E0")
    
    return True


def sanitize_filename(filename: str) -> str:
    """Sanitize filename to prevent path traversal attacks"""
    return Path(filename).name
