# app/models/queue.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base


class Queue(Base):
    __tablename__ = "queues"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    visit_id = Column(
        UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False, index=True
    )
    department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=False, index=True
    )

    # Token Information
    token_number = Column(String(50), nullable=False)
    token_date = Column(DateTime(timezone=True), server_default=func.now())
    token_year = Column(Integer, nullable=False)
    token_month = Column(Integer, nullable=False)
    token_day = Column(Integer, nullable=False)

    # Priority
    priority_score = Column(Float, default=0)
    priority_calculated_at = Column(DateTime(timezone=True), nullable=True)

    # Queue Position
    queue_position = Column(Integer, nullable=True)

    # Status
    status = Column(String(20), default="waiting", index=True)
    payment_status = Column(String(20), default="none", index=True) # none, pending, paid
    payment_amount = Column(Float, default=0.0)

    # Timing
    entered_at = Column(DateTime(timezone=True), server_default=func.now())
    called_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    skipped_at = Column(DateTime(timezone=True), nullable=True)

    # Staff Assignment
    called_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    handled_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

    caller = relationship("User", foreign_keys=[called_by])
    handler = relationship("User", foreign_keys=[handled_by])

    # Duration
    waiting_duration = Column(Integer, default=0)
    service_duration = Column(Integer, default=0)

    # Department Sequence
    department_sequence = Column(Integer, default=1)

    # Additional
    notes = Column(String(2000), nullable=True)
    moved_to_dept_id = Column(UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True)
    is_active = Column(Boolean, default=True, index=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), nullable=True)
    updated_by = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    visit = relationship("Visit", foreign_keys=[visit_id])
    department = relationship("Department", foreign_keys=[department_id])
