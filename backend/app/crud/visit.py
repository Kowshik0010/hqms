# app/crud/visit.py
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_
from app.models.visit import Visit
from app.models.patient import Patient
from app.models.queue import Queue
from app.models.vital import Vital
from app.models.billing import Bill, BillItem
from app.crud import common as COMMON
import uuid
from typing import Optional
from datetime import datetime


def generate_visit_number(visit_type: str = "OPD"):
    """Generate unique visit number: OPD-2026-0001"""
    year = datetime.now().year
    prefix = visit_type[:3].upper()

    # Since we don't have direct db access here, this will be handled in create
    return f"{prefix}-{year}-"  # Will append number in create


def create_visit(db: Session, data: dict):
    try:
        # Generate visit number with sequence
        year = datetime.now().year
        prefix = data.get("visit_type", "OPD")[:3].upper()

        # Get last visit number for this year and type
        last_visit = (
            db.query(Visit)
            .filter(
                Visit.visit_number.like(f"{prefix}-{year}-%"), Visit.is_deleted == False
            )
            .order_by(Visit.visit_number.desc())
            .first()
        )

        if last_visit:
            last_num = int(last_visit.visit_number.split("-")[-1])
            new_num = last_num + 1
        else:
            new_num = 1

        data["visit_number"] = f"{prefix}-{year}-{new_num:04d}"

        # Set defaults
        if "status" not in data:
            data["status"] = "registered"
        if "triage_level" not in data:
            data["triage_level"] = 5
        if "priority_score" not in data:
            data["priority_score"] = 0

        from app.crud.queue import generate_main_token
        data["token_number"] = generate_main_token(db)
        
        visit = COMMON.create(db, Visit, data)

        db.commit()
        db.refresh(visit)

        return visit

    except Exception as e:
        db.rollback()
        raise e


from sqlalchemy.orm import Session, joinedload

def get_visits(db: Session, skip: int = 0, limit: int = 100, status: str = None):
    query = db.query(Visit).options(joinedload(Visit.patient)).filter(Visit.is_deleted == False)

    if status:
        query = query.filter(Visit.status == status)

    return query.order_by(Visit.created_at.desc()).offset(skip).limit(limit).all()


def get_visit_by_id(db: Session, visit_id: str):
    return COMMON.get_one(db, Visit, visit_id)


def get_visits_by_patient(db: Session, patient_id: str):
    return (
        db.query(Visit)
        .filter(Visit.patient_id == patient_id, Visit.is_deleted == False)
        .order_by(Visit.created_at.desc())
        .all()
    )


def get_active_visits(db: Session):
    return (
        db.query(Visit)
        .filter(
            Visit.status.in_(["registered", "waiting", "called", "in_progress"]),
            Visit.is_deleted == False,
        )
        .order_by(Visit.created_at.desc())
        .all()
    )


def update_visit(db: Session, visit, data: dict):
    try:
        updated = COMMON.update(db, visit, data)

        db.commit()
        db.refresh(updated)

        return updated

    except Exception as e:
        db.rollback()
        raise e


def delete_visit(db: Session, visit):
    try:
        COMMON.soft_delete(db, visit)
        db.commit()
        return None
    except Exception as e:
        db.rollback()
        raise e


