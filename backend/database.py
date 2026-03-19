from sqlalchemy import create_engine, Column, String, Integer, Float, DateTime, JSON, Enum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import enum
import os

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./test.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class UploadStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class Upload(Base):
    """Database model for uploaded files"""
    __tablename__ = "uploads"

    id = Column(String, primary_key=True, index=True)
    filename = Column(String, index=True)
    file_type = Column(String)
    status = Column(Enum(UploadStatus), default=UploadStatus.PENDING, index=True)
    size = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    preview = Column(JSON, nullable=True)
    schema = Column(JSON, nullable=True)
    error = Column(String, nullable=True)
    file_path = Column(String, nullable=True)
    row_count = Column(Integer, nullable=True)
    column_count = Column(Integer, nullable=True)


class ProcessingJob(Base):
    """Database model for tracking processing jobs"""
    __tablename__ = "processing_jobs"

    id = Column(String, primary_key=True, index=True)
    upload_id = Column(String, index=True)
    status = Column(String, default="queued", index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    processing_time = Column(Float, nullable=True)  # in seconds
    error_message = Column(String, nullable=True)


class DataSource(Base):
    """Database model for processed datasets available for querying"""
    __tablename__ = "data_sources"

    id = Column(String, primary_key=True, index=True)
    upload_id = Column(String, index=True)
    name = Column(String)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    table_name = Column(String, unique=True)  # Table name in data warehouse
    column_definitions = Column(JSON)  # Schema of the table
    row_count = Column(Integer)
    size_bytes = Column(Integer)
    is_indexed = Column(Integer, default=0)


# Create all tables
def init_db():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
