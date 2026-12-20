# app/crud/queue.py
from sqlalchemy.orm import Session, aliased
from sqlalchemy import func
from app.models.user import User
from app.models.queue import Queue
from app.models.visit import Visit
from app.models.patient import Patient
from app.models.department import Department
from app.models.token_counter import TokenCounter
from app.models.department_visit_log import DepartmentVisitLog
from app.models.queue_history import QueueHistory
from app.models.billing import Bill
from app.crud import common as COMMON
from datetime import datetime, timezone
import uuid


def generate_main_token(db: Session) -> str:
    """Generate a unique global incremental token for the day (TKN0001)."""
    today = datetime.now(timezone.utc)
    today_date = today.date()
    
    # Get or create global token counter with locking
    token_counter = db.query(TokenCounter).filter(
        TokenCounter.department_id == None,
        func.date(TokenCounter.counter_date) == today_date
    ).with_for_update().first()
    
    if not token_counter:
        token_counter = TokenCounter(
            department_id=None,
            counter_date=today,
            current_number=0,
            token_prefix="TKN"
        )
        db.add(token_counter)
        db.flush()
        # Re-fetch with lock
        token_counter = db.query(TokenCounter).filter(TokenCounter.id == token_counter.id).with_for_update().first()
    
    # Increment counter
    token_counter.current_number += 1
    token_counter.updated_at = datetime.now(timezone.utc)
    db.flush()
    
    return f"TKN{token_counter.current_number:04d}"

def generate_token(db: Session, department_id: str, visit_id: str) -> str:
    """Generate a unique department token (OPD-001)."""
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise ValueError(f"Department {department_id} not found")
    
    today = datetime.now(timezone.utc)
    today_date = today.date()

    # Get or create department token counter with locking
    token_counter = db.query(TokenCounter).filter(
        TokenCounter.department_id == department_id,
        func.date(TokenCounter.counter_date) == today_date
    ).with_for_update().first()

    if not token_counter:
        token_counter = TokenCounter(
            department_id=department_id,
            counter_date=today,
            current_number=0,
            token_prefix=department.token_prefix
        )
        db.add(token_counter)
        db.flush()
        # Re-fetch with lock
        token_counter = db.query(TokenCounter).filter(TokenCounter.id == token_counter.id).with_for_update().first()

    # Increment counter
    token_counter.current_number += 1
    token_counter.updated_at = datetime.now(timezone.utc)
    db.flush()
    
    # Format: OPD-001
    return f"{department.token_prefix}-{token_counter.current_number:03d}"



def add_to_queue(db: Session, data: dict):
    try:
        # Check if already active in this department
        existing = db.query(Queue).filter(
            Queue.visit_id == data["visit_id"],
            Queue.department_id == data["department_id"],
            Queue.is_active == True,
            Queue.status != "completed"
        ).first()
        if existing:
            return existing

        # Generate token
        token = generate_token(db, data["department_id"], data.get("visit_id"))
        
        now = datetime.now(timezone.utc)
        
        # Create queue entry
        queue_data = {
            "visit_id": data["visit_id"],
            "department_id": data["department_id"],
            "token_number": token,
            "token_date": now,
            "token_year": now.year,
            "token_month": now.month,
            "token_day": now.day,
            "priority_score": data.get("priority_score", 0),
            "status": "waiting",
            "department_sequence": 1,
            "is_active": True,
            "created_by": data.get("created_by")
        }
        
        queue = COMMON.create(db, Queue, queue_data)
        db.flush()
        
        # Update visit
        visit = db.query(Visit).filter(Visit.id == data["visit_id"]).first()
        if visit:
            # Check if this is joining the Discharge department
            dept = db.query(Department).filter(Department.id == data["department_id"]).first()
            if dept and dept.name == "Discharge":
                # Patients in Discharge department are physically "waiting" in that queue,
                # but clinically "completed", so we keep/set status as completed for billing.
                visit.status = "completed"
            else:
                visit.status = "waiting"
                
            visit.queue_entry_time = now
            visit.current_department_id = data["department_id"]
            if not visit.initial_department_id:
                visit.initial_department_id = data["department_id"]
        
        # Create department visit log
        dept_log = DepartmentVisitLog(
            visit_id=data["visit_id"],
            department_id=data["department_id"],
            queue_id=queue.id,
            sequence_number=1,
            token_number=token,
            status="waiting",
            entered_at=now,
            queue_assigned_at=now
        )
        db.add(dept_log)
        
        # Create queue history
        queue_history = QueueHistory(
            queue_id=queue.id,
            visit_id=data["visit_id"],
            action="created",
            new_status="waiting",
            new_priority=data.get("priority_score", 0),
            performed_at=now
        )
        db.add(queue_history)
        
        db.commit()
        db.refresh(queue)
        
        return queue
    
    except Exception as e:
        db.rollback()
        raise e


