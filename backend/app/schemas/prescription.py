from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional

class PrescriptionBase(BaseModel):
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    unit_price: Optional[float] = 0.0
    quantity: Optional[int] = 1
    notes: Optional[str] = None

class PrescriptionCreate(PrescriptionBase):
    visit_id: UUID
    patient_id: UUID
    department_id: Optional[UUID] = None

class PrescriptionUpdate(BaseModel):
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    unit_price: Optional[float] = None
    quantity: Optional[int] = None
    is_billed: Optional[bool] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None

class PrescriptionResponse(PrescriptionBase):
    id: UUID
    visit_id: UUID
    patient_id: UUID
    department_id: Optional[UUID] = None
    department_name: Optional[str] = "General"
    total_price: float
    is_billed: bool
    payment_method: Optional[str] = None
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
