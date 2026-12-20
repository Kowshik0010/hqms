# app/models/token_counter.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.db.base import Base


class TokenCounter(Base):
    __tablename__ = "token_counters"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True)
    counter_date = Column(DateTime(timezone=True), nullable=False)
    current_number = Column(Integer, default=0)
    token_prefix = Column(String(10), nullable=False)
    is_reset = Column(Boolean, default=False)
    reset_at = Column(DateTime(timezone=True), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())