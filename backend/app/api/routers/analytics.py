from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.get_db import get_db
from app.crud import analytics as crud_analytics

router = APIRouter()

from datetime import datetime, timezone

@router.get("/dashboard-stats")
def get_dashboard_summary(year: int = None, month: int = None, db: Session = Depends(get_db)):
    if not year:
        year = datetime.now(timezone.utc).year
        
    # Decide trend: if month is selected, show daily. Else show monthly for year.
    if month:
        trend_data = crud_analytics.get_daily_revenue_in_month(db, year, month)
        trend_label = "Daily Revenue"
    else:
        trend_data = crud_analytics.get_monthly_revenue(db, year)
        trend_label = "Monthly Revenue"

    return {
        "success": True,
        "data": {
            "stats": crud_analytics.get_dashboard_stats(db, year, month),
            "department_stats": crud_analytics.get_department_distribution(db, year, month),
            "department_revenue": crud_analytics.get_department_revenue(db, year, month),
            "revenue_trend": trend_data,
            "trend_label": trend_label,
            "weekly_trend": crud_analytics.get_7day_trend(db)
        }
    }
