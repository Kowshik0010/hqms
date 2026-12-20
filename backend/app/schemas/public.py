from pydantic import BaseModel, Field
from typing import Optional
from uuid import UUID
from datetime import date

class PublicTokenRequest(BaseModel):
    # If existing patient
    patient_mrd: Optional[str] = Field(None, description="Existing Patient MRD number (e.g. PAT123456)")
    
    # If new patient - Full Details Parity with Add Patient
    full_name: Optional[str] = None
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    age: Optional[int] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    address: Optional[str] = None

class PublicTokenResponse(BaseModel):
    token_number: str
    patient_name: str
    patient_mrd: str
    department_name: str
    estimated_wait_time: int # in minutes
    visit_id: UUID
