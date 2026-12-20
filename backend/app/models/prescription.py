# app/models/prescription.py
import uuid
from sqlalchemy import Column, String, Text, ForeignKey, Boolean, DateTime, Float, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    visit_id = Column(UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False, index=True)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False, index=True)
    
    medicine_name = Column(String(200), nullable=False)
    dosage = Column(String(50), nullable=True)     # e.g. 500mg
    frequency = Column(String(100), nullable=True)  # e.g. 1-0-1
    duration = Column(String(50), nullable=True)   # e.g. 5 days
    
    # Billing fields
    unit_price = Column(Float, default=0.0)
    quantity = Column(Integer, default=1)
    total_price = Column(Float, default=0.0)
    is_billed = Column(Boolean, default=False)
    payment_method = Column(String(50), nullable=True) # Cash, UPI, Card
    
    notes = Column(Text, nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True)
    
    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, default=False)

    # Relationships
    visit = relationship("Visit", foreign_keys=[visit_id])
    patient = relationship("Patient", foreign_keys=[patient_id])
    department = relationship("Department", foreign_keys=[department_id])
