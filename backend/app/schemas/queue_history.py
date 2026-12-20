from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any

class QueueHistoryBase(BaseModel):
    action: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    old_priority: Optional[float] = None
    new_priority: Optional[float] = None
    old_position: Optional[int] = None
    new_position: Optional[int] = None
    reason: Optional[str] = None
    history_metadata: Optional[Dict[str, Any]] = None

class QueueHistoryCreate(QueueHistoryBase):
    queue_id: UUID
    visit_id: UUID
    performed_by: Optional[UUID] = None
    performed_by_role: Optional[str] = None

class QueueHistoryResponse(QueueHistoryBase):
    id: UUID
    queue_id: UUID
    visit_id: UUID
    performed_by: Optional[UUID] = None
    performed_by_role: Optional[str] = None
    performed_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
