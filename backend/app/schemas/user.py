from pydantic import BaseModel, Field
from uuid import UUID
from datetime import datetime
from typing import Optional

from app.schemas.role import RoleResponse
from app.schemas.department import DepartmentResponse

from pydantic import BaseModel, Field
from uuid import UUID
from datetime import date
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    full_name: str
    email: str
    phone: Optional[str] = None
    alternative_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    password: str = Field(..., min_length=6, max_length=72)

    role_id: UUID
    department_id: Optional[UUID] = None

    blood_group: Optional[str] = None
    aadhaar_number: Optional[str] = None

    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None

    date_of_joining: Optional[date] = None

    degree: Optional[str] = None
    specialization: Optional[str] = None
    designation: Optional[str] = None
    license_number: Optional[str] = None
    registration_number: Optional[str] = None

    working_hours: Optional[dict] = None
    break_hours: Optional[dict] = None
    skills: Optional[list] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    alternative_phone: Optional[str] = None
    emergency_contact: Optional[str] = None

    role_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    is_active: Optional[bool] = None

    blood_group: Optional[str] = None
    aadhaar_number: Optional[str] = None

    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None

    date_of_joining: Optional[date] = None

    degree: Optional[str] = None
    specialization: Optional[str] = None
    license_number: Optional[str] = None
    registration_number: Optional[str] = None

    working_hours: Optional[dict] = None
    break_hours: Optional[dict] = None
    skills: Optional[list] = None


class UserResponse(BaseModel):
    id: UUID
    full_name: str
    email: str
    phone: Optional[str] = None
    alternative_phone: Optional[str] = None
    emergency_contact: Optional[str] = None

    is_active: bool
    last_login_at: Optional[datetime] = None

    blood_group: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None

    date_of_joining: Optional[date] = None
    employee_id: Optional[str] = None
    designation: Optional[str] = None

    degree: Optional[str] = None
    specialization: Optional[str] = None
    aadhaar_number: Optional[str] = None
    license_number: Optional[str] = None
    registration_number: Optional[str] = None

    working_hours: Optional[dict] = None
    break_hours: Optional[dict] = None
    skills: Optional[list] = None

    role: RoleResponse
    department: Optional[DepartmentResponse]

    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class ChangePassword(BaseModel):
    new_password: str = Field(..., min_length=6, max_length=72)
