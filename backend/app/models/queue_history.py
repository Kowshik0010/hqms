# app/models/queue_history.py
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Float, Text
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.sql import func
from app.db.base import Base


class QueueHistory(Base):
    __tablename__ = "queue_histories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    queue_id = Column(UUID(as_uuid=True), ForeignKey("queues.id"), nullable=False)
    visit_id = Column(UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False)

    action = Column(String(50), nullable=False)
    old_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=True)
    old_priority = Column(Float, nullable=True)
    new_priority = Column(Float, nullable=True)
    old_position = Column(Integer, nullable=True)
    new_position = Column(Integer, nullable=True)

    performed_by = Column(UUID(as_uuid=True), nullable=True)
    performed_by_role = Column(String(50), nullable=True)
    performed_at = Column(DateTime(timezone=True), server_default=func.now())

    reason = Column(String(255), nullable=True)
    # RENAMED from 'metadata' to 'history_metadata'
    history_metadata = Column(JSON, nullable=True)
