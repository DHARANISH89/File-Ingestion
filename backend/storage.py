import os
import shutil
from pathlib import Path
from typing import Optional

# Storage configuration
STORAGE_DIR = os.getenv("STORAGE_DIR", "uploads")
Path(STORAGE_DIR).mkdir(exist_ok=True)


def save_file(file_id: str, filename: str, content: bytes) -> str:
    """Save uploaded file to storage"""
    file_dir = Path(STORAGE_DIR) / file_id
    file_dir.mkdir(parents=True, exist_ok=True)
    
    file_path = file_dir / filename
    with open(file_path, "wb") as f:
        f.write(content)
    
    return str(file_path)


def get_file_path(file_id: str, filename: str) -> Optional[str]:
    """Get path to stored file"""
    file_path = Path(STORAGE_DIR) / file_id / filename
    return str(file_path) if file_path.exists() else None


def delete_file(file_id: str) -> bool:
    """Delete file from storage"""
    file_dir = Path(STORAGE_DIR) / file_id
    try:
        shutil.rmtree(file_dir)
        return True
    except Exception as e:
        print(f"Error deleting file: {e}")
        return False


def cleanup_old_files(days: int = 30) -> int:
    """Clean up files older than specified days (optional maintenance task)"""
    import time
    cutoff_time = time.time() - (days * 24 * 60 * 60)
    deleted_count = 0
    
    storage_path = Path(STORAGE_DIR)
    for file_dir in storage_path.iterdir():
        if file_dir.is_dir() and file_dir.stat().st_mtime < cutoff_time:
            shutil.rmtree(file_dir)
            deleted_count += 1
    
    return deleted_count