def get_visit_with_details(db: Session, visit_id: str):
    visit = get_visit_by_id(db, visit_id)
    if not visit:
        return None

    # Get patient details
    patient = db.query(Patient).filter(Patient.id == visit.patient_id).first()

    # Get current queue
    queue = (
        db.query(Queue)
        .filter(
            Queue.visit_id == visit.id,
            Queue.is_deleted == False,
        )
        .order_by(Queue.created_at.desc())
        .first()
    )

    from app.models.user import User
    from app.models.department import Department
    creator = db.query(User).filter(User.id == queue.created_by).first() if queue and queue.created_by else None
    dept = db.query(Department).filter(Department.id == queue.department_id).first() if queue and queue.department_id else None

    # Get latest vitals
    vitals = (
        db.query(Vital)
        .filter(Vital.visit_id == visit.id, Vital.is_deleted == False)
        .order_by(Vital.created_at.desc())
        .first()
    )

    data = {
        "id": visit.id,
        "visit_number": visit.visit_number,
        "visit_type": visit.visit_type,
        "status": visit.status,
        "active_queue_id": queue.id if queue else None,
        "complaint": visit.complaint,
        "triage_level": visit.triage_level or 5,
        "priority_score": visit.priority_score or queue.priority_score if queue else 5,
        "patient": (
            {
                "id": patient.id,
                "patient_id": patient.patient_id,
                "full_name": patient.full_name,
                "phone": patient.phone,
                "age": patient.age,
            }
            if patient
            else None
        ),
        "current_queue": (
            {
                "token_number": queue.token_number,
                "main_token": visit.token_number,
                "status": queue.status,
                "priority_score": queue.priority_score,
                "assigned_by_name": creator.full_name if creator else "Reception",
                "department_name": dept.name if dept else "OPD",
            }
            if queue
            else None
        ),
        "vitals": (
            {
                "blood_pressure": vitals.blood_pressure,
                "temperature": vitals.temperature,
                "pulse": vitals.pulse,
                "spo2": vitals.spo2,
            }
            if vitals
            else None
        ),
        "is_ready_for_discharge": True if visit.status == 'discharged' else False, # Placeholder, will calculate
        "bill_items": [],
        "bill_status": "none"
    }

    # Fetch billing if exists
    bill = db.query(Bill).filter(Bill.visit_id == visit.id).first()
    if bill:
        data["bill_id"] = bill.id
        data["bill_amount"] = bill.total_amount
        data["bill_status"] = bill.status
        items = db.query(BillItem).filter(BillItem.bill_id == bill.id).all()
        data["bill_items"] = [
            {
                "id": str(i.id),
                "item_name": i.item_name, 
                "amount": i.amount, 
                "category": i.category, 
                "quantity": i.quantity,
                "unit_price": i.unit_price,
                "is_paid": i.is_paid,
                "payment_method": i.payment_method,
                "department_id": str(i.department_id) if i.department_id else None,
                "department_name": i.department.name if i.department else "General"
            }
            for i in items
        ]

    from app.crud.billing import is_visit_ready_for_discharge
    data["is_ready_for_discharge"] = is_visit_ready_for_discharge(db, visit.id)
    
    return data


def update_visit_status(db: Session, visit_id: str, status: str):
    visit = get_visit_by_id(db, visit_id)
    if visit:
        visit.status = status
        if status == "completed":
            visit.completion_time = datetime.now()
        db.commit()
        db.refresh(visit)
    return visit

from app.models.department_visit_log import DepartmentVisitLog
from app.models.queue_history import QueueHistory

from app.models.department import Department
from app.models.user import User

from app.models.billing import Bill

