# HQMS Database Schema Report

**Database:** PostgreSQL | **ORM:** SQLAlchemy | **Total Tables:** 14

---

## Table Relationship Overview

```mermaid
erDiagram
    roles ||--o{ users : "assigned to"
    departments ||--o{ users : "belongs to"
    patients ||--o{ visits : "has"
    visits ||--o{ queues : "tracked by"
    departments ||--o{ queues : "routes to"
    visits ||--o{ prescriptions : "contains"
    visits ||--o{ diagnoses : "contains"
    visits ||--o{ vitals : "contains"
    visits ||--o{ bills : "billed via"
    bills ||--o{ bill_items : "itemized in"
    queues ||--o{ queue_histories : "logged by"
    visits ||--o{ department_visit_logs : "tracked by"
    users ||--o{ staff_activity_logs : "generates"
    departments ||--o{ token_counters : "counted by"
```

---

## 1. `roles`
> **Purpose:** Defines system roles (Admin, Doctor, Nurse, Pharmacist, Cashier, Receptionist, etc.) and their JSON-based permissions.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | Auto-generated |
| `name` | VARCHAR(50) | UNIQUE, NOT NULL | e.g. `admin`, `doctor`, `pharmacist` |
| `description` | VARCHAR(255) | Nullable | Human-readable role description |
| `permissions` | JSON | Nullable | Flexible permission store |
| `created_at` | TIMESTAMPTZ | Server Default | Auto-set on create |
| `updated_at` | TIMESTAMPTZ | Nullable | Auto-set on update |
| `is_deleted` | BOOLEAN | Default `false` | Soft delete flag |
| `deleted_at` | TIMESTAMPTZ | Nullable | Soft delete timestamp |

---

## 2. `departments`
> **Purpose:** Represents hospital departments (OPD, Pharmacy, Lab, Discharge, etc.). Stores queue configuration and priority weighting rules for each department.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | Auto-generated |
| `name` | VARCHAR(100) | NOT NULL | e.g. `Outpatient Department` |
| `code` | VARCHAR(20) | UNIQUE, NOT NULL | e.g. `OPD`, `PHARMACY`, `LAB` |
| `description` | VARCHAR(255) | Nullable | |
| `token_prefix` | VARCHAR(10) | NOT NULL | e.g. `OPD`, `PH` |
| `current_token_number` | INTEGER | Default `0` | Running token counter |
| `reset_daily` | BOOLEAN | Default `true` | Whether tokens reset each day |
| `average_service_time` | INTEGER | Default `15` | Avg. minutes per patient |
| `max_concurrent` | INTEGER | Default `3` | Max parallel patients |
| `emergency_weight` | INTEGER | Default `10` | Priority scoring weight |
| `age_weight` | INTEGER | Default `2` | Priority scoring weight |
| `waiting_time_weight` | INTEGER | Default `1` | Priority scoring weight |
| `is_active` | BOOLEAN | Default `true` | Toggle department active/inactive |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | Soft delete |
| `deleted_at` | TIMESTAMPTZ | Nullable | |

---

