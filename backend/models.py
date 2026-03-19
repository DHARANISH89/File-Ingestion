from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class UploadStatusEnum(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class UploadBase(BaseModel):
    filename: str
    file_type: str
    size: int


class UploadCreate(UploadBase):
    pass


class UploadUpdate(BaseModel):
    status: Optional[UploadStatusEnum] = None
    preview: Optional[List[Dict[str, Any]]] = None
    schema: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    row_count: Optional[int] = None
    column_count: Optional[int] = None


class UploadResponse(UploadBase):
    id: str
    status: UploadStatusEnum
    created_at: datetime
    updated_at: datetime
    preview: Optional[List[Dict[str, Any]]] = None
    schema: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

    class Config:
        from_attributes = True


class DataSourceCreate(BaseModel):
    upload_id: str
    name: str
    description: Optional[str] = None
    column_definitions: List[Dict[str, Any]]
    row_count: int
    size_bytes: int


class DataSourceResponse(BaseModel):
    id: str
    upload_id: str
    name: str
    description: Optional[str]
    created_at: datetime
    table_name: str
    column_definitions: List[Dict[str, Any]]
    row_count: int
    size_bytes: int
    is_indexed: bool

    class Config:
        from_attributes = True
