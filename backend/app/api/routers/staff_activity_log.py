from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.staff_activity_log import StaffActivityLogCreate, StaffActivityLogResponse
from app.crud import staff_activity_log as crud_activity

router = APIRouter()

@router.post("/", response_model=StaffActivityLogResponse, status_code=status.HTTP_201_CREATED, summary="Log staff activity", description="Create an audit log entry for a specific action performed by a staff member.")
def log_activity(activity: StaffActivityLogCreate, db: Session = Depends(get_db)):
    return crud_activity.log_activity(db, activity)

@router.get("/user/{user_id}", response_model=List[StaffActivityLogResponse], summary="Get staff activity", description="Retrieve the activity audit trail for a specific user.")
def get_user_activity(user_id: UUID, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud_activity.get_logs_by_user(db, user_id=user_id, skip=skip, limit=limit)
