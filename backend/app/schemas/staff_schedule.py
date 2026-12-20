from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime, time
from typing import Optional

class StaffScheduleBase(BaseModel):
    shift_date: datetime
    shift_start: time
    shift_end: time
    break_start: Optional[time] = None
    break_end: Optional[time] = None
    is_present: bool = True
    is_on_leave: bool = False
    leave_reason: Optional[str] = None
    assigned_department_id: Optional[UUID] = None

class StaffScheduleCreate(StaffScheduleBase):
    user_id: UUID

class StaffScheduleUpdate(BaseModel):
    shift_start: Optional[time] = None
    shift_end: Optional[time] = None
    break_start: Optional[time] = None
    break_end: Optional[time] = None
    is_present: Optional[bool] = None
    is_on_leave: Optional[bool] = None
    leave_reason: Optional[str] = None
    assigned_department_id: Optional[UUID] = None

class StaffScheduleResponse(StaffScheduleBase):
    id: UUID
    user_id: UUID
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