def get_dashboard_summary(db: Session, skip: int = 0, limit: int = 100, user_dept_id: Optional[str] = None, is_admin: bool = True, status: Optional[str] = None, search: Optional[str] = None):
    """Fetch all stats and patient lists for the Hospital Command Center. Supports RBAC, Pagination and Search."""
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Base Filters for Queries
    active_statuses = ["registered", "waiting", "called", "in_progress"]
    
    # 1. KPI Stats (Global or Departmental)
    stats_query = db.query(Visit).filter(Visit.is_deleted == False)
    if not is_admin and user_dept_id:
        stats_query = stats_query.join(Queue, Queue.visit_id == Visit.id).filter(Queue.department_id == user_dept_id, Queue.is_active == True)

    # Apply search filter to stats if needed (usually stats are global, but let's keep them consistent)
    if search:
        search_filter = or_(
            Visit.token_number.ilike(f"%{search}%"),
            Patient.full_name.ilike(f"%{search}%")
        )
        stats_query = stats_query.join(Patient).filter(search_filter)

    total_today = stats_query.filter(Visit.created_at >= today_start).count()
    active_count = stats_query.filter(Visit.status.in_(active_statuses)).count()
    completed_today = stats_query.filter(
        Visit.status.in_(["completed", "discharged"]),
        or_(Visit.completion_time >= today_start, Visit.discharge_time >= today_start)
    ).count()
    
    # Revenue (Global for Admin, Dept specific for Staff)
    revenue_query = db.query(func.sum(Bill.total_amount)).filter(
        Bill.paid_at >= today_start,
        Bill.status == "paid"
    )
    if not is_admin and user_dept_id:
        from app.models.billing import BillItem
        revenue_query = revenue_query.join(BillItem, BillItem.bill_id == Bill.id).filter(BillItem.department_id == user_dept_id)
    
    revenue_today = revenue_query.scalar() or 0

    # 1.1 New Hospital-wide stats (Admin Only or Filtered)
    total_users = db.query(User).filter(User.is_deleted == False).count() if is_admin else 0
    total_patients = db.query(Patient).filter(Patient.is_deleted == False).count() if is_admin else 0
    
    # 1.2 Department-wise active counts
    dept_counts_query = (
        db.query(Department.name, func.count(Queue.id))
        .join(Queue, Department.id == Queue.department_id)
        .filter(Queue.is_active == True, Queue.status.in_(["waiting", "called", "in_progress"]))
    )
    if not is_admin and user_dept_id:
        dept_counts_query = dept_counts_query.filter(Department.id == user_dept_id)
        
    dept_stats = [{"department": name, "count": count} for name, count in dept_counts_query.group_by(Department.name).all()]

    # 2. Patient List with latest status
    visit_list_query = db.query(Visit).filter(Visit.is_deleted == False)
    
    if search:
        search_filter = or_(
            Visit.token_number.ilike(f"%{search}%"),
            Patient.full_name.ilike(f"%{search}%")
        )
        visit_list_query = visit_list_query.join(Patient).filter(search_filter)

    if not is_admin and user_dept_id:
        # Get all visit IDs that have ever passed through this department
        dept_visits_subquery = db.query(Queue.visit_id).filter(Queue.department_id == user_dept_id).subquery()
        visit_list_query = visit_list_query.filter(Visit.id.in_(dept_visits_subquery))

    if status == "active":
        visit_list_query = visit_list_query.filter(Visit.status.in_(active_statuses))
        order_col = Visit.created_at.desc()
    elif status == "completed":
        visit_list_query = visit_list_query.filter(
            Visit.status.in_(["completed", "discharged"]),
            or_(Visit.completion_time >= today_start, Visit.discharge_time >= today_start)
        ).outerjoin(Bill).order_by(Bill.status.asc(), Visit.completion_time.desc())
        order_col = None # Already ordered
    else:
        # Default union for general overview
        visit_list_query = visit_list_query.filter(
            or_(
                Visit.status.in_(active_statuses),
                and_(Visit.status.in_(["completed", "discharged"]), or_(Visit.completion_time >= today_start, Visit.discharge_time >= today_start))
            )
        )
        order_col = Visit.created_at.desc()

    total_records = visit_list_query.count()
    if order_col is not None:
        visit_list_query = visit_list_query.order_by(order_col)
    
    all_visits = visit_list_query.offset(skip).limit(limit).all()
    
    patient_summaries = []
    for v in all_visits:
        patient = db.query(Patient).filter(Patient.id == v.patient_id).first()
        
        queue_filter = db.query(Queue).filter(Queue.visit_id == v.id)
        if not is_admin and user_dept_id:
            queue_filter = queue_filter.filter(Queue.department_id == user_dept_id)
            
        queue = queue_filter.order_by(Queue.token_date.desc()).first()
        
        dept_name = "Reception"
        curr_dept_token = "N/A"
        
        if queue:
            dept = db.query(Department).filter(Department.id == queue.department_id).first()
            if dept: dept_name = dept.name
            curr_dept_token = queue.token_number
            
        bill = db.query(Bill).filter(Bill.visit_id == v.id).first()
            
        patient_summaries.append({
            "id": v.id,
            "visit_number": v.visit_number,
            "main_token": v.token_number, 
            "current_token": curr_dept_token,
            "patient_name": patient.full_name if patient else "Unknown",
            "status": v.status,
            "current_dept": dept_name,
            "entered_at": v.created_at,
            "completed_at": v.completion_time,
            "visit_type": v.visit_type,
            "bill_amount": bill.total_amount if bill else 0,
            "bill_status": bill.status if bill else "none",
            "patient_id": patient.id if patient else None
        })
        
    return {
        "stats": {
            "total_today": total_today,
            "active_now": active_count,
            "completed_today": completed_today,
            "revenue_today": float(revenue_today),
            "total_users": total_users,
            "total_patients": total_patients,
            "dept_stats": dept_stats
        },
        "patients": patient_summaries,
        "total_records": total_records
    }


