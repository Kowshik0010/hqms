from pydantic import BaseModel, Field
from uuid import UUID
from datetime import datetime
from typing import Optional

class DepartmentBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    token_prefix: str = "TKN"
    reset_daily: bool = True
    average_service_time: Optional[int] = 15
    max_concurrent: Optional[int] = 3
    emergency_weight: Optional[int] = 10
    age_weight: Optional[int] = 2
    waiting_time_weight: Optional[int] = 1
    is_active: bool = True

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    token_prefix: Optional[str] = None
    reset_daily: Optional[bool] = None
    average_service_time: Optional[int] = None
    max_concurrent: Optional[int] = None
    emergency_weight: Optional[int] = None
    age_weight: Optional[int] = None
    waiting_time_weight: Optional[int] = None
    is_active: Optional[bool] = None

class DepartmentResponse(DepartmentBase):
    id: UUID
    current_token_number: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True