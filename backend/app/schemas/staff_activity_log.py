from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any

class StaffActivityLogBase(BaseModel):
    action: str
    entity_type: Optional[str] = None
    entity_id: Optional[UUID] = None
    activity_details: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

class StaffActivityLogCreate(StaffActivityLogBase):
    user_id: UUID

class StaffActivityLogResponse(StaffActivityLogBase):
    id: UUID
    user_id: UUID
    performed_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
