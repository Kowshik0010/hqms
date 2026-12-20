# app/models/vital.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base


class Vital(Base):
    __tablename__ = "vitals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    visit_id = Column(UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False, index=True)
    
    # Vitals
    temperature = Column(String(10), nullable=True)
    blood_pressure = Column(String(20), nullable=True)
    sugar_level = Column(String(20), nullable=True)
    pulse = Column(String(10), nullable=True)
    spo2 = Column(String(10), nullable=True)
    pain_score = Column(Integer, nullable=True)
    severity = Column(String(20), nullable=True)  # low, medium, high
    
    # Recorded by
    recorded_by = Column(UUID(as_uuid=True), nullable=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), nullable=True)
    updated_by = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    visit = relationship("Visit", foreign_keys=[visit_id])