def get_patient_flow(db: Session, visit_id: str):
    """Admin endpoint logic: fetches entire chronologically sorted patient journey"""
    visit = get_visit_by_id(db, visit_id)
    if not visit:
        return None
    
    # Get all department visit logs
    logs = db.query(DepartmentVisitLog).filter(DepartmentVisitLog.visit_id == visit_id).order_by(DepartmentVisitLog.entered_at.asc()).all()
    
    enhanced_logs = []
    for log in logs:
        # Load dictionary mapping manually
        dept_name = "Unknown Department"
        if log.department_id:
            dept = db.query(Department).filter(Department.id == log.department_id).first()
            if dept: dept_name = dept.name
            
        handler_name = None
        if log.handled_by:
            usr = db.query(User).filter(User.id == log.handled_by).first()
            if usr: handler_name = usr.full_name
            
        # Convert declarative to dict so we can safely extend it for frontend parsing
        log_dict = {
            "id": log.id,
            "department_id": log.department_id,
            "department_name": dept_name,
            "token_number": log.token_number,
            "status": log.status,
            "entered_at": log.entered_at,
            "queue_assigned_at": log.queue_assigned_at,
            "called_at": log.called_at,
            "started_at": log.started_at,
            "completed_at": log.completed_at,
            "exited_at": log.exited_at,
            "waiting_duration": log.waiting_duration,
            "service_duration": log.service_duration,
            "total_duration": log.total_duration,
            "handled_by": log.handled_by,
            "handled_by_name": handler_name
        }
        enhanced_logs.append(log_dict)
    
    # Get all queue histories
    histories = db.query(QueueHistory).filter(QueueHistory.visit_id == visit_id).order_by(QueueHistory.performed_at.asc()).all()
    
    # Get latest vitals
    from app.models.vital import Vital
    vitals = db.query(Vital).filter(Vital.visit_id == visit_id, Vital.is_deleted == False).order_by(Vital.created_at.desc()).first()
    
    # Get Billing details
    from app.models.billing import Bill, BillItem
    bill = db.query(Bill).filter(Bill.visit_id == visit_id).first()
    bill_data = None
    if bill:
        items = db.query(BillItem).filter(BillItem.bill_id == bill.id).all()
        bill_items = []
        for item in items:
            dept_name = "Other"
            if item.department_id:
                dept = db.query(Department).filter(Department.id == item.department_id).first()
                if dept: dept_name = dept.name
            
            bill_items.append({
                "id": item.id,
                "item_name": item.item_name,
                "amount": item.amount,
                "department_name": dept_name
            })
        
        bill_data = {
            "invoice_number": bill.invoice_number,
            "total_amount": bill.total_amount,
            "status": bill.status,
            "items": bill_items
        }
    
    return {
        "visit": visit,
        "department_logs": enhanced_logs,
        "histories": histories,
        "vitals": vitals,
        "billing": bill_data
    }

def get_patient_history(db: Session, patient_id: str):
    """Aggregate all visits and clinical data for a patient chronologically"""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return None
    
    # Get all visits for patient
    visits = db.query(Visit).filter(Visit.patient_id == patient_id, Visit.is_deleted == False).order_by(Visit.created_at.desc()).all()
    
    full_history = []
    for v in visits:
        # Reuse flow logic for each visit
        flow_data = get_patient_flow(db, v.id)
        if flow_data:
            full_history.append(flow_data)
            
    return {
        "patient": patient,
        "history": full_history
    }
