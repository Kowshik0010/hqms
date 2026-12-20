# app/models/department_visit_log.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.sql import func
from app.db.base import Base


class DepartmentVisitLog(Base):
    __tablename__ = "department_visit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    visit_id = Column(
        UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False, index=True
    )
    department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=False
    )
    queue_id = Column(UUID(as_uuid=True), ForeignKey("queues.id"), nullable=True)

    sequence_number = Column(Integer, nullable=False)
    token_number = Column(String(50), nullable=True)
    status = Column(String(30), default="pending")

    # Timeline
    entered_at = Column(DateTime(timezone=True), server_default=func.now())
    queue_assigned_at = Column(DateTime(timezone=True), nullable=True)
    called_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    exited_at = Column(DateTime(timezone=True), nullable=True)

    # Duration
    waiting_duration = Column(Integer, default=0)
    service_duration = Column(Integer, default=0)
    total_duration = Column(Integer, default=0)

    # Staff
    called_by = Column(UUID(as_uuid=True), nullable=True)
    handled_by = Column(UUID(as_uuid=True), nullable=True)

    # Data - RENAMED from 'department_data' to 'dept_data' (optional, but 'data' is also safe)
    dept_data = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)

    # Routing
    next_department_id = Column(UUID(as_uuid=True), nullable=True)
    previous_department_id = Column(UUID(as_uuid=True), nullable=True)
    auto_routed = Column(Boolean, default=False)
    is_ready_for_discharge = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
