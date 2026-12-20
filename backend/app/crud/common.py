# app/crud/common.py

from sqlalchemy.orm import Session
from datetime import datetime, timezone


def create(db: Session, model, data: dict):
    try:
        obj = model(**data)
        db.add(obj)
        db.flush()
        db.refresh(obj)
        return obj
    except Exception as e:
        db.rollback()
        raise e


def get_all(db: Session, model):
    return (
        db.query(model)
        .filter(model.is_deleted == False)
        .order_by(model.created_at.desc())
        .all()
    )


def get_one(db: Session, model, obj_id):
    return db.query(model).filter(model.id == obj_id, model.is_deleted == False).first()


def update(db: Session, obj, data: dict):
    try:
        for key, value in data.items():
            setattr(obj, key, value)

        db.flush()
        db.refresh(obj)
        return obj

    except Exception as e:
        db.rollback()
        raise e


def soft_delete(db: Session, obj):
    try:
        obj.is_deleted = True
        obj.deleted_at = datetime.now(timezone.utc)

        db.flush()

    except Exception as e:
        db.rollback()
        raise e