def get_queue_by_id(db: Session, queue_id: str):
    return COMMON.get_one(db, Queue, queue_id)


def get_department_queue(db: Session, department_id: str, status: str = None):
    # BASE SCORES FOR TRIAGE LEVELS
    TRIAGE_SCORES = {
        1: 100,  # Critical
        2: 60,   # Emergency
        3: 30,   # Urgent
        4: 10,   # Less Urgent
        5: 0      # Non Urgent
    }

    # Aliased Users for multiple joins
    CallerUser = aliased(User)
    HandlerUser = aliased(User)
    CreatorUser = aliased(User)

    # Joined query for efficiency
    query = db.query(
        Queue,
        Visit.token_number.label("v_token"),
        Visit.triage_level.label("v_triage"),
        Visit.patient_id.label("v_pid"),
        Patient.full_name.label("p_name"),
        Department.name.label("target_dept_name"),
        CallerUser.full_name.label("caller_name"),
        HandlerUser.full_name.label("handler_name"),
        Bill.id.label("b_id"),
        Bill.total_amount.label("b_amount"),
        Bill.status.label("b_status"),
        CreatorUser.full_name.label("creator_name")
    ).join(Visit, Queue.visit_id == Visit.id)\
     .join(Patient, Visit.patient_id == Patient.id)\
     .outerjoin(Department, Queue.moved_to_dept_id == Department.id)\
     .outerjoin(CallerUser, Queue.called_by == CallerUser.id)\
     .outerjoin(HandlerUser, Queue.handled_by == HandlerUser.id)\
     .outerjoin(Bill, Visit.id == Bill.visit_id)\
     .outerjoin(CreatorUser, Queue.created_by == CreatorUser.id)\
     .filter(
        Queue.department_id == department_id,
        Queue.is_deleted == False
    )
    
    if status:
        query = query.filter(Queue.status == status)
    else:
        query = query.filter(Queue.status.in_(['waiting', 'called', 'in_progress', 'hold', 'completed']))
    
    # We fetch results ordered by current score
    rows = query.order_by(Queue.priority_score.desc(), Queue.entered_at.asc()).all()
    
    now = datetime.now(timezone.utc)
    updated_needed = False
    results = []

    for row in rows:
        q, v_token, v_triage, v_pid, p_name, target_dept_name, caller_name, handler_name, b_id, b_amount, b_status, creator_name = row
        
        # Manually attach extra fields for the response model
        q.main_token = v_token
        q.triage_level = v_triage
        q.patient_id = v_pid
        q.patient_name = p_name
        q.moved_to_dept_name = target_dept_name
        q.called_by_name = caller_name
        q.handled_by_name = handler_name
        q.bill_id = b_id
        q.bill_amount = b_amount
        q.bill_status = b_status
        q.assigned_by_name = creator_name
        
        # Recalculate score for active/waiting patients
        if q.status in ['waiting', 'called', 'hold']:
            triage_base = TRIAGE_SCORES.get(v_triage or 5, 0)
            
            # Wait Time Bonus: 1 point every 5 minutes
            wait_time_td = now - q.entered_at
            wait_minutes = wait_time_td.total_seconds() / 60
            wait_bonus = wait_minutes / 5
            
            new_score = triage_base + wait_bonus
            
            # If score changed significantly, update it
            if abs(q.priority_score - new_score) > 0.01:
                q.priority_score = new_score
                updated_needed = True
        
        results.append(q)
    
    if updated_needed:
        db.commit()
        # Re-sort results after score updates to ensure UI sees correct order
        results.sort(key=lambda x: (x.priority_score, -x.entered_at.timestamp()), reverse=True)
            
    return results


