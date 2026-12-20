# app/models/user.py
import uuid
from sqlalchemy import (
    Column,
    Date,
    Index,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Float,
)
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # Basic Information
    employee_id = Column(
        String(50), unique=True, nullable=False, index=True
    )  # Staff ID
    full_name = Column(String(120), nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    alternative_phone = Column(String(20), nullable=True)

    # Authentication
    password_hash = Column(String(255), nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    must_reset_password = Column(Boolean, default=True)

    # Role & Department
    role_id = Column(UUID(as_uuid=True), ForeignKey("roles.id"), nullable=False)
    department_id = Column(
        UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True
    )

    # Professional Information
    designation = Column(
        String(100), nullable=True
    )  # Senior Doctor, Junior Doctor, etc.
    specialization = Column(
        String(100), nullable=True
    )  # Cardiologist, Neurologist, etc.
    qualifications = Column(JSON, nullable=True)  # ["MBBS", "MD", "DM"] as JSON array
    license_number = Column(String(100), nullable=True)
    registration_number = Column(
        String(100), nullable=True
    )  # Medical council registration

    # Work Management
    is_available = Column(
        Boolean, default=True, index=True
    )  # Available for consultation
    is_active = Column(Boolean, default=True, index=True)
    max_parallel_patients = Column(Integer, default=1)  # For doctors/nurses
    current_patient_count = Column(Integer, default=0)  # Current patients being handled
    consultation_fee = Column(Float, nullable=True)  # For doctors

    # Working Hours (JSON)
    working_hours = Column(
        JSON, nullable=True
    )  # {"monday": "9AM-5PM", "tuesday": "9AM-5PM"}
    break_hours = Column(JSON, nullable=True)  # {"lunch": "1PM-2PM"}

    # Personal Information
    blood_group = Column(String(5), nullable=True)
    aadhaar_number = Column(String(12), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(10), nullable=True)
    address = Column(String(255), nullable=True)
    emergency_contact = Column(String(20), nullable=True)

    # Employment
    date_of_joining = Column(Date, nullable=True)
    date_of_leaving = Column(Date, nullable=True)
    is_contract_employee = Column(Boolean, default=False)

    # Skills (JSON for flexibility)
    skills = Column(JSON, nullable=True)  # ["Emergency Care", "ICU", "Pediatrics"]

    @property
    def degree(self):
        if self.qualifications and len(self.qualifications) > 0:
            return self.qualifications[0]
        return None

    # Additional
    profile_image_url = Column(String(255), nullable=True)
    signature_url = Column(
        String(255), nullable=True
    )  # Digital signature for prescriptions
    notes = Column(String(255), nullable=True)

    # Audit
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(UUID(as_uuid=True), nullable=True)
    updated_by = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    role = relationship("Role", back_populates="users")
    department = relationship("Department", back_populates="users")

    # Indexes for performance
    __table_args__ = (
        Index("idx_user_role_active", "role_id", "is_active"),
        Index("idx_user_department_available", "department_id", "is_available"),
        Index("idx_user_employee_id", "employee_id"),
    )
