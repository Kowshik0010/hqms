# Hospital Queue Management System (HQMS)
## Comprehensive Manual Testing & Quality Assurance Suite

This document serves as the master QA manual for testing the clinical, administrative, and financial workflows of the Hospital Queue Management System. It outline all major testing scenarios, role-based pathways, verification criteria, and validation workflows.

---

## 🔑 1. Environment & Pre-configured Test Credentials

Ensure both frontend and backend are active locally. Use the following test credentials to toggle between roles to verify Role-Based Access Control (RBAC).

| Role | Username | Password | Access Rights & Workbench Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Full visibility, analytics dashboard, patient journey explorer, LOV creation, and database settings. |
| **OPD Doctor** | `doctor_opd` | `doc123` | Clinical assessment inputs, diagnoses records, and prescription creation for outpatient consultations. |
| **Pharmacist** | `pharmacist` | `pharm123` | Default medication dispensing landing, bulk medicine price sync, and pharmacy transaction processing. |
| **Discharge Admin** | `discharge_clerk` | `clerk123` | Financial workbench, manual service items addition, full invoice collection, and patient departure clearing. |

---

## 🚀 Phase 1: Patient Admission & Queue Entry

### TC-1.1: Patient Intake & Registration (Front Desk)
*   **Prerequisites**: Logged in as `admin`.
*   **Step-by-step Instructions**:
    1. Navigate to the **Front Desk** / **Patient Intake** menu.
    2. Click the primary-colored **New Patient** button.
    3. Input the required details:
        *   *Name*: `Aarav Sharma`
        *   *Age*: `32`
        *   *Gender*: `Male`
        *   *Blood Group*: `B+`
        *   *Phone Number*: `9876543210` (Validate 10-digit mask)
        *   *Father/Spouse Name*: `Vijay Sharma`
    4. Select Target Department: **Outpatient Department (OPD)**.
    5. Click **Submit**.
*   **Expected Result**: 
    *   A unique incremental global token (e.g., `TKN0001` or `TKN0002`) is automatically generated.
    *   Patient Aarav Sharma appears at the top of the **Active Queue** in the Outpatient Department.
    *   A corresponding record is created in the database and visible inside the **Patient Directory**.

### TC-1.2: Nursing Vital Checks & Triage Allocation
*   **Prerequisites**: Active token in the queue.
*   **Step-by-step Instructions**:
    1. On the **Queue List** view, select patient Aarav Sharma.
    2. Click on the **Record Vitals** action button.
    3. Input clinical values:
        *   *Temperature*: `98.6°F`
        *   *Blood Pressure*: `120/80 mmHg`
        *   *Pulse*: `72 bpm`
        *   *SpO2*: `98%`
    4. Assign **Triage Severity Level**:
        *   *Level 1-2*: Emergency (Card lights up in high-visibility Red)
        *   *Level 3-4*: Urgent (Card lights up in Orange)
        *   *Level 5*: Routine (Card lights up in Green)
    5. Click **Save Vitals**.
*   **Expected Result**:
    *   Vitals are stored and display as a high-contrast badge on the patient journey card.
    *   The emergency level color-code updates dynamically in the Queue list for high clinical awareness.

---

## 🩺 Phase 2: Doctor Consultation & Clinical Assessment

### TC-2.1: Consultation Recording & Assessment Saving
*   **Prerequisites**: Logged in as `doctor_opd`. Active token assigned to OPD.
*   **Step-by-step Instructions**:
    1. Open the **Doctor Workbench** for the active patient Aarav Sharma.
    2. Verify the top header card is styled with a premium rounded layout (`rounded-3xl`) and vibrant gradient highlights.
    3. Locate the **Clinical Assessment & Case Summary** form.
    4. Input details:
        *   *Findings/Observation*: `Patient presents with acute fever, sore throat, and muscular fatigue for 3 days.`
        *   *Assessment Type*: Select **Provisional** from the dropdown.
    5. Click **Save Assessment**.
*   **Expected Result**:
    *   The "Save Assessment" button and the dropdown perfectly align on the exact same vertical grid with the bottom of the observations textarea.
    *   The observation record is saved to the patient summary without refreshing the page, displaying a confirmation toast.

### TC-2.2: Medication Prescription & Real-time Billing Sync
*   **Prerequisites**: Patient assessment is saved.
*   **Step-by-step Instructions**:
    1. Scroll down to the **Medical Prescriptions** section.
    2. Add a new item:
        *   *Medicine*: `Paracetamol`
        *   *Dosage*: `500mg`
        *   *Frequency*: `1-0-1` (twice daily)
        *   *Duration*: `5 Days`
        *   *Quantity*: `10`
        *   *Unit Price (₹)*: `2.50`
    3. Hover over the **Add** button (Verify text is clean, centered, and has micro-scale animation). Click **Add**.
    4. Verify the medication appears in the active prescription list.
    5. Switch over to the **Billing summary** panel in the workbench.
