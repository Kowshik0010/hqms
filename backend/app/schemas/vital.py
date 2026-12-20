from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional

class VitalBase(BaseModel):
    temperature: Optional[str] = None
    blood_pressure: Optional[str] = None
    sugar_level: Optional[str] = None
    pulse: Optional[str] = None
    spo2: Optional[str] = None
    pain_score: Optional[int] = None
    severity: Optional[str] = None

class VitalCreate(VitalBase):
    visit_id: UUID

class VitalUpdate(VitalBase):
    pass

class VitalResponse(VitalBase):
    id: UUID
    visit_id: UUID
    recorded_by: Optional[UUID] = None
    recorded_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
