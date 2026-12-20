# app/models/staff_schedule.py
import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean, Time
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.db.base import Base


class StaffSchedule(Base):
    """Track staff shifts and availability"""

    __tablename__ = "staff_schedules"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    shift_date = Column(DateTime(timezone=True), nullable=False)
    shift_start = Column(Time, nullable=False)
    shift_end = Column(Time, nullable=False)
    break_start = Column(Time, nullable=True)
    break_end = Column(Time, nullable=True)

    is_present = Column(Boolean, default=True)
    is_on_leave = Column(Boolean, default=False)
    leave_reason = Column(String(255), nullable=True)

    # Department assigned for this shift (if different from default)
    assigned_department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