def get_queue_position(db: Session, department_id: str, queue_id: str):
    """Get current position in queue"""
    queue_entry = get_queue_by_id(db, queue_id)
    if not queue_entry:
        return None
    
    # Count patients with higher priority or earlier entry time
    position = db.query(Queue).filter(
        Queue.department_id == department_id,
        Queue.status == "waiting",
        Queue.is_active == True,
        Queue.is_deleted == False,
        (
            (Queue.priority_score > queue_entry.priority_score) |
            ((Queue.priority_score == queue_entry.priority_score) & 
             (Queue.entered_at < queue_entry.entered_at))
        )
    ).count()
    
    return position + 1


def call_next_patient(db: Session, department_id: str, called_by: uuid.UUID):
    """Call the next patient from queue"""
    try:
        # Get next patient with highest priority
        next_patient = db.query(Queue).filter(
            Queue.department_id == department_id,
            Queue.status == "waiting",
            Queue.is_active == True,
            Queue.is_deleted == False
        ).order_by(
            Queue.priority_score.desc(),
            Queue.entered_at.asc()
        ).first()
        
        if not next_patient:
            return None

        # Multi-Staff Load Balancing: We allow multiple patients to be 'called' or 'in_progress'
        # in the same department as long as they are handled by different staff members.
        # However, we check if the CURRENT staff member already has an active patient.
        staff_active = db.query(Queue).filter(
            Queue.department_id == (uuid.UUID(department_id) if isinstance(department_id, str) else department_id),
            Queue.status.in_(["called", "in_progress"]),
            Queue.called_by == called_by,
            Queue.is_active == True,
            Queue.is_deleted == False
        ).first()

        if staff_active:
            raise ValueError(f"You ({staff_active.called_by}) already have {staff_active.token_number} active. Complete or Hold them first.")

        
        now = datetime.now(timezone.utc)
        
        # Update queue status
        next_patient.status = "called"
        next_patient.called_at = now
        next_patient.called_by = called_by
        next_patient.payment_status = "pending" # Automatically require payment when called
        
        # Update visit
        visit = db.query(Visit).filter(Visit.id == next_patient.visit_id).first()
        if visit:
            visit.status = "called"
            visit.called_time = now
        
        # Update department log
        dept_log = db.query(DepartmentVisitLog).filter(
            DepartmentVisitLog.queue_id == next_patient.id
        ).first()
        if dept_log:
            dept_log.status = "called"
            dept_log.called_at = now
            dept_log.called_by = called_by
        
        # Create history
        queue_history = QueueHistory(
            queue_id=next_patient.id,
            visit_id=next_patient.visit_id,
            action="called",
            old_status="waiting",
            new_status="called",
            performed_by=called_by,
            performed_at=now
        )
        db.add(queue_history)
        
        db.commit()
        db.refresh(next_patient)
        
        # Attach main token from visit for frontend toast
        next_patient.main_token = visit.token_number
        
        return next_patient
    
    except Exception as e:
        db.rollback()
        raise e


def start_service(db: Session, queue_id: str, handled_by: uuid.UUID):
    """Start service for patient (vitals/consultation)"""
    try:
        queue = get_queue_by_id(db, queue_id)
        if not queue:
            return None
        
        now = datetime.now(timezone.utc)

        # CHECK PAYMENT (Relaxed to allow doctor to proceed)
        # if queue.payment_status == "pending":
        #    raise ValueError("Service cannot start. Payment is pending for this department.")

        queue.status = "in_progress"
        queue.started_at = now
        queue.handled_by = handled_by
        
        # Calculate waiting duration
        if queue.called_at:
            queue.waiting_duration = (now - queue.called_at).seconds
        else:
            queue.waiting_duration = (now - queue.entered_at).seconds
        
        # Update visit
        visit = db.query(Visit).filter(Visit.id == queue.visit_id).first()
        if visit:
            visit.status = "in_progress"
            visit.start_time = now
        
        # Update department log
        dept_log = db.query(DepartmentVisitLog).filter(
            DepartmentVisitLog.queue_id == queue.id
        ).first()
        if dept_log:
            dept_log.status = "in_progress"
            dept_log.started_at = now
            dept_log.handled_by = handled_by
        
        # Create history
        queue_history = QueueHistory(
            queue_id=queue.id,
            visit_id=queue.visit_id,
            action="started",
            old_status="called",
            new_status="in_progress",
            performed_by=handled_by,
            performed_at=now
        )
        db.add(queue_history)
        
        db.commit()
        db.refresh(queue)
        
        return queue
    
    except Exception as e:
        db.rollback()
        raise e


