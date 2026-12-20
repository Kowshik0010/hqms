from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.api.get_db import get_db
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentResponse
from app.crud import department as crud_department

router = APIRouter()

@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED, summary="Create a new department", description="Creates a new hospital department (e.g. OPD, ER) with required configurations for tokens and queues.")
def create_department(department: DepartmentCreate, db: Session = Depends(get_db)):
    return crud_department.create_department(db, department)

@router.get("/", response_model=List[DepartmentResponse], summary="Get all departments", description="Retrieve a list of all active departments in the hospital.")
def read_departments(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud_department.get_departments(db, skip=skip, limit=limit)

@router.get("/{department_id}", response_model=DepartmentResponse, summary="Get department details", description="Retrieve specific details of a single department by its ID.")
def read_department(department_id: UUID, db: Session = Depends(get_db)):
    db_department = crud_department.get_department(db, obj_id=department_id)
    if db_department is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return db_department

@router.put("/{department_id}", response_model=DepartmentResponse, summary="Update department", description="Updates the details of an existing department.")
def update_department(department_id: UUID, department: DepartmentUpdate, db: Session = Depends(get_db)):
    db_department = crud_department.update_department(db, obj_id=department_id, data=department)
    if db_department is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return db_department

@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete department", description="Soft-deletes a department from the system.")
def delete_department(department_id: UUID, db: Session = Depends(get_db)):
    crud_department.delete_department(db, obj_id=department_id)
    return None
