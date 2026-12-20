from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional

class DiagnosisBase(BaseModel):
    diagnosis_type: Optional[str] = "provisional"
    description: str
    icd_code: Optional[str] = None

class DiagnosisCreate(DiagnosisBase):
    visit_id: UUID
    patient_id: UUID

class DiagnosisUpdate(BaseModel):
    diagnosis_type: Optional[str] = None
    description: Optional[str] = None
    icd_code: Optional[str] = None

class DiagnosisResponse(DiagnosisBase):
    id: UUID
    visit_id: UUID
    patient_id: UUID
    created_at: datetime
    department_name: Optional[str] = "General"
    
    model_config = ConfigDict(from_attributes=True)
