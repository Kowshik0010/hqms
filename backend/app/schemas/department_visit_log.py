from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any

class DepartmentVisitLogBase(BaseModel):
    status: str = "pending"
    waiting_duration: int = 0
    service_duration: int = 0
    total_duration: int = 0
    dept_data: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None
    auto_routed: bool = False

class DepartmentVisitLogCreate(DepartmentVisitLogBase):
    visit_id: UUID
    department_id: UUID
    queue_id: Optional[UUID] = None
    sequence_number: int
    token_number: Optional[str] = None
    next_department_id: Optional[UUID] = None
    previous_department_id: Optional[UUID] = None

class DepartmentVisitLogUpdate(BaseModel):
    status: Optional[str] = None
    dept_data: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None
    called_by: Optional[UUID] = None
    handled_by: Optional[UUID] = None
    next_department_id: Optional[UUID] = None

class DepartmentVisitLogResponse(DepartmentVisitLogBase):
    id: UUID
    visit_id: UUID
    department_id: UUID
    queue_id: Optional[UUID] = None
    sequence_number: int
    token_number: Optional[str] = None
    called_by: Optional[UUID] = None
    handled_by: Optional[UUID] = None
    entered_at: datetime
    queue_assigned_at: Optional[datetime] = None
    called_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    exited_at: Optional[datetime] = None
    next_department_id: Optional[UUID] = None
    previous_department_id: Optional[UUID] = None

    model_config = ConfigDict(from_attributes=True)