## 3. `users`
> **Purpose:** Stores all hospital staff accounts — doctors, nurses, pharmacists, receptionists, cashiers, and admins. Includes auth credentials, professional info, and availability tracking.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `employee_id` | VARCHAR(50) | UNIQUE, NOT NULL, Indexed | Staff ID |
| `full_name` | VARCHAR(120) | NOT NULL | |
| `email` | VARCHAR | UNIQUE, Indexed, NOT NULL | Login email |
| `phone` | VARCHAR(20) | Nullable | |
| `alternative_phone` | VARCHAR(20) | Nullable | |
| `password_hash` | VARCHAR(255) | NOT NULL | bcrypt hash |
| `last_login_at` | TIMESTAMPTZ | Nullable | Last login timestamp |
| `must_reset_password` | BOOLEAN | Default `true` | Force reset on first login |
| `role_id` | UUID | FK → `roles.id` | |
| `department_id` | UUID | FK → `departments.id` | Nullable |
| `designation` | VARCHAR(100) | Nullable | e.g. Senior Doctor |
| `specialization` | VARCHAR(100) | Nullable | e.g. Cardiologist |
| `qualifications` | JSON | Nullable | Array: `["MBBS", "MD"]` |
| `license_number` | VARCHAR(100) | Nullable | |
| `registration_number` | VARCHAR(100) | Nullable | Medical council number |
| `is_available` | BOOLEAN | Default `true`, Indexed | Currently available? |
| `is_active` | BOOLEAN | Default `true`, Indexed | Account active? |
| `max_parallel_patients` | INTEGER | Default `1` | Max patients at once |
| `current_patient_count` | INTEGER | Default `0` | Live count |
| `consultation_fee` | FLOAT | Nullable | Doctor's consultation charge |
| `working_hours` | JSON | Nullable | Weekly schedule |
| `break_hours` | JSON | Nullable | Break times |
| `blood_group` | VARCHAR(5) | Nullable | |
| `aadhaar_number` | VARCHAR(12) | Nullable | |
| `date_of_birth` | DATE | Nullable | |
| `gender` | VARCHAR(10) | Nullable | |
| `address` | VARCHAR(255) | Nullable | |
| `emergency_contact` | VARCHAR(20) | Nullable | |
| `date_of_joining` | DATE | Nullable | |
| `date_of_leaving` | DATE | Nullable | |
| `is_contract_employee` | BOOLEAN | Default `false` | |
| `skills` | JSON | Nullable | Array: `["ICU", "Emergency"]` |
| `profile_image_url` | VARCHAR(255) | Nullable | |
| `signature_url` | VARCHAR(255) | Nullable | Digital prescription signature |
| `notes` | VARCHAR(255) | Nullable | |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |
| `created_by` | UUID | Nullable | Audit: who created |
| `updated_by` | UUID | Nullable | Audit: who last updated |
| `is_deleted` | BOOLEAN | Default `false` | Soft delete |
| `deleted_at` | TIMESTAMPTZ | Nullable | |

---

## 4. `patients`
> **Purpose:** Stores patient demographics and identification. Each patient can have multiple visits over time.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `patient_id` | VARCHAR(50) | UNIQUE, NOT NULL | System-generated patient number |
| `full_name` | VARCHAR(120) | NOT NULL | |
| `phone` | VARCHAR(20) | NOT NULL | Primary contact |
| `alternate_phone` | VARCHAR(20) | Nullable | |
| `age` | INTEGER | Nullable | |
| `date_of_birth` | DATE | Nullable | |
| `gender` | VARCHAR(10) | Nullable | Male/Female/Other |
| `blood_group` | VARCHAR(5) | Nullable | A+, B-, etc. |
| `father_name` | VARCHAR(120) | Nullable | |
| `mother_name` | VARCHAR(120) | Nullable | |
| `address` | VARCHAR(255) | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | Soft delete |
| `deleted_at` | TIMESTAMPTZ | Nullable | |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |

---

## 5. `visits`
> **Purpose:** Core clinical record for each patient encounter/appointment. Tracks the patient journey from registration through discharge, including timing, triage, and department routing.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `patient_id` | UUID | FK → `patients.id` | |
| `visit_number` | VARCHAR(50) | UNIQUE, Indexed | e.g. `V-20240509-001` |
| `token_number` | VARCHAR(50) | Indexed, Nullable | Global token (e.g. `A01`) |
| `visit_type` | VARCHAR(50) | Default `OPD` | OPD, Emergency, IPD |
| `visit_source` | VARCHAR(50) | Default `walk_in` | walk_in, appointment, referral |
| `complaint` | TEXT | Nullable | Chief complaint |
| `symptoms` | JSON | Nullable | Symptom list |
| `triage_level` | INTEGER | Nullable | 1 (Critical) – 5 (Non-urgent) |
| `triage_notes` | TEXT | Nullable | |
| `triage_by` | UUID | Nullable | Staff who triaged |
| `triage_time` | TIMESTAMPTZ | Nullable | |
| `priority_score` | FLOAT | Default `0` | Computed from triage + age + wait |
| `priority_calculated_at` | TIMESTAMPTZ | Nullable | |
| `status` | VARCHAR(30) | Default `registered`, Indexed | registered, in_progress, discharged |
| `current_department_id` | UUID | FK → `departments.id` | Where patient is now |
| `initial_department_id` | UUID | FK → `departments.id` | First department entered |
| `registration_time` | TIMESTAMPTZ | Server Default | |
| `triage_completed_time` | TIMESTAMPTZ | Nullable | |
| `queue_entry_time` | TIMESTAMPTZ | Nullable | |
| `called_time` | TIMESTAMPTZ | Nullable | |
| `start_time` | TIMESTAMPTZ | Nullable | Consultation started |
| `completion_time` | TIMESTAMPTZ | Nullable | |
| `discharge_time` | TIMESTAMPTZ | Nullable | Final discharge |
| `total_wait_time` | INTEGER | Default `0` | Total wait (minutes) |
| `triage_wait_time` | INTEGER | Default `0` | |
| `queue_wait_time` | INTEGER | Default `0` | |
| `consultation_duration` | INTEGER | Default `0` | |
| `appointment_id` | UUID | Nullable | Link to appointment if scheduled |
| `scheduled_time` | TIMESTAMPTZ | Nullable | |
| `is_walk_in` | BOOLEAN | Default `true` | |
| `visit_metadata` | JSON | Nullable | Flexible extra data |
| `special_notes` | TEXT | Nullable | |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |
| `created_by` | UUID | Nullable | Staff who registered |
| `updated_by` | UUID | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | |
| `deleted_at` | TIMESTAMPTZ | Nullable | |

