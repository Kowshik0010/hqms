# app/models/staff_activity_log.py
import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.sql import func
from app.db.base import Base


class StaffActivityLog(Base):
    __tablename__ = "staff_activity_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=True)
    entity_id = Column(UUID(as_uuid=True), nullable=True)

    # RENAMED from 'details' to 'activity_details' (optional, 'details' is actually safe)
    # But to be consistent, rename if needed
    activity_details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(255), nullable=True)

    performed_at = Column(DateTime(timezone=True), server_default=func.now())
