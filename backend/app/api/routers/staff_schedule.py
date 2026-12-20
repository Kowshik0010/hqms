from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from datetime import date

from app.api.get_db import get_db
from app.schemas.staff_schedule import StaffScheduleCreate, StaffScheduleUpdate, StaffScheduleResponse
from app.crud import staff_schedule as crud_schedule

router = APIRouter()

@router.post("/", response_model=StaffScheduleResponse, status_code=status.HTTP_201_CREATED, summary="Create staff schedule", description="Assign a shift/schedule to a staff member.")
def create_schedule(schedule: StaffScheduleCreate, db: Session = Depends(get_db)):
    return crud_schedule.create_schedule(db, schedule)

@router.get("/user/{user_id}", response_model=List[StaffScheduleResponse], summary="Get staff schedule", description="Retrieve the shift schedule for a specific user. Can filter by shift date.")
def get_user_schedule(user_id: UUID, shift_date: date = None, db: Session = Depends(get_db)):
    return crud_schedule.get_user_schedule(db, user_id=user_id, shift_date=shift_date)

@router.put("/{schedule_id}", response_model=StaffScheduleResponse, summary="Update schedule", description="Update a shift schedule.")
def update_schedule(schedule_id: UUID, schedule: StaffScheduleUpdate, db: Session = Depends(get_db)):
    db_schedule = crud_schedule.update_schedule(db, obj_id=schedule_id, data=schedule)
    if db_schedule is None:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return db_schedule