---

## 6. `queues`
> **Purpose:** Department-level queue entries. Each time a patient is assigned to a department, a new queue entry is created. Tracks token, priority, timing, payment, and staff assignments.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `department_id` | UUID | FK → `departments.id`, Indexed | |
| `token_number` | VARCHAR(50) | NOT NULL | Department-level token |
| `token_date` | TIMESTAMPTZ | Server Default | |
| `token_year` | INTEGER | NOT NULL | For annual grouping |
| `token_month` | INTEGER | NOT NULL | For monthly grouping |
| `token_day` | INTEGER | NOT NULL | For daily grouping |
| `priority_score` | FLOAT | Default `0` | Calculated priority |
| `priority_calculated_at` | TIMESTAMPTZ | Nullable | |
| `queue_position` | INTEGER | Nullable | Position in queue |
| `status` | VARCHAR(20) | Default `waiting`, Indexed | waiting, in_progress, completed, skipped |
| `payment_status` | VARCHAR(20) | Default `none`, Indexed | none, pending, paid |
| `payment_amount` | FLOAT | Default `0.0` | Amount collected at this step |
| `entered_at` | TIMESTAMPTZ | Server Default | When patient entered queue |
| `called_at` | TIMESTAMPTZ | Nullable | When token was called |
| `started_at` | TIMESTAMPTZ | Nullable | Consultation start |
| `completed_at` | TIMESTAMPTZ | Nullable | When service finished |
| `skipped_at` | TIMESTAMPTZ | Nullable | If patient was skipped |
| `called_by` | UUID | FK → `users.id` | Staff who called the token |
| `handled_by` | UUID | FK → `users.id` | Staff who served the patient |
| `waiting_duration` | INTEGER | Default `0` | Minutes waited |
| `service_duration` | INTEGER | Default `0` | Minutes in service |
| `department_sequence` | INTEGER | Default `1` | Step in multi-dept journey |
| `notes` | VARCHAR(2000) | Nullable | |
| `moved_to_dept_id` | UUID | FK → `departments.id` | Where patient was transferred |
| `is_active` | BOOLEAN | Default `true`, Indexed | Is this the current active queue? |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |
| `created_by` | UUID | Nullable | Staff who registered/transferred |
| `updated_by` | UUID | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | |
| `deleted_at` | TIMESTAMPTZ | Nullable | |

---

## 7. `vitals`
> **Purpose:** Stores patient vital signs recorded during a visit. Linked to a visit; may be recorded multiple times.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `temperature` | VARCHAR(10) | Nullable | e.g. `98.6°F` |
| `blood_pressure` | VARCHAR(20) | Nullable | e.g. `120/80` |
| `sugar_level` | VARCHAR(20) | Nullable | e.g. `110 mg/dL` |
| `pulse` | VARCHAR(10) | Nullable | e.g. `72 bpm` |
| `spo2` | VARCHAR(10) | Nullable | e.g. `98%` |
| `pain_score` | INTEGER | Nullable | 0–10 scale |
| `severity` | VARCHAR(20) | Nullable | low, medium, high |
| `recorded_by` | UUID | Nullable | Staff who recorded vitals |
| `recorded_at` | TIMESTAMPTZ | Server Default | |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |
| `created_by` | UUID | Nullable | |
| `updated_by` | UUID | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | |
| `deleted_at` | TIMESTAMPTZ | Nullable | |

---

## 8. `diagnoses`
> **Purpose:** Stores clinical diagnoses made during a visit. Supports both provisional and final diagnoses with optional ICD codes.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `patient_id` | UUID | FK → `patients.id`, Indexed | |
| `diagnosis_type` | VARCHAR(50) | Default `provisional` | `provisional` or `final` |
| `description` | TEXT | NOT NULL | Diagnosis text |
| `icd_code` | VARCHAR(20) | Nullable | International Classification Code |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `created_by` | UUID | Nullable | Doctor who added it |
| `is_deleted` | BOOLEAN | Default `false` | |