def complete_service(db: Session, queue_id: str, completed_by: uuid.UUID, notes: str = None, moved_to_dept_id: uuid.UUID = None, is_ready_for_discharge: bool = False):
    """Complete service for patient"""
    try:
        queue = get_queue_by_id(db, queue_id)
        if not queue:
            return None
        
        now = datetime.now(timezone.utc)
        queue.status = "completed"
        queue.completed_at = now
        queue.is_active = False
        queue.notes = notes # Save to queue entry too
        queue.moved_to_dept_id = moved_to_dept_id
        
        # Calculate service duration
        if queue.started_at:
            queue.service_duration = (now - queue.started_at).seconds
        
        # Update visit
        visit = db.query(Visit).filter(Visit.id == queue.visit_id).first()
        if visit:
            if is_ready_for_discharge:
                visit.status = "discharged"
                visit.discharge_time = now
                visit.completion_time = now
                # Force close any other dangling queues
                db.query(Queue).filter(
                    Queue.visit_id == queue.visit_id,
                    Queue.is_active == True,
                    Queue.id != queue.id
                ).update({"is_active": False})
                
                # Mark associated bill as paid to reflect in revenue analytics
                bill = db.query(Bill).filter(Bill.visit_id == queue.visit_id).first()
                if bill:
                    bill.status = "paid"
                    bill.paid_at = now
            else:
                # Only mark completed if no other active queues
                other_queues = db.query(Queue).filter(
                    Queue.visit_id == queue.visit_id,
                    Queue.is_active == True,
                    Queue.id != queue.id
                ).count()
                
                if other_queues == 0:
                    visit.status = "completed"
                    visit.completion_time = now
        
        # Update department log
        dept_log = db.query(DepartmentVisitLog).filter(
            DepartmentVisitLog.queue_id == queue.id
        ).first()
        if dept_log:
            dept_log.status = "completed"
            dept_log.completed_at = now
            dept_log.exited_at = now
            dept_log.notes = notes # NEW: Save clinical notes to log
            dept_log.is_ready_for_discharge = is_ready_for_discharge # Flag for discharge module
            dept_log.service_duration = queue.service_duration
            dept_log.total_duration = (queue.waiting_duration or 0) + (queue.service_duration or 0)
            
        # Create history
        queue_history = QueueHistory(
            queue_id=queue.id,
            visit_id=queue.visit_id,
            action="completed",
            old_status="in_progress",
            new_status="completed",
            performed_by=completed_by,
            performed_at=now
        )
        db.add(queue_history)
        
        # [CRITICAL FIX] HANDLE AUTOMATIC TRANSFER
        if moved_to_dept_id:
            # Generate new token for target department
            new_token = generate_token(db, str(moved_to_dept_id), str(queue.visit_id))
            
            new_queue = Queue(
                visit_id=queue.visit_id,
                department_id=moved_to_dept_id,
                token_number=new_token,
                status="waiting",
                is_active=True,
                entered_at=now,
                token_year=now.year,
                token_month=now.month,
                token_day=now.day,
                priority_score=0,
                department_sequence=(queue.department_sequence or 1) + 1
            )
            db.add(new_queue)
            db.flush()
            
            # Re-update visit status to waiting in the new department
            if visit:
                visit.status = "waiting"
                visit.current_department_id = moved_to_dept_id
                
            # Log the next department movement
            next_dept_log = DepartmentVisitLog(
                visit_id=queue.visit_id,
                department_id=moved_to_dept_id,
                queue_id=new_queue.id,
                sequence_number=(queue.department_sequence or 1) + 1,
                token_number=new_token,
                status="waiting",
                entered_at=now,
                queue_assigned_at=now
            )
            db.add(next_dept_log)
        
        db.commit()
        db.refresh(queue)
        
        return queue
    except Exception as e:
        db.rollback()
        raise e

