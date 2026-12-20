# app/models/department.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    code = Column(String(20), unique=True, nullable=False)  # OPD, ER, LAB, PHARMACY
    description = Column(String(255), nullable=True)

    # Queue Configuration
    token_prefix = Column(String(10), nullable=False, default="TKN")
    current_token_number = Column(Integer, default=0)
    reset_daily = Column(Boolean, default=True)
    average_service_time = Column(Integer, default=15)  # minutes
    max_concurrent = Column(Integer, default=3)

    # Priority Weights
    emergency_weight = Column(Integer, default=10)
    age_weight = Column(Integer, default=2)
    waiting_time_weight = Column(Integer, default=1)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    users = relationship("User", back_populates="department")