---

## 9. `prescriptions`
> **Purpose:** Stores medication orders written during a visit. Includes billing fields to track payment status per medication line. Linked to a department (prescribing unit).

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `patient_id` | UUID | FK → `patients.id`, Indexed | |
| `medicine_name` | VARCHAR(200) | NOT NULL | e.g. `Paracetamol 500mg` |
| `dosage` | VARCHAR(50) | Nullable | e.g. `500mg` |
| `frequency` | VARCHAR(100) | Nullable | e.g. `1-0-1` |
| `duration` | VARCHAR(50) | Nullable | e.g. `5 days` |
| `unit_price` | FLOAT | Default `0.0` | Price per unit |
| `quantity` | INTEGER | Default `1` | Number of units |
| `total_price` | FLOAT | Default `0.0` | `quantity × unit_price` |
| `is_billed` | BOOLEAN | Default `false` | Added to bill? |
| `payment_method` | VARCHAR(50) | Nullable | `Cash`, `UPI`, `Card` (set once paid) |
| `notes` | TEXT | Nullable | Special instructions |
| `department_id` | UUID | FK → `departments.id` | Prescribing department |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `created_by` | UUID | Nullable | |
| `is_deleted` | BOOLEAN | Default `false` | |

---

## 10. `bills`
> **Purpose:** Parent-level invoice per visit. Tracks the overall total, payment status, and payment method. Each bill has multiple line items.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `invoice_number` | VARCHAR(50) | UNIQUE, Indexed | e.g. `INV-20240509-001` |
| `total_amount` | FLOAT | Default `0.0` | Sum of all bill items |
| `status` | VARCHAR(30) | Default `pending` | `pending`, `paid`, `cancelled` |
| `payment_method` | VARCHAR(50) | Nullable | `cash`, `card`, `insurance` |
| `generated_at` | TIMESTAMPTZ | Server Default | |
| `paid_at` | TIMESTAMPTZ | Nullable | When fully settled |
| `generated_by` | UUID | Nullable | Staff who generated bill |

---

## 11. `bill_items`
> **Purpose:** Individual line items in a bill — consultation fees, medication charges, lab fees, miscellaneous charges. Each item is linked to a department and optionally to a prescription.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `bill_id` | UUID | FK → `bills.id` | Parent bill |
| `department_id` | UUID | FK → `departments.id`, Nullable | Which dept charged this |
| `item_name` | VARCHAR(200) | NOT NULL | e.g. `OPD Consultation`, `Paracetamol` |
| `category` | VARCHAR(50) | Default `service` | `service`, `medication`, `laboratory` |
| `quantity` | FLOAT | Default `1.0` | |
| `unit_price` | FLOAT | Default `0.0` | |
| `amount` | FLOAT | Default `0.0` | `quantity × unit_price` |
| `is_paid` | BOOLEAN | Default `false` | Has this line been paid? |
| `payment_method` | VARCHAR(50) | Nullable | `Cash`, `UPI`, `Card` |
| `prescription_id` | UUID | FK → `prescriptions.id`, Nullable | Linked medication |

---

## 12. `department_visit_logs`
> **Purpose:** Audit trail of a patient's journey through each department. One record per department stop. Used for the "Treatment Journey" timeline view.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `visit_id` | UUID | FK → `visits.id`, Indexed | |
| `department_id` | UUID | FK → `departments.id` | |
| `queue_id` | UUID | FK → `queues.id`, Nullable | Associated queue entry |
| `sequence_number` | INTEGER | NOT NULL | 1st dept, 2nd dept, etc. |
| `token_number` | VARCHAR(50) | Nullable | |
| `status` | VARCHAR(30) | Default `pending` | |
| `entered_at` | TIMESTAMPTZ | Server Default | When patient arrived |
| `queue_assigned_at` | TIMESTAMPTZ | Nullable | |
| `called_at` | TIMESTAMPTZ | Nullable | |
| `started_at` | TIMESTAMPTZ | Nullable | |
| `completed_at` | TIMESTAMPTZ | Nullable | |
| `exited_at` | TIMESTAMPTZ | Nullable | When patient left this dept |
| `waiting_duration` | INTEGER | Default `0` | Minutes waited here |
| `service_duration` | INTEGER | Default `0` | Minutes served here |
| `total_duration` | INTEGER | Default `0` | Total time in this dept |
| `called_by` | UUID | Nullable | Staff who called |
| `handled_by` | UUID | Nullable | Staff who served |
| `dept_data` | JSON | Nullable | Flexible extra data |
| `notes` | TEXT | Nullable | |
| `next_department_id` | UUID | Nullable | Where patient went next |
| `previous_department_id` | UUID | Nullable | Where patient came from |
| `auto_routed` | BOOLEAN | Default `false` | Was this auto-routed? |
| `is_ready_for_discharge` | BOOLEAN | Default `false` | |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |

