import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { InputTextarea } from "primereact/inputtextarea";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown } from "primereact/dropdown";
import { TabView, TabPanel } from "primereact/tabview";
import { Divider } from "primereact/divider";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { InputNumber } from "primereact/inputnumber";

import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { showSuccess, showError } from "../utils/toast";
import { useLoader } from "../hooks/useLoader";

export default function DoctorWorkbench() {
  const { dept_id, visit_id } = useParams();
  const navigate = useNavigate();
  const { get, post, patch, remove } = useApi();
  const { showLoader, hideLoader } = useLoader();

  const [visit, setVisit] = useState<any>(null);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [routingVisible, setRoutingVisible] = useState(false);

  const userRaw = localStorage.getItem("user_profile");
  const user = userRaw ? JSON.parse(userRaw) : null;
  const STAFF_UUID = user?.id || "00000000-0000-0000-0000-000000000000";

  const IS_ADMIN = user?.role?.toLowerCase() === "admin";

  // Robust Department Detection
  const currentDeptLabel =
    departments.find(
      (d) => String(d.value).toLowerCase() === String(dept_id).toLowerCase()
    )?.label?.toUpperCase() || "";
  const contextDept =
    currentDeptLabel ||
    visit?.current_queue?.department_name?.toUpperCase() ||
    visit?.department_name?.toUpperCase() ||
    user?.department_name?.toUpperCase() ||
    "";

  const IS_PHARMACY =
    contextDept.includes("PHARMACY") ||
    contextDept.includes("PHARMA") ||
    user?.role?.toLowerCase().includes("pharmacist") ||
    user?.role?.toLowerCase().includes("pharmacy") ||
    (IS_ADMIN && (contextDept.includes("PHARMACY") || contextDept.includes("PHARMA") || String(dept_id).toLowerCase().includes("pharm")));

  const IS_DISCHARGE =
    contextDept.includes("DISCHARGE") ||
    contextDept.includes("BILLING") ||
    contextDept.includes("CASHIER") ||
    user?.role?.toLowerCase().includes("cashier") ||
    user?.role?.toLowerCase().includes("accountant") ||
    visit?.current_queue?.is_ready_for_discharge === true ||
    visit?.is_ready_for_discharge === true;

  const IS_CLINICAL = !IS_PHARMACY && !IS_DISCHARGE;

  // Form states
  const [newDiag, setNewDiag] = useState<any>({
    diagnosis_type: "provisional",
    description: "",
  });
  const [newPresc, setNewPresc] = useState({
    medicine_name: "",
    dosage: "",
    frequency: "",
    duration: "",
    notes: "",
    unit_price: 0,
    quantity: 1,
  });
  const [editingPrescId, setEditingPrescId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  // const [payDialogVisible, setPayDialogVisible] = useState(false);
  // const [payMethod, setPayMethod] = useState("Cash");
  // const [payItem, setPayItem] = useState<any>(null);
  const [billManualForm, setBillManualForm] = useState({
    item_name: "",
    amount: 0,
  });

  const fetchWorkbenchData = async () => {
    try {
      showLoader();
      const [vRes, diagRes, prescRes] = await Promise.all([
        get(`${ENDPOINTS.GET_ALL_VISITS}/${visit_id}/details`),
        get(`${ENDPOINTS.DIAGNOSIS}/visit/${visit_id}`),
        get(`${ENDPOINTS.PRESCRIPTION}/visit/${visit_id}`),
      ]);

      // The middleware wraps responses in {success, data, message}
      setVisit(vRes.data || vRes);
      setDiagnoses(
        Array.isArray(diagRes.data)
          ? diagRes.data
          : Array.isArray(diagRes)
            ? diagRes
            : [],
      );
      const fetchedPrescs = (
        Array.isArray(prescRes.data)
          ? prescRes.data
          : Array.isArray(prescRes)
            ? prescRes
            : []
      ).map((p: any) => ({
        ...p,
        department_name: p.department_name || "General / OPD",
      }));

      // Show all prescriptions for all departments to allow tracking billed items.
      setPrescriptions(fetchedPrescs);

      // Fetch departments for routing
      const deptsRes = await get(`${ENDPOINTS.COMMON_LOV}/departments`);
      const mappedDepts = (deptsRes.data || []).map((d: any) => ({
        label: d.name,
        value: d.id,
      }));
      setDepartments(mappedDepts);
    } catch (err: any) {
      console.error("Workbench Load Error:", err);
      showError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load workbench data",
      );
    } finally {
      hideLoader();
    }
  };

  useEffect(() => {
    if (visit_id) fetchWorkbenchData();
  }, [visit_id]);

  const handleAddDiagnosis = async () => {
    if (!newDiag.description) return;
    try {
      await post(ENDPOINTS.DIAGNOSIS, {
        ...newDiag,
        visit_id,
        patient_id: visit.patient?.id,
      });
      showSuccess("Diagnosis added");
      setNewDiag({ description: "", diagnosis_type: "provisional" });
      fetchWorkbenchData();
    } catch (err) {
      showError("Failed to add diagnosis");
    }
  };

  const handleSavePrescription = async () => {
    if (!newPresc.medicine_name) {
      showError("Medicine name is required");
      return;
    }
    if (IS_PHARMACY) {
      if (newPresc.quantity <= 0) {
        showError("Quantity must be greater than zero");
        return;
      }
      if (newPresc.unit_price <= 0) {
        showError("Unit price must be greater than zero");
        return;
      }
    }
    try {
      if (editingPrescId) {
        await patch(`${ENDPOINTS.PRESCRIPTION}/${editingPrescId}`, {
          ...newPresc,
        });
        showSuccess("Prescription updated");
      } else {
        await post(ENDPOINTS.PRESCRIPTION, {
          ...newPresc,
          visit_id,
          patient_id: visit.patient?.id,
          department_id: dept_id,
        });
        showSuccess("Prescription added");
      }
      setNewPresc({
        medicine_name: "",
        dosage: "",
        frequency: "",
        duration: "",
        notes: "",
        unit_price: 0,
        quantity: 1,
      });
      setEditingPrescId(null);
      fetchWorkbenchData();
    } catch (err) {
      showError("Failed to save prescription");
    }
  };

  const handleSyncToBill = async () => {
    try {
      showLoader();
      await post(`${ENDPOINTS.PRESCRIPTION}/sync-bill/${visit_id}`, {});
      showSuccess("Medications synced to bill");
      fetchWorkbenchData();
    } catch (err: any) {
      showError(err?.response?.data?.detail || "Sync failed");
    } finally {
      hideLoader();
    }
  };

  const handleLocalChange = (rowId: string, field: string, value: any) => {
    setPrescriptions((prev) =>
      prev.map((p) => (p.id === rowId ? { ...p, [field]: value } : p)),
    );
  };

  const handleInlineUpdate = async (row: any, field: string, value: any) => {
    try {
      const updatedRow = {
        medicine_name: row.medicine_name,
        dosage: row.dosage || "",
        frequency: row.frequency || "",
        duration: row.duration || "",
        notes: row.notes || "",
        unit_price: row.unit_price || 0,
        quantity: row.quantity || 1,
        ...row,
        [field]: value,
      };
      await patch(`${ENDPOINTS.PRESCRIPTION}/${row.id}`, {
        medicine_name: updatedRow.medicine_name,
        dosage: updatedRow.dosage,
        frequency: updatedRow.frequency,
        duration: updatedRow.duration,
        notes: updatedRow.notes,
        unit_price: updatedRow.unit_price,
        quantity: updatedRow.quantity,
      });
      await post(`${ENDPOINTS.PRESCRIPTION}/sync-bill/${visit_id}`, {});
      fetchWorkbenchData();
    } catch (err) {
      console.error("Failed to update prescription inline", err);
    }
  };

  const handleDeletePrescription = async (id: string) => {
    try {
      showLoader();
      await remove(`${ENDPOINTS.PRESCRIPTION}/${id}`);
      showSuccess("Medication removed from order");
      fetchWorkbenchData();
    } catch (err: any) {
      showError("Failed to delete medication");
    } finally {
      hideLoader();
    }
  };

  // const handleUpdateMedicationStatus = async (
  //   itemId: string,
  //   method: string | null,
  // ) => {
  //   try {
  //     showLoader();
  //     await patch(`${ENDPOINTS.PRESCRIPTION}/${itemId}`, {
  //       payment_method: method,
  //     });
  //     showSuccess(method ? `Paid via ${method}` : "Status Reset");
  //     fetchWorkbenchData();
  //   } catch (err: any) {
  //     showError("Update failed");
  //   } finally {
  //     hideLoader();
  //   }
  // };

  const handleBulkUpdateMedicationStatus = async (
    itemIds: string[],
    method: string,
  ) => {
    try {
      showLoader();
      // Sequential updates to avoid DB transaction deadlocks on the Bill total
      for (const id of itemIds) {
        await patch(`${ENDPOINTS.PRESCRIPTION}/${id}`, {
          payment_method: method,
        });
      }
      showSuccess(`Total Payment Recorded via ${method}`);
      fetchWorkbenchData();
    } catch (err: any) {
      showError("Bulk update failed");
    } finally {
      hideLoader();
    }
  };

  const handlePayDepartment = async (deptName: string, method: string) => {
    if (!visit?.bill_items) return;
    try {
      showLoader();
      const itemsToPay = visit.bill_items.filter(
        (i: any) =>
          (i.department_name || "Hospital Service") === deptName && !i.is_paid,
      );

      for (const item of itemsToPay) {
        await patch(`/billing/items/${item.id}`, {
          is_paid: true,
          payment_method: method,
        });
      }

      showSuccess(`Total ${deptName} bill settled via ${method}`);
      fetchWorkbenchData();
    } catch (err) {
      showError("Departmental payment failed");
    } finally {
      hideLoader();
    }
  };

  const [transferDeptId, setTransferDeptId] = useState<string | null>(null);
  const [deptReport, setDeptReport] = useState("");

  const handleCompleteService = async (targetDeptId?: string) => {
    const finalTarget =
      typeof targetDeptId === "string" ? targetDeptId : transferDeptId;
    if (!visit?.active_queue_id) return;
    try {
      showLoader();

      // 1. Sync prescriptions if any
      await post(`${ENDPOINTS.PRESCRIPTION_SYNC}/${visit_id}`, {});

      // 2. Complete current service.
      // The backend auto-creates the new queue entry in the target department
      // when moved_to_dept_id is provided — no need to call JOIN_QUEUE separately.
      await post(
        `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", visit.active_queue_id)}`,
        {
          completed_by: STAFF_UUID,
          notes: deptReport || "Consultation completed from workbench",
          moved_to_dept_id: finalTarget,
        },
      );

      showSuccess(
        finalTarget ? "Patient routed successfully!" : "Service completed.",
      );
      setRoutingVisible(false);
      navigate(dept_id ? `/queue/${dept_id}` : "/queue");
    } catch (err: any) {
      showError(err.response?.data?.message || "Operation failed");
    } finally {
      hideLoader();
    }
  };

  const handleDischargePatient = async () => {
    try {
      showLoader();

      // Complete the discharge queue entry
      if (visit.active_queue_id) {
        await post(
          `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", visit.active_queue_id)}`,
          {
            completed_by: STAFF_UUID,
            notes: "All bills settled. Final discharge completed.",
            is_ready_for_discharge: true,
          },
        );
      }

      showSuccess("Patient Discharged Successfully!");
      navigate(dept_id ? `/queue/${dept_id}` : "/queue");
    } catch (err: any) {
      showError(err?.response?.data?.message || "Discharge failed");
    } finally {
      hideLoader();
    }
  };

  if (!visit)
    return <div className="p-5 text-center">Loading workbench...</div>;

  return (
    <div className="p-4 pb-32 space-y-4 bg-gray-50 min-h-screen">
      <style>{`
        .p-row-editor-save-icon { color: #22c55e !important; font-weight: 900 !important; }
        .p-row-editor-cancel-icon { color: #ef4444 !important; font-weight: 900 !important; }
        .row-locked .p-row-editor-init { display: none !important; }
        .row-locked { background-color: #f8fafc !important; opacity: 0.8; pointer-events: none; }
        .p-row-editor-init-icon { color: #6366f1 !important; }
      `}</style>
      {/* HEADER SECTION - VIBRANT PRIMARY GLASS */}
      <div className="relative overflow-hidden rounded-3xl shadow-xl shadow-primary/20 bg-gradient-to-r from-primary to-secondary  !border-2 border-gray-200">
        {/* Glass Highlights */}
        <div
          className="absolute inset-0 bg-white/5 backdrop-blur-md"
          style={{
            borderRadius: "20px",
          }}
        ></div>
        <div className="absolute -top-1/2 -right-1/4 w-[150%] h-[150%] bg-gradient-to-bl from-white/10 via-transparent to-transparent rotate-6"></div>

        <div className="relative p-3 px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <Button
              icon="pi pi-arrow-left"
              onClick={() =>
                navigate(
                  dept_id
                    ? `/queue/${dept_id}`
                    : `/queue/${visit.current_queue?.department_id || visit.department_id}`,
                )
              }
              className="p-button-rounded bg-white/10 border-none text-white hover:bg-white/20 w-10 h-10"
            />
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black text-blue-100 uppercase tracking-widest">
                  Medical Case File
                </span>
                <Tag
                  value={visit.status.toUpperCase()}
                  className="bg-white/20 text-white border-none text-[8px] px-2 rounded-full"
                />
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-none mb-1">
                {visit.patient?.full_name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-blue-100/70">
                <span className="bg-white/10 px-1.5 py-0.5 rounded border border-white/10 uppercase text-[10px]">
                  {visit.visit_number}
                </span>
                <span className="w-1 h-1 rounded-full bg-white/30"></span>
                <span>
                  {visit.patient?.gender?.charAt(0).toUpperCase()} •{" "}
                  {visit.patient?.age} Yrs
                </span>
                {visit.current_queue?.assigned_by_name && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-white/30"></span>
                    <span className="bg-amber-500/20 text-amber-200 px-2.5 py-0.5 rounded-full border border-amber-500/30 uppercase text-[9px] font-black tracking-widest flex items-center gap-1 shadow-sm">
                      <i className="pi pi-user-edit text-[8px]"></i>
                      Assigned By: {visit.current_queue.assigned_by_name}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl p-1.5 rounded-xl border border-white/10 shadow-inner">
            <div className="bg-secondary px-4 py-1.5 rounded-lg shadow-lg flex flex-col items-center">
              <span className="text-[8px] font-black text-white/80 uppercase mb-0.5">
                Queue Token
              </span>
              <span className="text-xl font-black text-white leading-none">
                {visit.current_queue?.main_token || "---"}
              </span>
            </div>

            <div className="flex gap-2 pl-1">
              <Button
                label="Complete Service"
                icon="pi pi-check-circle"
                className="p-button-sm font-black px-4 h-9 rounded-lg !border-none !text-white !bg-[#22c55e] hover:!bg-[#16a34a] shadow-xl shadow-green-500/20 transition-all hover:scale-105"
                onClick={() => setRoutingVisible(true)}
              />
              <Button
                label="Exit"
                icon="pi pi-sign-out"
                className="p-button-sm font-bold px-4 h-9 rounded-lg !border-none !text-white !bg-[#ef4444] hover:!bg-[#dc2626] shadow-xl shadow-red-500/20 transition-all"
                onClick={() =>
                  navigate(
                    dept_id
                      ? `/queue/${dept_id}`
                      : `/queue/${visit.current_queue?.department_id || visit.department_id}`,
                  )
                }
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {/* TOP ROW - STATS & VITALS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* VITALS CARD */}
          <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-lg shadow-blue-500/5 group transition-all">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
            <div className="p-3">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-xs font-black text-gray-800 uppercase tracking-widest flex items-center gap-2">
                  <i className="pi pi-activity text-blue-500 animate-pulse text-[10px]"></i>
                  Latest Vitals
                </h3>
                {visit.vitals && (
                  <Tag
                    value="REAL-TIME"
                    className="bg-blue-50 text-blue-600 text-[7px] font-black border-none"
                  />
                )}
              </div>
              {visit.vitals ? (
                <div className="grid grid-cols-4 gap-2">
                  {[
                    {
                      label: "Temp",
                      value: `${visit.vitals.temperature}°F`,
                      icon: "pi-sun",
                      color: "text-orange-500",
                    },
                    {
                      label: "BP",
                      value: visit.vitals.blood_pressure,
                      icon: "pi-chart-bar",
                      color: "text-red-500",
                    },
                    {
                      label: "Pulse",
                      value: `${visit.vitals.pulse} bpm`,
                      icon: "pi-heart",
                      color: "text-pink-500",
                    },
                    {
                      label: "SpO2",
                      value: `${visit.vitals.spo2 || "N/A"}%`,
                      icon: "pi-cloud",
                      color: "text-blue-500",
                    },
                  ].map((v, i) => (
                    <div
                      key={i}
                      className="bg-gray-50/50 p-2 rounded-xl border border-gray-100 flex flex-col items-center group-hover:bg-white transition-colors"
                    >
                      <i
                        className={`pi ${v.icon} ${v.color} text-[10px] mb-0.5`}
                      ></i>
                      <span className="text-sm font-black text-gray-900 leading-none">
                        {v.value.split(" ")[0]}
                      </span>
                      <span className="text-[8px] font-bold text-gray-400 uppercase mt-0.5 tracking-tighter">
                        {v.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-2.5 flex items-center gap-2 justify-center opacity-40">
                  <i className="pi pi-info-circle text-sm"></i>
                  <span className="text-[9px] font-black uppercase">
                    No Vitals Recorded
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* CLINICAL CONTEXT CARD */}
          <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-lg shadow-purple-500/5">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
            <div className="p-3">
              <h3 className="text-xs font-black text-gray-800 uppercase tracking-widest flex items-center gap-2 mb-2">
                <i className="pi pi-bookmark-fill text-purple-500 text-[10px]"></i>
                Clinical Context
              </h3>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-8 bg-purple-50/50 p-2 rounded-xl border border-purple-100/50 flex flex-col justify-center min-h-[46px]">
                  <label className="text-[8px] font-black text-purple-400 uppercase tracking-[0.1em] block leading-none mb-0.5">
                    Chief Complaint
                  </label>
                  <p className="text-xs font-bold text-gray-700 leading-tight italic truncate">
                    " {visit.complaint || "Routine Checkup"} "
                  </p>
                </div>

                <div className="col-span-4 flex items-center justify-between bg-gray-50 p-2 rounded-xl border border-gray-100 h-[46px]">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-gray-400 uppercase tracking-wide">
                      Triage
                    </span>
                    <span className="text-xs font-black text-gray-700">
                      Lvl {visit.triage_level || 5}
                    </span>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shadow ${
                      visit.triage_level <= 2
                        ? "bg-red-500 text-white"
                        : visit.triage_level <= 3
                          ? "bg-orange-500 text-white"
                          : "bg-green-500 text-white"
                    }`}
                  >
                    <i className="pi pi-bolt font-black text-[9px]"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN PANEL - CONSULTATION */}
        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden">
          <TabView
            activeIndex={activeTab}
            onTabChange={(e) => setActiveTab(e.index)}
          >
            {/* CLINICAL TABS (Hidden for Discharge) */}
            {!IS_DISCHARGE ? (
              <TabPanel
                header={
                  IS_PHARMACY ? "Pharmacy Workbench" : "Treatment Journey"
                }
                leftIcon="pi pi-tablet mr-2"
              >
                <div className="p-4 space-y-8">
                  {/* CLINICAL ASSESSMENT (Hidden for Discharge) */}
                  {(IS_CLINICAL || IS_PHARMACY) && (
                    <div className="animate-in fade-in slide-in-from-top duration-700">
                      <div className="bg-primary/5 p-8 pb-10 rounded-3xl border-2 border-primary/20 shadow-xl overflow-hidden relative group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                          <i className="pi pi-file-edit text-6xl"></i>
                        </div>
                        <div className="relative z-10">
                          <h3 className="text-xl font-black text-primary mb-4 flex items-center gap-3">
                            <i className="pi pi-heart-fill"></i>
                            Clinical Assessment & Case Summary
                          </h3>
                          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                            <div className="lg:col-span-3">
                              <label className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em] block mb-2">
                                Findings / Observation Details
                              </label>
                              <InputTextarea
                                value={newDiag.description}
                                onChange={(e) =>
                                  setNewDiag({
                                    ...newDiag,
                                    description: e.target.value,
                                  })
                                }
                                rows={2}
                                placeholder="Describe the patient current condition, symptoms and preliminary findings..."
                                className="w-full h-full min-h-[110px] font-bold text-gray-800 border-none bg-white rounded-2xl p-4 shadow-sm focus:ring-4 focus:ring-primary/20"
                                disabled={!IS_CLINICAL && !IS_ADMIN}
                              />
                            </div>
                            <div className="flex flex-col justify-between gap-4">
                              <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-black text-primary/60 uppercase tracking-[0.2em]">
                                  Assessment Type
                                </label>
                                <Dropdown
                                  value={newDiag.diagnosis_type}
                                  options={[
                                    {
                                      label: "Provisional",
                                      value: "provisional",
                                    },
                                    {
                                      label: "Final (Confirmed)",
                                      value: "final",
                                    },
                                  ]}
                                  onChange={(e) =>
                                    setNewDiag({
                                      ...newDiag,
                                      diagnosis_type: e.value,
                                    })
                                  }
                                  className="w-full rounded-xl border-none shadow-sm font-bold"
                                  disabled={!IS_CLINICAL && !IS_ADMIN}
                                />
                              </div>
                              {(IS_CLINICAL || IS_ADMIN) && (
                                <Button
                                  label="Save Assessment"
                                  icon="pi pi-check"
                                  className="w-full font-black !bg-primary shadow-lg shadow-primary/30 h-12 rounded-xl"
                                  onClick={handleAddDiagnosis}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PREVIOUS FINDINGS LIST */}
                  {diagnoses.length > 0 && (
                    <div className="px-2">
                      <div className="flex flex-wrap gap-2">
                        {diagnoses.map((d: any, idx: number) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-gray-100 shadow-sm"
                          >
                            <Tag
                              value={d.diagnosis_type.toUpperCase()}
                              severity={
                                d.diagnosis_type === "final"
                                  ? "success"
                                  : "warning"
                              }
                              className="text-[8px]"
                            />
                            <span className="text-xs font-bold text-gray-700">
                              {d.description}
                            </span>
                            <span className="text-[9px] text-gray-400 font-mono">
                              [{d.department_name}]
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* ADD MEDICINE FORM - Hidden if all items are already paid */}
                  {IS_PHARMACY ? (
                    prescriptions.length > 0 && prescriptions.every((p) => p.payment_method) && (
                      <div className="bg-green-50 p-6 rounded-2xl border-2 border-dashed border-green-200 flex flex-col items-center justify-center gap-4 animate-in fade-in zoom-in duration-500">
                        <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                          <i className="pi pi-check text-2xl text-white"></i>
                        </div>
                        <div className="text-center">
                          <h3 className="text-xl font-black text-green-800">
                            All Medications Settled
                          </h3>
                          <p className="text-green-600 text-sm font-medium">
                            Please finalize the dispensing process to complete this consultation.
                          </p>
                        </div>
                        <Button
                          label="FINALIZE & DISPENSE MEDICINES"
                          icon="pi pi-print"
                          className="font-black !bg-green-600 !border-none px-12 h-14 rounded-2xl shadow-2xl shadow-green-600/40 hover:scale-105 transition-transform"
                          onClick={() => setRoutingVisible(true)}
                        />
                      </div>
                    )
                  ) : prescriptions.length > 0 && prescriptions.every((p) => p.payment_method) ? (
                    <div className="bg-green-50 p-6 rounded-2xl border-2 border-dashed border-green-200 flex flex-col items-center justify-center gap-4 animate-in fade-in zoom-in duration-500">
                      <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                        <i className="pi pi-check text-2xl text-white"></i>
                      </div>
                      <div className="text-center">
                        <h3 className="text-xl font-black text-green-800">
                          All Medications Settled
                        </h3>
                        <p className="text-green-600 text-sm font-medium">
                          Please finalize the dispensing process to complete
                          this consultation.
                        </p>
                      </div>
                      <Button
                        label="FINALIZE & DISPENSE MEDICINES"
                        icon="pi pi-print"
                        className="font-black !bg-green-600 !border-none px-12 h-14 rounded-2xl shadow-2xl shadow-green-600/40 hover:scale-105 transition-transform"
                        onClick={() => setRoutingVisible(true)}
                      />
                    </div>
                  ) : !IS_PHARMACY ? (
                    <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-100/50 space-y-5 animate-in fade-in duration-500">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                        <div className="md:col-span-3 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Medicine Name
                          </label>
                          <InputText
                            value={newPresc.medicine_name}
                            onChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                medicine_name: e.target.value,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            placeholder="e.g. Paracetamol"
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl px-4"
                            disabled={IS_PHARMACY && !!editingPrescId}
                          />
                        </div>
                        <div className="md:col-span-1 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Dosage
                          </label>
                          <InputText
                            value={newPresc.dosage}
                            onChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                dosage: e.target.value,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            placeholder="500mg"
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl px-2 text-center"
                          />
                        </div>
                        <div className="md:col-span-1 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Freq
                          </label>
                          <InputText
                            value={newPresc.frequency}
                            onChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                frequency: e.target.value,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            placeholder="1-0-1"
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl px-1 text-center"
                          />
                        </div>
                        <div className="md:col-span-1 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Duration
                          </label>
                          <InputText
                            value={newPresc.duration}
                            onChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                duration: e.target.value,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            placeholder="5 Days"
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl px-1 text-center"
                          />
                        </div>
                        <div className="md:col-span-1 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Qty
                          </label>
                          <InputNumber
                            value={newPresc.quantity}
                            onValueChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                quantity: e.value || 1,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            min={1}
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl overflow-hidden"
                            inputClassName="h-11 border-none text-center font-bold px-1 w-full"
                          />
                        </div>
                        <div className="md:col-span-2 flex flex-col gap-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                            Unit Price (₹)
                          </label>
                          <InputNumber
                            value={newPresc.unit_price}
                            onValueChange={(e) =>
                              setNewPresc({
                                ...newPresc,
                                unit_price: e.value || 0,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              )
                            }
                            mode="currency"
                            currency="INR"
                            locale="en-IN"
                            className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 rounded-xl overflow-hidden"
                            inputClassName="h-11 border-none font-bold px-4 w-full"
                          />
                        </div>
                        <div className="md:col-span-3 flex items-end gap-2">
                          <Button
                            icon={editingPrescId ? "pi pi-check" : "pi pi-plus"}
                            label={editingPrescId ? "Update" : "Add Medicine"}
                            className={`w-full font-black text-sm h-11 rounded-xl !border-none shadow-xl flex items-center justify-center transition-all hover:scale-105 ${
                              editingPrescId
                                ? "!bg-amber-500 hover:!bg-amber-600 !text-white shadow-amber-500/20"
                                : "!bg-primary hover:!bg-[#077b80] !text-white shadow-primary/30"
                            }`}
                            onClick={() => {
                              handleSavePrescription().then(() =>
                                handleSyncToBill(),
                              );
                            }}
                          />
                          {editingPrescId && (
                            <Button
                              icon="pi pi-times"
                              className="font-black h-11 w-11 rounded-xl !bg-gray-200 hover:!bg-gray-300 !text-gray-600 !border-none shrink-0"
                              onClick={() => {
                                setEditingPrescId(null);
                                setNewPresc({
                                  medicine_name: "",
                                  dosage: "",
                                  frequency: "",
                                  duration: "",
                                  quantity: 1,
                                  unit_price: 0,
                                  notes: "",
                                });
                              }}
                            />
                          )}
                        </div>{" "}
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] block">
                          Special Instructions / Notes
                        </label>
                        <InputText
                          value={newPresc.notes}
                          onChange={(e) =>
                            setNewPresc({ ...newPresc, notes: e.target.value })
                          }
                          onKeyDown={(e) =>
                            e.key === "Enter" &&
                            handleSavePrescription().then(() =>
                              handleSyncToBill(),
                            )
                          }
                          placeholder="e.g. Take after food, avoid cold water..."
                          className="font-bold border border-gray-200 focus:border-primary shadow-sm h-11 w-full rounded-xl px-4"
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* ── PHARMACY KPI STRIP ─────────────────────────────────── */}
                  {IS_PHARMACY &&
                    (() => {
                      const totalMeds = prescriptions.length;
                      const unpaidAmt = prescriptions
                        .filter((p) => !p.payment_method)
                        .reduce((s, p) => s + (p.total_price || 0), 0);
                      const paidAmt = prescriptions
                        .filter((p) => p.payment_method)
                        .reduce((s, p) => s + (p.total_price || 0), 0);
                      return (
                        <div className="grid grid-cols-3 gap-4 my-2">
                          {[
                            {
                              label: "Total Medications",
                              value: totalMeds,
                              icon: "pi-tablet",
                              color: "from-indigo-500 to-blue-500",
                              text: "text-indigo-700",
                              bg: "bg-indigo-50",
                              border: "border-indigo-100",
                            },
                            {
                              label: "Unpaid Amount",
                              value: `₹${unpaidAmt.toLocaleString()}`,
                              icon: "pi-clock",
                              color: "from-amber-500 to-orange-500",
                              text: "text-amber-700",
                              bg: "bg-amber-50",
                              border: "border-amber-100",
                            },
                            {
                              label: "Already Paid",
                              value: `₹${paidAmt.toLocaleString()}`,
                              icon: "pi-check-circle",
                              color: "from-emerald-500 to-green-500",
                              text: "text-emerald-700",
                              bg: "bg-emerald-50",
                              border: "border-emerald-100",
                            },
                          ].map((kpi, i) => (
                            <div
                              key={i}
                              className={`relative overflow-hidden rounded-2xl ${kpi.bg} border ${kpi.border} p-4 shadow-sm flex items-center gap-4`}
                            >
                              <div
                                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${kpi.color} flex items-center justify-center shadow-md flex-shrink-0`}
                              >
                                <i
                                  className={`pi ${kpi.icon} text-white text-sm`}
                                ></i>
                              </div>
                              <div>
                                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 leading-none mb-1">
                                  {kpi.label}
                                </p>
                                <p
                                  className={`text-2xl font-black leading-none ${kpi.text}`}
                                >
                                  {kpi.value}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                  <Divider align="left">
                    <span className="text-[10px] text-gray-400 font-black uppercase">
                      Prescription Order Tracking
                    </span>
                  </Divider>

                  <DataTable
                    value={[...prescriptions].sort((a, b) =>
                      (a.department_name || "").localeCompare(
                        b.department_name || "",
                      ),
                    )}
                    size="small"
                    dataKey="id"
                    rowGroupMode="subheader"
                    groupRowsBy="department_name"
                    className="rounded-2xl overflow-hidden border border-gray-100"
                    rowGroupHeaderTemplate={(data) => (
                      <div className="flex items-center gap-3 py-2 px-4 bg-gray-50/80">
                        <i className="pi pi-building text-primary"></i>
                        <span className="font-black text-gray-700 uppercase text-[11px] tracking-widest">
                          {data.department_name || "EMERGENCY"}
                        </span>
                        <Tag
                          value="PRESCRIBING UNIT"
                          severity="info"
                          className="text-[8px] font-black opacity-40 ml-auto"
                        />
                      </div>
                    )}
                  >
                    <Column
                      header="Medicine Details"
                      body={(row) => (
                        <div className="flex flex-col gap-1 py-2">
                          {/* Department source badge */}
                          <div className="mb-1">
                            <span className="inline-flex items-center gap-1 bg-blue-50 border border-blue-100 text-blue-600 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                              <i className="pi pi-building text-[7px]"></i>
                              {row.department_name || "OPD"}
                            </span>
                          </div>
                          {IS_PHARMACY && !row.payment_method ? (
                            <InputText
                              value={row.medicine_name || ""}
                              onChange={(e) =>
                                handleLocalChange(row.id, "medicine_name", e.target.value)
                              }
                              onBlur={() =>
                                handleInlineUpdate(row, "medicine_name", row.medicine_name)
                              }
                              onKeyDown={(e) =>
                                e.key === "Enter" &&
                                handleInlineUpdate(row, "medicine_name", row.medicine_name)
                              }
                              placeholder="Medicine Name"
                              className="font-bold border border-gray-200 shadow-sm h-9 rounded-lg w-full px-2"
                            />
                          ) : (
                            <span className="font-black text-gray-800">
                              {row.medicine_name}
                            </span>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest shrink-0">
                              Instructions:
                            </span>
                            {IS_PHARMACY && !row.payment_method ? (
                              <InputText
                                value={row.notes || ""}
                                onChange={(e) =>
                                  handleLocalChange(row.id, "notes", e.target.value)
                                }
                                onBlur={() =>
                                  handleInlineUpdate(row, "notes", row.notes)
                                }
                                onKeyDown={(e) =>
                                  e.key === "Enter" &&
                                  handleInlineUpdate(row, "notes", row.notes)
                                }
                                placeholder="Notes"
                                className="text-xs border border-gray-200 shadow-sm h-8 rounded-lg w-full px-2"
                              />
                            ) : (
                              <span className="text-[10px] text-gray-500 italic">
                                {row.notes || "--"}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    />
                    <Column
                      header="Dose"
                      body={(row) =>
                        IS_PHARMACY && !row.payment_method ? (
                          <InputText
                            value={row.dosage || ""}
                            onChange={(e) =>
                              handleLocalChange(row.id, "dosage", e.target.value)
                            }
                            onBlur={() =>
                              handleInlineUpdate(row, "dosage", row.dosage)
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleInlineUpdate(row, "dosage", row.dosage)
                            }
                            placeholder="500mg"
                            className="font-bold border border-gray-200 shadow-sm h-9 rounded-lg w-24 px-2 text-center"
                          />
                        ) : (
                          <span className="font-bold text-sm">
                            {row.dosage}
                          </span>
                        )
                      }
                    />
                    <Column
                      header="Frequency"
                      body={(row) =>
                        IS_PHARMACY && !row.payment_method ? (
                          <InputText
                            value={row.frequency || ""}
                            onChange={(e) =>
                              handleLocalChange(row.id, "frequency", e.target.value)
                            }
                            onBlur={() =>
                              handleInlineUpdate(row, "frequency", row.frequency)
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleInlineUpdate(row, "frequency", row.frequency)
                            }
                            placeholder="1-0-1"
                            className="font-bold border border-gray-200 shadow-sm h-9 rounded-lg w-20 px-1 text-center"
                          />
                        ) : (
                          <span className="font-bold text-sm">
                            {row.frequency}
                          </span>
                        )
                      }
                    />
                    <Column
                      header="Qty"
                      body={(row) =>
                        IS_PHARMACY && !row.payment_method ? (
                          <InputNumber
                            value={row.quantity}
                            onValueChange={(e) =>
                              handleLocalChange(row.id, "quantity", e.value || 1)
                            }
                            onBlur={() =>
                              handleInlineUpdate(row, "quantity", row.quantity)
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleInlineUpdate(row, "quantity", row.quantity)
                            }
                            min={1}
                            className="font-bold border border-gray-200 shadow-sm h-9 rounded-lg w-20 overflow-hidden"
                            inputClassName="h-9 border-none text-center font-bold px-1 w-full"
                          />
                        ) : (
                          <span className="font-black">{row.quantity}</span>
                        )
                      }
                    />
                    <Column
                      header="Price"
                      body={(row) =>
                        IS_PHARMACY && !row.payment_method ? (
                          <InputNumber
                            value={row.unit_price}
                            onValueChange={(e) =>
                              handleLocalChange(row.id, "unit_price", e.value || 0)
                            }
                            onBlur={() =>
                              handleInlineUpdate(row, "unit_price", row.unit_price)
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              handleInlineUpdate(row, "unit_price", row.unit_price)
                            }
                            mode="currency"
                            currency="INR"
                            locale="en-IN"
                            className="font-bold border border-gray-200 shadow-sm h-9 rounded-lg w-28 overflow-hidden"
                            inputClassName="h-9 border-none font-bold px-2 w-full"
                          />
                        ) : (
                          <span className="font-bold text-gray-600">
                            ₹{row.unit_price}
                          </span>
                        )
                      }
                    />
                    <Column
                      header="Total"
                      body={(row) => (
                        <span className="font-black text-primary">
                          ₹{row.total_price}
                        </span>
                      )}
                    />
                    <Column
                      header="Status"
                      body={(row) =>
                        row.payment_method ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[8px] font-black uppercase tracking-wide px-2 py-1 rounded-full shadow-sm">
                            <i className="pi pi-lock text-[7px]"></i>
                            PAID · {row.payment_method}
                          </span>
                        ) : (
                          <Tag
                            value="PENDING"
                            severity="warning"
                            className="text-[9px] font-black"
                          />
                        )
                      }
                    />
                    <Column
                      header="Action"
                      body={(row) => (
                        <div className="flex gap-1">
                          {!IS_PHARMACY && (
                            <Button
                              icon="pi pi-pencil"
                              severity="info"
                              text
                              size="small"
                              onClick={() => {
                                setNewPresc({
                                  medicine_name: row.medicine_name,
                                  dosage: row.dosage || "",
                                  frequency: row.frequency || "",
                                  duration: row.duration || "",
                                  notes: row.notes || "",
                                  unit_price: row.unit_price || 0,
                                  quantity: row.quantity || 1,
                                });
                                setEditingPrescId(row.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              disabled={!!row.payment_method}
                              tooltip="Edit Medication"
                            />
                          )}
                          <Button
                            icon="pi pi-trash"
                            severity="danger"
                            text
                            size="small"
                            onClick={() => handleDeletePrescription(row.id)}
                            disabled={!!row.payment_method}
                            tooltip="Delete Medication"
                          />
                        </div>
                      )}
                    />
                  </DataTable>

                  {/* CONSOLIDATED PAYMENT SECTION - PHARMACY ONLY */}
                  {IS_PHARMACY &&
                    (() => {
                      const pendingItems = prescriptions.filter(
                        (p) => !p.payment_method,
                      );
                      const pendingTotal = pendingItems.reduce(
                        (s, p) => s + (p.total_price || 0),
                        0,
                      );
                      const hasPending = pendingItems.length > 0;
                      return (
                        <div className="mt-5 px-1">
                          <div className="flex items-center justify-between bg-white border border-gray-100 rounded-2xl shadow-sm px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                                <i className="pi pi-credit-card text-primary text-sm"></i>
                              </div>
                              <div>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">
                                  Collect Payment
                                </p>
                                <p className="text-base font-black text-primary leading-tight">
                                  ₹{pendingTotal.toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {hasPending ? (
                                <>
                                  {[
                                    {
                                      label: "Cash",
                                      icon: "pi-money-bill",
                                      method: "Cash",
                                      cls: "bg-emerald-500 hover:bg-emerald-600",
                                    },
                                    {
                                      label: "UPI",
                                      icon: "pi-mobile",
                                      method: "UPI",
                                      cls: "bg-blue-500   hover:bg-blue-600",
                                    },
                                    {
                                      label: "Card",
                                      icon: "pi-credit-card",
                                      method: "Card",
                                      cls: "bg-violet-500 hover:bg-violet-600",
                                    },
                                  ].map(({ label, icon, method, cls }) => (
                                    <button
                                      key={method}
                                      onClick={() =>
                                        handleBulkUpdateMedicationStatus(
                                          pendingItems.map((p) => p.id),
                                          method,
                                        )
                                      }
                                      className={`inline-flex items-center gap-1.5 ${cls} text-white text-xs font-black px-4 py-2 rounded-xl shadow-sm transition-all hover:shadow-md active:scale-95 border-none cursor-pointer`}
                                    >
                                      <i
                                        className={`pi ${icon} text-[11px]`}
                                      ></i>
                                      {label}
                                    </button>
                                  ))}
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-black px-4 py-2 rounded-xl border border-emerald-200">
                                  <i className="pi pi-check-circle text-[11px]"></i>
                                  All Settled
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                </div>
              </TabPanel>
            ) : (
              <TabPanel
                header="Financial Clearance & Final Discharge"
                leftIcon="pi pi-verified mr-2"
              >
                <div className="p-6 space-y-8 animate-in fade-in duration-500">
                  {/* 0. PATIENT CLINICAL CONTEXT SUMMARY */}
                  <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl flex flex-col md:flex-row gap-8 items-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
                      <i className="pi pi-id-card text-[12rem] rotate-12"></i>
                    </div>

                    <div className="flex-1 flex flex-col md:flex-row gap-6 items-center">
                      <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-4xl font-black text-primary shadow-inner border-4 border-white">
                        {visit.patient?.full_name?.[0] || "P"}
                      </div>
                      <div className="space-y-1 text-center md:text-left">
                        <div className="flex items-center justify-center md:justify-start gap-2">
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Electronic Health Record
                          </span>
                          <Tag
                            value={`MRD: ${visit.patient?.patient_id}`}
                            className="bg-primary/10 text-primary border-none text-[9px] font-bold"
                          />
                        </div>
                        <h2 className="text-3xl font-black text-gray-800 tracking-tight">
                          {visit.patient?.full_name}
                        </h2>
                        <div className="flex flex-wrap justify-center md:justify-start gap-4 text-xs font-bold text-gray-500 uppercase tracking-tighter">
                          <span>{visit.patient?.gender}</span>
                          <span className="w-1 h-1 rounded-full bg-gray-300 self-center"></span>
                          <span>{visit.patient?.age} Years</span>
                          <span className="w-1 h-1 rounded-full bg-gray-300 self-center"></span>
                          <span className="text-primary">
                            Adm:{" "}
                            {new Date(visit.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full md:w-px h-px md:h-20 bg-gray-100"></div>

                    <div className="flex-1 grid grid-cols-2 gap-6 w-full">
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">
                          Attending Consultant
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] text-white">
                            DR
                          </div>
                          <span className="text-sm font-black text-gray-700">
                            Dr.{" "}
                            {visit.attending_doctor_name ||
                              "Assigned Consultant"}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">
                          Primary Diagnosis
                        </span>
                        <div className="flex items-center gap-2">
                          <i className="pi pi-shield text-emerald-500"></i>
                          <span className="text-sm font-black text-gray-700 truncate max-w-[150px]">
                            {diagnoses.find((d) => d.diagnosis_type === "final")
                              ?.description ||
                              diagnoses[0]?.description ||
                              "General Assessment"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. ADD MISCELLANEOUS CHARGE - PREMIUM CARD */}
                  <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-xl shadow-primary/5 group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary/20 group-hover:bg-primary transition-colors"></div>
                    <div className="p-4 px-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                          <i className="pi pi-plus-circle text-base"></i>
                        </div>
                        <div>
                          <h4 className="text-base font-black text-gray-800 tracking-tight">
                            Add Service / Miscellaneous Charge
                          </h4>
                          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                            Post extra items to patient ledger
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                        <div className="md:col-span-7 flex flex-col gap-1.5">
                          <label className="text-[9px] font-black text-primary/60 uppercase tracking-widest ml-1">
                            Service / Item Description
                          </label>
                          <InputText
                            value={billManualForm.item_name}
                            onChange={(e) =>
                              setBillManualForm({
                                ...billManualForm,
                                item_name: e.target.value,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              billManualForm.item_name &&
                              billManualForm.amount &&
                              document.getElementById("add-fee-btn")?.click()
                            }
                            placeholder="e.g. Room Rent, Nursing Charge, Special Consultant Fee"
                            className="font-semibold text-sm border-none bg-gray-50/50 h-10 rounded-xl px-4 shadow-inner focus:ring-2 focus:ring-primary/10"
                          />
                        </div>
                        <div className="md:col-span-3 flex flex-col gap-1.5">
                          <label className="text-[9px] font-black text-primary/60 uppercase tracking-widest ml-1">
                            Charge Amount (₹)
                          </label>
                          <InputNumber
                            value={billManualForm.amount}
                            onValueChange={(e) =>
                              setBillManualForm({
                                ...billManualForm,
                                amount: e.value || 0,
                              })
                            }
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              billManualForm.item_name &&
                              billManualForm.amount &&
                              document.getElementById("add-fee-btn")?.click()
                            }
                            mode="currency"
                            currency="INR"
                            locale="en-IN"
                            className="font-bold border-none bg-gray-50/50 h-10 overflow-hidden rounded-xl shadow-inner text-sm"
                            inputClassName="px-4 font-bold text-primary text-sm h-10"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Button
                            id="add-fee-btn"
                            label="Add Fee"
                            icon="pi pi-plus"
                            className="w-full font-bold !bg-primary shadow-lg shadow-primary/20 h-10 rounded-xl text-xs transition-all hover:scale-105 active:scale-95"
                            disabled={
                              !billManualForm.item_name ||
                              !billManualForm.amount
                            }
                            onClick={async () => {
                              try {
                                showLoader();
                                await post(
                                  ENDPOINTS.ADD_BILL_ITEM.replace(
                                    "{id}",
                                    visit.bill_id,
                                  ),
                                  {
                                    item_name: billManualForm.item_name,
                                    amount: billManualForm.amount,
                                    category: "service",
                                  },
                                );
                                showSuccess("Fee added to patient ledger");
                                setBillManualForm({ item_name: "", amount: 0 });
                                fetchWorkbenchData();
                              } catch (err) {
                                showError("Failed to add charge");
                              } finally {
                                hideLoader();
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. DEPARTMENTAL BILLING SUMMARY */}
                  <div className="space-y-8">
                    <div className="flex items-center justify-between px-2">
                      <h4 className="text-lg font-black text-gray-800 tracking-tight flex items-center gap-2">
                        <i className="pi pi-wallet text-primary"></i>
                        Departmental Billing Summary
                      </h4>
                      <div className="flex gap-2">
                        <Tag
                          value="PAID"
                          severity="success"
                          className="rounded-full text-[8px] px-2"
                        />
                        <Tag
                          value="PENDING"
                          severity="danger"
                          className="rounded-full text-[8px] px-2"
                        />
                      </div>
                    </div>

                    {/* ── SETTLEMENT PROGRESS BAR ── */}
                    {(() => {
                      const allDepts = Object.keys(
                        (visit.bill_items || []).reduce(
                          (acc: any, item: any) => {
                            const d =
                              item.department_name || "Hospital Service";
                            acc[d] = true;
                            return acc;
                          },
                          {},
                        ),
                      );
                      const settledDepts = allDepts.filter((dept) =>
                        (visit.bill_items || [])
                          .filter(
                            (i: any) =>
                              (i.department_name || "Hospital Service") ===
                              dept,
                          )
                          .every((i: any) => i.is_paid),
                      );
                      const pct = allDepts.length
                        ? Math.round(
                            (settledDepts.length / allDepts.length) * 100,
                          )
                        : 0;
                      return (
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                              Settlement Progress
                            </span>
                            <span className="text-sm font-black text-primary">
                              {settledDepts.length} / {allDepts.length}{" "}
                              departments settled
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div
                              className={`h-3 rounded-full transition-all duration-700 ${pct === 100 ? "bg-emerald-500" : "bg-primary"}`}
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {allDepts.map((dept) => {
                              const settled = settledDepts.includes(dept);
                              return (
                                <span
                                  key={dept}
                                  className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                                    settled
                                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                      : "bg-amber-50 border-amber-200 text-amber-700"
                                  }`}
                                >
                                  <i
                                    className={`pi ${settled ? "pi-check" : "pi-clock"} text-[7px]`}
                                  ></i>
                                  {dept}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {Object.entries(
                        (visit.bill_items || []).reduce(
                          (acc: any, item: any) => {
                            const dept =
                              item.department_name || "Hospital Service";
                            if (!acc[dept]) acc[dept] = [];
                            acc[dept].push(item);
                            return acc;
                          },
                          {},
                        ),
                      ).map(([deptName, items]: [string, any]) => {
                        const unpaidTotal = items
                          .filter((i: any) => !i.is_paid)
                          .reduce(
                            (sum: number, i: any) => sum + (i.amount || 0),
                            0,
                          );
                        const isAllPaid = items.every((i: any) => i.is_paid);

                        return (
                          <div
                            key={deptName}
                            className={`relative overflow-hidden rounded-[2rem] border-2 transition-all ${isAllPaid ? "bg-gray-50 border-gray-100 opacity-80" : "bg-white border-primary/10 shadow-xl shadow-primary/5"}`}
                          >
                            <div className="p-6">
                              <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                  <i
                                    className={`pi ${isAllPaid ? "pi-check-circle text-emerald-500" : "pi-folder text-primary"} text-lg`}
                                  ></i>
                                  <span className="font-black text-gray-700 uppercase text-[11px] tracking-widest">
                                    {deptName}
                                  </span>
                                </div>
                                {isAllPaid && (
                                  <Tag
                                    value="SETTLED"
                                    severity="success"
                                    className="font-black text-[9px]"
                                  />
                                )}
                              </div>

                              <div className="space-y-2 mb-6">
                                {items.map((item: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="flex justify-between items-center text-sm"
                                  >
                                    <div className="flex flex-col">
                                      <span
                                        className={`font-bold ${item.is_paid ? "text-gray-400 line-through" : "text-gray-600"}`}
                                      >
                                        {item.item_name}
                                      </span>
                                      {item.payment_method === "Waived" && (
                                        <span className="text-[9px] text-orange-500 font-black uppercase">
                                          Fee Waived
                                        </span>
                                      )}
                                    </div>
                                    <span
                                      className={`font-black ${item.is_paid ? "text-gray-400" : "text-gray-800"}`}
                                    >
                                      ₹{(item.amount || 0).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {!isAllPaid && (
                                <div className="pt-4 border-t border-dashed border-gray-100 flex items-center justify-between">
                                  <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                                      To Collect
                                    </span>
                                    <span className="text-xl font-black text-primary">
                                      ₹{unpaidTotal.toLocaleString()}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                      {
                                        label: "Cash",
                                        method: "Cash",
                                        cls: "!bg-emerald-600",
                                      },
                                      {
                                        label: "UPI",
                                        method: "UPI",
                                        cls: "!bg-blue-600",
                                      },
                                      {
                                        label: "Card",
                                        method: "Card",
                                        cls: "!bg-violet-600",
                                      },
                                    ].map(({ label, method, cls }) => (
                                      <Button
                                        key={method}
                                        label={label}
                                        size="small"
                                        className={`font-black text-[10px] px-3 rounded-xl border-none !text-white ${cls}`}
                                        onClick={() =>
                                          handlePayDepartment(deptName, method)
                                        }
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. FINAL ACTIONS */}
                  {(() => {
                    const allPaid =
                      Array.isArray(visit.bill_items) &&
                      visit.bill_items.length > 0 &&
                      visit.bill_items.every((i: any) => i.is_paid);
                    const pendingCount = Array.isArray(visit.bill_items)
                      ? Object.keys(
                          visit.bill_items
                            .filter((i: any) => !i.is_paid)
                            .reduce((acc: any, i: any) => {
                              acc[i.department_name || "Hospital Service"] =
                                true;
                              return acc;
                            }, {}),
                        ).length
                      : 0;
                    return (
                      <div className="flex flex-col sm:flex-row justify-between items-center bg-gray-50 p-6 rounded-3xl border border-gray-200 mt-6 shadow-sm gap-4">
                        <div className="flex items-center gap-4">
                          <i
                            className={`pi ${allPaid ? "pi-check-circle text-emerald-500" : "pi-exclamation-circle text-amber-500"} text-4xl`}
                          ></i>
                          <div>
                            <span className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">
                              {allPaid
                                ? "Financial Clearance"
                                : "Outstanding Balances"}
                            </span>
                            <span
                              className={`text-lg font-black ${allPaid ? "text-emerald-700" : "text-amber-700"}`}
                            >
                              {allPaid
                                ? "All fees collected. Ready for discharge."
                                : `${pendingCount} department(s) pending settlement.`}
                            </span>
                          </div>
                        </div>
                        <Button
                          label={
                            allPaid
                              ? "Confirm Final Discharge"
                              : "Settle All Bills First"
                          }
                          icon={allPaid ? "pi pi-verified" : "pi pi-lock"}
                          className={`font-black h-14 px-8 rounded-2xl shadow-lg transition-all whitespace-nowrap ${
                            allPaid
                              ? "!bg-emerald-600 hover:!bg-emerald-700 !border-none !text-white"
                              : "!bg-gray-200 !text-gray-500 !border-none cursor-not-allowed"
                          }`}
                          disabled={!allPaid}
                          onClick={handleDischargePatient}
                        />
                      </div>
                    );
                  })()}
                </div>
              </TabPanel>
            )}
          </TabView>
        </div>
      </div>

      {/* PAYMENT MODAL (COMMENTED OUT AS IT IS OBSOLETE)
      <Dialog
        header="Confirm Total Payment"
        visible={payDialogVisible}
        onHide={() => setPayDialogVisible(false)}
        className="w-full max-w-sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              label="Cancel"
              text
              onClick={() => setPayDialogVisible(false)}
            />
            <Button
              label="Confirm & Submit"
              icon="pi pi-check"
              onClick={() => {
                if (Array.isArray(payItem)) {
                  handleBulkUpdateMedicationStatus(
                    payItem.map((i) => i.id),
                    payMethod,
                  );
                } else {
                  handleUpdateMedicationStatus(payItem.id, payMethod);
                }
                setPayDialogVisible(false);
              }}
              severity="success"
              className="font-black"
            />
          </div>
        }
      >
        <div className="space-y-4 pt-2">
          <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 flex justify-between items-center mb-4">
            <span className="font-bold text-primary italic">
              Total Medicine Bill:
            </span>
            <span className="text-2xl font-black text-primary">
              ₹
              {(Array.isArray(payItem)
                ? payItem.reduce(
                    (sum, item) => sum + (item.total_price || item.amount || 0),
                    0,
                  )
                : payItem?.total_price || payItem?.amount || 0
              ).toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Select Payment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {["Cash", "UPI", "Card", "Waived"].map((m) => (
                <Button
                  key={m}
                  label={m}
                  outlined={payMethod !== m}
                  className={`text-xs font-bold py-3 ${payMethod === m ? "bg-primary text-white" : "text-primary"}`}
                  onClick={() => setPayMethod(m)}
                />
              ))}
            </div>
          </div>
        </div>
      </Dialog>
      */}

      {/* UNIFIED ROUTING DIALOG */}
      <Dialog
        header={
          <div className="flex items-center gap-3">
            <i className="pi pi-check-circle text-primary text-xl"></i>
            <div>
              <span className="block text-[10px] text-gray-400 font-black uppercase tracking-widest">
                Case Finalization
              </span>
              <span className="text-lg font-black text-gray-700">
                Complete & Route Patient
              </span>
            </div>
          </div>
        }
        visible={routingVisible}
        style={{ width: "450px" }}
        onHide={() => setRoutingVisible(false)}
        className="rounded-3xl shadow-2xl"
      >
        <div className="space-y-6 pt-4">
          <div className="field space-y-2">
            <label className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <i className="pi pi-file-edit"></i> Clinical Summary / Transfer
              Notes
            </label>
            <InputTextarea
              value={deptReport}
              onChange={(e) => setDeptReport(e.target.value)}
              placeholder="Summary of consultation and findings..."
              className="w-full text-sm font-bold border-primary/20 rounded-2xl bg-gray-50 p-4"
              rows={3}
            />
          </div>

          <div className="p-5 border-2 border-dashed border-primary/20 rounded-2xl bg-primary/5 space-y-4">
            <label className="font-black text-primary block text-[10px] uppercase tracking-[0.2em]">
              Internal Department Transfer
            </label>
            <Dropdown
              filter
              options={departments.filter(
                (d) => d.value !== dept_id && d.label !== "Discharge",
              )}
              value={transferDeptId}
              onChange={(e) => setTransferDeptId(e.value)}
              placeholder="Select Target Department..."
              className="w-full font-bold rounded-xl border-none shadow-sm"
            />
            <Button
              label="Initiate Transfer"
              icon="pi pi-send"
              className="w-full font-black h-12 !bg-primary shadow-lg shadow-primary/20 rounded-xl"
              onClick={() => handleCompleteService()}
              disabled={!transferDeptId}
            />
          </div>

          <Divider align="center">
            <span className="text-[10px] text-gray-400 font-black uppercase">
              OR
            </span>
          </Divider>

          <div className="flex flex-col gap-3">
            <Button
              label="Confirm Ready for Discharge"
              severity="success"
              icon="pi pi-check-circle"
              className="w-full font-black h-16 rounded-2xl shadow-xl shadow-green-500/20 text-lg"
              onClick={async () => {
                // Find Discharge Dept ID
                const dischargeDept = departments.find(
                  (d) => d.label === "Discharge",
                );
                setTransferDeptId(dischargeDept?.value || null);
                handleCompleteService(dischargeDept?.value || undefined);
              }}
            />
            <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-widest mt-2 italic">
              Note: All patients must be routed to Discharge for final
              clearance.
            </p>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
