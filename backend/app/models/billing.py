# app/models/billing.py
import uuid
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import Base

class Bill(Base):
    __tablename__ = "bills"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    visit_id = Column(UUID(as_uuid=True), ForeignKey("visits.id"), nullable=False, index=True)
    invoice_number = Column(String(50), unique=True, nullable=False, index=True)
    
    total_amount = Column(Float, default=0.0)
    status = Column(String(30), default="pending") # pending, paid, cancelled
    payment_method = Column(String(50), nullable=True) # cash, card, insurance
    
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    paid_at = Column(DateTime(timezone=True), nullable=True)
    generated_by = Column(UUID(as_uuid=True), nullable=True)
    
    visit = relationship("Visit")
    items = relationship("BillItem", back_populates="bill", cascade="all, delete-orphan")

class BillItem(Base):
    __tablename__ = "bill_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("bills.id"), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id"), nullable=True)
    
    item_name = Column(String(200), nullable=False)
    category = Column(String(50), default="service") # service, medication, laboratory
    quantity = Column(Float, default=1.0)
    unit_price = Column(Float, default=0.0)
    amount = Column(Float, default=0.0) # Total for this line (qty * unit_price)
    is_paid = Column(Boolean, default=False)
    payment_method = Column(String(50), nullable=True) # Cash, UPI, Card
    prescription_id = Column(UUID(as_uuid=True), ForeignKey("prescriptions.id"), nullable=True)
    
    bill = relationship("Bill", back_populates="items")
    prescription = relationship("Prescription")

    department = relationship("Department")