---

## 13. `queue_histories`
> **Purpose:** Immutable audit log of every status/priority change made to a queue entry. Used for investigating queue mismanagement or disputes.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `queue_id` | UUID | FK → `queues.id` | |
| `visit_id` | UUID | FK → `visits.id` | |
| `action` | VARCHAR(50) | NOT NULL | e.g. `status_change`, `priority_update` |
| `old_status` | VARCHAR(30) | Nullable | |
| `new_status` | VARCHAR(30) | Nullable | |
| `old_priority` | FLOAT | Nullable | |
| `new_priority` | FLOAT | Nullable | |
| `old_position` | INTEGER | Nullable | |
| `new_position` | INTEGER | Nullable | |
| `performed_by` | UUID | Nullable | Staff who made the change |
| `performed_by_role` | VARCHAR(50) | Nullable | Role at time of action |
| `performed_at` | TIMESTAMPTZ | Server Default | |
| `reason` | VARCHAR(255) | Nullable | Why the change was made |
| `history_metadata` | JSON | Nullable | Extra context |

---

## 14. `staff_activity_logs`
> **Purpose:** System-wide audit trail of all significant actions performed by any staff member (login, update patient, complete service, etc.).

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → `users.id` | |
| `action` | VARCHAR(100) | NOT NULL | e.g. `login`, `update_prescription` |
| `entity_type` | VARCHAR(50) | Nullable | e.g. `Queue`, `Prescription` |
| `entity_id` | UUID | Nullable | ID of the affected entity |
| `activity_details` | JSON | Nullable | Before/after values |
| `ip_address` | VARCHAR(45) | Nullable | Client IP |
| `user_agent` | VARCHAR(255) | Nullable | Browser/device info |
| `performed_at` | TIMESTAMPTZ | Server Default | |

---

## 15. `staff_schedules`
> **Purpose:** Tracks staff shift schedules, attendance, and leave for availability management.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → `users.id` | |
| `shift_date` | TIMESTAMPTZ | NOT NULL | Date of the shift |
| `shift_start` | TIME | NOT NULL | Shift start time |
| `shift_end` | TIME | NOT NULL | Shift end time |
| `break_start` | TIME | Nullable | |
| `break_end` | TIME | Nullable | |
| `is_present` | BOOLEAN | Default `true` | Attended shift? |
| `is_on_leave` | BOOLEAN | Default `false` | On approved leave? |
| `leave_reason` | VARCHAR(255) | Nullable | |
| `assigned_department_id` | UUID | FK → `departments.id`, Nullable | Override dept for this shift |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |

---

## 16. `token_counters`
> **Purpose:** Per-department daily token number tracker. Resets each day to ensure tokens start from 1 every morning.

| Column | Data Type | Constraint | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `department_id` | UUID | FK → `departments.id`, Nullable | |
| `counter_date` | TIMESTAMPTZ | NOT NULL | Date of this counter |
| `current_number` | INTEGER | Default `0` | Last issued token number |
| `token_prefix` | VARCHAR(10) | NOT NULL | e.g. `OPD`, `PH` |
| `is_reset` | BOOLEAN | Default `false` | Has today's counter been reset? |
| `reset_at` | TIMESTAMPTZ | Nullable | When was it last reset |
| `created_at` | TIMESTAMPTZ | Server Default | |
| `updated_at` | TIMESTAMPTZ | Nullable | |

---

## Quick Summary by Category

| Category | Tables |
|---|---|
| **Identity & Access** | `roles`, `users` |
| **Hospital Structure** | `departments` |
| **Patient Records** | `patients`, `visits` |
| **Clinical Data** | `vitals`, `diagnoses`, `prescriptions` |
| **Queue Management** | `queues`, `token_counters`, `queue_histories` |
| **Patient Journey** | `department_visit_logs` |
| **Billing & Finance** | `bills`, `bill_items` |
| **Audit & Compliance** | `staff_activity_logs`, `staff_schedules` |
