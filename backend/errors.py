from fastapi import HTTPException, status
from typing import Optional


class FileIngestionException(Exception):
    """Base exception for file ingestion errors"""
    def __init__(self, message: str, code: str = "UNKNOWN_ERROR"):
        self.message = message
        self.code = code
        super().__init__(self.message)


class FileSizeException(FileIngestionException):
    """Exception for files exceeding size limits"""
    def __init__(self, size: int, max_size: int):
        message = f"File size {size} bytes exceeds maximum {max_size} bytes"
        super().__init__(message, "FILE_TOO_LARGE")


class UnsupportedFileTypeException(FileIngestionException):
    """Exception for unsupported file types"""
    def __init__(self, file_type: str):
        message = f"File type '{file_type}' is not supported"
        super().__init__(message, "UNSUPPORTED_FILE_TYPE")


class FileProcessingException(FileIngestionException):
    """Exception during file processing"""
    def __init__(self, message: str):
        super().__init__(message, "PROCESSING_ERROR")


class UploadNotFoundException(FileIngestionException):
    """Exception when upload is not found"""
    def __init__(self, upload_id: str):
        message = f"Upload '{upload_id}' not found"
        super().__init__(message, "NOT_FOUND")


def exception_to_http(exc: FileIngestionException) -> HTTPException:
    """Convert custom exception to HTTP exception"""
    status_map = {
        "FILE_TOO_LARGE": status.HTTP_413_PAYLOAD_TOO_LARGE,
        "UNSUPPORTED_FILE_TYPE": status.HTTP_422_UNPROCESSABLE_ENTITY,
        "PROCESSING_ERROR": status.HTTP_500_INTERNAL_SERVER_ERROR,
        "NOT_FOUND": status.HTTP_404_NOT_FOUND,
    }
    
    http_status = status_map.get(exc.code, status.HTTP_500_INTERNAL_SERVER_ERROR)
    return HTTPException(status_code=http_status, detail=exc.message)
