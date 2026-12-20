# app/models/visit.py
import uuid
from sqlalchemy import (
    Column,
    String,
    Integer,
    DateTime,
    ForeignKey,
    Boolean,
    Text,
    Float,
)
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base


class Visit(Base):
    __tablename__ = "visits"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)
    visit_number = Column(String(50), unique=True, nullable=False, index=True)
    token_number = Column(String(50), nullable=True, index=True) # Main Global Token

    # Visit Information
    visit_type = Column(String(50), nullable=False, default="OPD")
    visit_source = Column(String(50), default="walk_in")
    complaint = Column(Text, nullable=True)
    symptoms = Column(JSON, nullable=True)

    # Triage
    triage_level = Column(Integer, nullable=True)  # 1-5
    triage_notes = Column(Text, nullable=True)
    triage_by = Column(UUID(as_uuid=True), nullable=True)
    triage_time = Column(DateTime(timezone=True), nullable=True)

    # Priority Score
    priority_score = Column(Float, default=0)
    priority_calculated_at = Column(DateTime(timezone=True), nullable=True)

    # Status
    status = Column(String(30), default="registered", index=True)

    # Department Tracking
    current_department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )
    initial_department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )

    # Timing
    registration_time = Column(DateTime(timezone=True), server_default=func.now())
    triage_completed_time = Column(DateTime(timezone=True), nullable=True)
    queue_entry_time = Column(DateTime(timezone=True), nullable=True)
    called_time = Column(DateTime(timezone=True), nullable=True)
    start_time = Column(DateTime(timezone=True), nullable=True)
    completion_time = Column(DateTime(timezone=True), nullable=True)
    discharge_time = Column(DateTime(timezone=True), nullable=True)

    # Wait Time Analytics
    total_wait_time = Column(Integer, default=0)
    triage_wait_time = Column(Integer, default=0)
    queue_wait_time = Column(Integer, default=0)
    consultation_duration = Column(Integer, default=0)

    # Appointment
    appointment_id = Column(UUID(as_uuid=True), nullable=True)
    scheduled_time = Column(DateTime(timezone=True), nullable=True)
    is_walk_in = Column(Boolean, default=True)

    # Additional - RENAMED from 'metadata' to 'visit_metadata'
    visit_metadata = Column(JSON, nullable=True)
    special_notes = Column(Text, nullable=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), nullable=True)
    updated_by = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    patient = relationship("Patient", foreign_keys=[patient_id])
    current_department = relationship(
        "Department", foreign_keys=[current_department_id]
    )