*   **Expected Result**:
    *   The medication is registered successfully.
    *   The unit price (₹2.50) and quantity (10) are multiplied (₹25.00) and synced automatically to the patient's global invoice.
    *   The overall outstanding balance on the workbench updates in real-time.

---

## 💊 Phase 3: Pharmacy Dispensing & Department Coordination

### TC-3.1: Pharmacy Intake & Workbench Default Landing
*   **Prerequisites**: Logged in as `pharmacist`.
*   **Step-by-step Instructions**:
    1. Click on the **Doctor Workbench** or **Pharmacy Portal**.
    2. Confirm that the default landing page is the **Medication Dispensing** / **Pharmacy Workbench** tab.
    3. Verify that the clinical "Treatment Journey" tabs are cleanly hidden for pharmacists to prevent security or data pollution.
*   **Expected Result**:
    *   The interface presents only medicine-related datasets.
    *   The source department (OPD) is clearly shown next to each prescription item.

### TC-3.2: Row-Level Medication Price & Quantity Editing
*   **Prerequisites**: Active prescriptions pending.
*   **Step-by-step Instructions**:
    1. Locate the prescription list in the Pharmacy Workbench.
    2. Click the **Edit** (inline pen icon) on any medication row.
    3. Modify:
        *   *Quantity*: Increase from `10` to `15`
        *   *Unit Price (₹)*: Change from `2.50` to `3.00`
    4. Click the green inline **Save** checkmark.
*   **Expected Result**:
    *   The updated total amount (₹45.00) recalculates instantly in the row.
    *   The changes immediately propagate to the central billing module without creating duplicate bill items.

---

## 💳 Phase 4: Settle Bills & Discharge Clearance

### TC-4.1: Department-wise Payment Collection
*   **Prerequisites**: Logged in as `discharge_clerk` or `admin`. Patient has completed clinical services and is routed to the Discharge department.
*   **Step-by-step Instructions**:
    1. Open the **Discharge Workbench** for Aarav Sharma.
    2. Locate the pending departmental summaries (e.g., OPD Consultation, Pharmacy, Labs).
    3. Next to the Pharmacy summary, click **Pay Bill** or **Settle Department**.
    4. Select Payment Method: **UPI** (or Cash/Card).
    5. Confirm the transaction.
*   **Expected Result**:
    *   The pharmacy item status switches from "Unpaid" to a green **Paid** badge.
    *   The "Confirm Final Discharge" button remains locked / disabled with a message indicating other department items are still pending settlement (if any).

### TC-4.2: Clearance Verification & Final Discharge Action
*   **Prerequisites**: All outstanding items settled.
*   **Step-by-step Instructions**:
    1. Ensure all bill items are fully paid (OPD service fee, medication fee).
    2. Notice that the bottom button transitions dynamically to a green, active **Confirm Final Discharge** button.
    3. Click **Confirm Final Discharge**.
*   **Expected Result**:
    *   A success toast "Patient Discharged Successfully!" appears.
    *   The patient's status in the database transitions to `discharged`.
    *   Their queue record is closed, and they are removed from the active lists.
    *   The global `Bill` is flagged as `"paid"` with a timestamp matching the discharge time.

---

## 📊 Phase 5: Financial Analytics & Control Panel Verification

### TC-5.1: Real-time Revenue & Trend Dashboards
*   **Prerequisites**: At least one patient has been discharged with a settled bill. Logged in as `admin`.
*   **Step-by-step Instructions**:
    1. Navigate to the **Analytics Dashboard** / **Financial Reports** from the sidebar.
    2. Set Year Filter to `2026`.
    3. Observe the key charts and KPI cards.
*   **Expected Result**:
    *   **Total Revenue Collected** card shows the non-zero sum of all paid bills.
    *   The **Monthly Revenue** chart shows a bar for `May` matching the backfilled / discharged transaction totals.
    *   The **Revenue: Dept Wise** table lists departments (like Outpatient Department) alongside the specific revenue collected.
    *   The backend completes queries successfully with no timezone-comparison or missing relationship exceptions.

---

## 🛡️ Phase 6: Edge Cases & Exceptional Scenarios

### TC-6.1: Preventing Premature Discharges
*   **Scenario**: Clerk attempts to finalize discharge before clinical staff marks "Ready for Discharge".
*   **Verification**: 
    1. Attempt to discharge a patient whose consultation is still in progress.
    2. Confirm the **Confirm Final Discharge** button is physically disabled with a warning indicating some departments have not marked the patient as cleared.
    3. Verify that backend endpoints block unauthorized payment transitions by raising a validation error.

### TC-6.2: Out-of-bounds Dynamic Formatting Tests
*   **Scenario**: Lengthy names or massive currency values.
*   **Verification**:
    1. Register a patient with a extremely long name (e.g., `Dr. Subramanian Balasubramanyam Ramachandran`).
    2. View the active queue list and patient sticky header.
    3. Confirm that text wraps cleanly, uses ellipsis (`truncate`), and doesn't break the beautiful layout of card headers or overlap with badges.