def get_active_token_status(db: Session, token_number: str):
    """Find the current location and status of a patient by their token number."""
    # Find the most recent active queue entry for this token
    # Active means status is NOT 'completed' and is_active is True
    queue_entry = db.query(Queue, Department.name.label("department_name"))\
        .join(Department, Queue.department_id == Department.id)\
        .filter(Queue.token_number == token_number)\
        .order_by(Queue.token_date.desc())\
        .first()
    
    if not queue_entry:
        return None
        
    queue, dept_name = queue_entry
    return {
        "token_number": queue.token_number,
        "status": queue.status,
        "department_name": dept_name,
        "entered_at": queue.entered_at,
        "called_at": queue.called_at,
        "started_at": queue.started_at,
        "visit_id": queue.visit_id
    }

def record_queue_payment(db: Session, queue_id: str, items: list, method: str):
    """Record payment for a specific queue stage and update/sync BillItems correctly"""
    from app.crud import billing as BILLING_CRUD
    from app.models.billing import BillItem
    from sqlalchemy import func
    
    queue = get_queue_by_id(db, queue_id)
    if not queue:
        raise ValueError("Queue not found")
        
    is_waived = method.lower() in ["waived", "skipped", "skip"]
    total_amount = sum(item.amount for item in items) if not is_waived else 0.0
    queue.payment_status = "paid"
    queue.payment_amount = total_amount
    
    # Add to Bill
    bill = BILLING_CRUD.get_bill_by_visit(db, queue.visit_id)
    if not bill:
        bill = BILLING_CRUD.generate_bill_for_visit(db, queue.visit_id)
        
    # Look for existing Consultation/Service bill items for this department
    dept = queue.department
    existing_items = []
    if dept:
        existing_items = db.query(BillItem).filter(
            BillItem.bill_id == bill.id,
            (BillItem.department_id == dept.id) | (BillItem.item_name.like(f"%{dept.name}%"))
        ).all()
        
    if existing_items:
        for ext in existing_items:
            ext.is_paid = True
            ext.payment_method = method
            if is_waived:
                ext.amount = 0.0
                ext.unit_price = 0.0
    else:
        # If no existing bill items match, add them
        for item in items:
            new_item = BillItem(
                bill_id=bill.id,
                department_id=dept.id if dept else None,
                item_name=item.name,
                category="service",
                unit_price=0.0 if is_waived else item.amount,
                quantity=1.0,
                amount=0.0 if is_waived else item.amount,
                is_paid=True,
                payment_method=method
            )
            db.add(new_item)
            
    db.commit()
    
    # Recalculate bill total amount dynamically from all its items to avoid duplicates/desync
    items_total = db.query(func.sum(BillItem.amount)).filter(BillItem.bill_id == bill.id).scalar() or 0.0
    bill.total_amount = items_total
    
    db.commit()
    db.refresh(queue)
    return queue

def put_on_hold(db: Session, queue_id: str, performed_by: uuid.UUID):
    """Put a patient on hold to allow calling next patients"""
    try:
        queue = get_queue_by_id(db, queue_id)
        if not queue:
            return None
        
        now = datetime.now(timezone.utc)
        old_status = queue.status
        
        queue.status = "hold"
        queue.updated_at = now
        
        # Update visit
        visit = db.query(Visit).filter(Visit.id == queue.visit_id).first()
        if visit:
            visit.status = "hold"
            
        # Update department log
        dept_log = db.query(DepartmentVisitLog).filter(
            DepartmentVisitLog.queue_id == queue.id
        ).first()
        if dept_log:
            dept_log.status = "hold"
            
        # Create history
        queue_history = QueueHistory(
            queue_id=queue.id,
            visit_id=queue.visit_id,
            action="held",
            old_status=old_status,
            new_status="hold",
            performed_by=performed_by,
            performed_at=now
        )
        db.add(queue_history)
        
        db.commit()
        db.refresh(queue)
        return queue
    except Exception as e:
        db.rollback()
        raise e

def update_queue_notes(db: Session, queue_id: str, notes: str):
    queue = get_queue_by_id(db, queue_id)
    if not queue:
        return None
    queue.notes = notes
    db.commit()
    db.refresh(queue)
    return queue
