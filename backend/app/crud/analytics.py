from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from datetime import datetime, timedelta, timezone
from app.models.visit import Visit
from app.models.queue import Queue
from app.models.billing import Bill, BillItem
from app.models.department import Department

def get_dashboard_stats(db: Session, year: int, month: int = None):
    # Start of the range
    if month:
        start_date = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    else:
        start_date = datetime(year, 1, 1, tzinfo=timezone.utc)
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)

    # 1. Total Patients in range
    today_patients = db.query(Visit).filter(
        Visit.created_at >= start_date, 
        Visit.created_at < end_date,
        Visit.is_deleted == False
    ).count()
    
    # 2. Active Emergencies (Overall active)
    active_emergencies = db.query(Visit).filter(
        Visit.triage_level.in_([1, 2]),
        Visit.status.in_(["registered", "waiting", "called", "in_progress"]),
        Visit.is_deleted == False
    ).count()
    
    # 3. Revenue in range
    revenue_range = db.query(func.sum(Bill.total_amount)).filter(
        Bill.status == "paid",
        Bill.paid_at >= start_date,
        Bill.paid_at < end_date
    ).scalar() or 0.0
    
    # 4. Average Wait Time in range
    avg_wait = db.query(func.avg(Visit.total_wait_time)).filter(
        Visit.completion_time >= start_date,
        Visit.completion_time < end_date,
        Visit.total_wait_time > 0
    ).scalar() or 0.0
    
    return {
        "today_patients": today_patients,
        "active_emergencies": active_emergencies,
        "revenue_today": round(revenue_range, 2),
        "avg_wait_minutes": round(avg_wait, 1)
    }

def get_department_distribution(db: Session, year: int, month: int = None):
    if month:
        start_date = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12: end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else: end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    else:
        start_date = datetime(year, 1, 1, tzinfo=timezone.utc)
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    
    stats = db.query(Department.name, func.count(Queue.id))\
        .join(Queue, Department.id == Queue.department_id)\
        .filter(Queue.entered_at >= start_date, Queue.entered_at < end_date)\
        .group_by(Department.name).all()
        
    return [{"department": s[0], "count": s[1]} for s in stats]

def get_department_revenue(db: Session, year: int, month: int = None):
    if month:
        start_date = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12: end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else: end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    else:
        start_date = datetime(year, 1, 1, tzinfo=timezone.utc)
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)

    stats = db.query(Department.name, func.sum(BillItem.amount))\
        .join(BillItem, Department.id == BillItem.department_id)\
        .join(Bill, BillItem.bill_id == Bill.id)\
        .filter(Bill.status == "paid", Bill.paid_at >= start_date, Bill.paid_at < end_date)\
        .group_by(Department.name).all()
        
    return [{"department": s[0], "revenue": float(s[1] or 0)} for s in stats]

def get_monthly_revenue(db: Session, year: int):
    stats = db.query(
        func.extract('month', Bill.paid_at).label('month'),
        func.sum(Bill.total_amount)
    ).filter(
        Bill.status == "paid",
        func.extract('year', Bill.paid_at) == year
    ).group_by('month').order_by('month').all()
    
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    result_map = {m: 0.0 for m in month_names}
    for s in stats:
        month_idx = int(s[0]) - 1
        if 0 <= month_idx < 12:
            result_map[month_names[month_idx]] = float(s[1] or 0)
    return [{"label": k, "revenue": v} for k, v in result_map.items()]

def get_daily_revenue_in_month(db: Session, year: int, month: int):
    import calendar
    _, last_day = calendar.monthrange(year, month)
    
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    end_date = datetime(year, month, last_day, 23, 59, 59, tzinfo=timezone.utc)
    
    stats = db.query(
        func.extract('day', Bill.paid_at).label('day'),
        func.sum(Bill.total_amount)
    ).filter(
        Bill.status == "paid",
        Bill.paid_at >= start_date,
        Bill.paid_at <= end_date
    ).group_by('day').order_by('day').all()
    
    result_map = {d: 0.0 for d in range(1, last_day + 1)}
    for s in stats:
        result_map[int(s[0])] = float(s[1] or 0)
        
    return [{"label": str(k), "revenue": v} for k, v in result_map.items()]

def get_7day_trend(db: Session):
    now = datetime.now(timezone.utc)
    results = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        count = db.query(Visit).filter(
            Visit.created_at >= day_start,
            Visit.created_at < day_end,
            Visit.is_deleted == False
        ).count()
        
        results.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "count": count
        })
    return results
