from app.db.session import engine
from app.db.base import Base

# IMPORTANT: import all models
from app.models import (
    user,
    department,
    role,
    visit,
    patient,
    queue,
    queue_history,
    staff_schedule,
    token_counter,
    department_visit_log,
    staff_activity_log,
    vital,
    billing,
    diagnosis,
    prescription
)


def init_db():
    Base.metadata.create_all(bind=engine)
