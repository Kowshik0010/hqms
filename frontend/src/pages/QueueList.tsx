import { useEffect, useState } from "react";
import { DataTable } from "primereact/datatable";
import { useNavigate, useParams } from "react-router-dom";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Tag } from "primereact/tag";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { InputTextarea } from "primereact/inputtextarea";
import { TabView, TabPanel } from "primereact/tabview";
import { formatDateDDMMYYYY, formatTime12H } from "../utils/dateFormatter";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { showSuccess, showError, showWarn } from "../utils/toast";
import { useLoader } from "../hooks/useLoader";
import { Message } from "primereact/message";
import { Divider } from "primereact/divider";

export default function QueueList() {
  const navigate = useNavigate();
  const { deptId } = useParams();
  const { get, post } = useApi();
  const { showLoader, hideLoader } = useLoader();

  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string | null>(
    localStorage.getItem("last_selected_dept"),
  );
  const [queue, setQueue] = useState<any[]>([]);
  const [tokenSearch, setTokenSearch] = useState("");

  // Transfer Dialog State
  const [transferVisible, setTransferVisible] = useState(false);
  const [activeQueueId, setActiveQueueId] = useState<string | null>(null);
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [transferDeptId, setTransferDeptId] = useState<string | null>(null);
  const [deptReport, setDeptReport] = useState("");

  // Payment Dialog State
  const [paymentVisible, setPaymentVisible] = useState(false);
  const [feeItems, setFeeItems] = useState<{ name: string; amount: number }[]>([
    { name: "Consultation Fee", amount: 500 },
  ]);
  const [payMethod, setPayMethod] = useState<string | null>(null);

  // Vitals Dialog State
  const [vitalsVisible, setVitalsVisible] = useState(false);
  const [vitalsData, setVitalsData] = useState({
    temperature: "",
    blood_pressure: "",
    pulse: "",
    spo2: "",
    sugar_level: "",
  });
  const [patientDetails, setPatientDetails] = useState<any>(null);
  const [patientDetailsVisible, setPatientDetailsVisible] = useState(false);

  const userRaw = localStorage.getItem("user_profile");
  const user = userRaw ? JSON.parse(userRaw) : null;
  const isAdmin = user?.role?.toLowerCase() === "admin";
  const userDeptId = user?.department_id;
  const deptLabel = departments.find((d) => d.value === selectedDept)?.label;
  const isDischarge = deptLabel === "Discharge";

  // Use real staff ID from session
  const STAFF_UUID = user?.id || "00000000-0000-0000-0000-000000000000";

  // 1. Static: Load Departments list once
  useEffect(() => {
    (async () => {
      try {
        const dRes = await get(`${ENDPOINTS.COMMON_LOV}/departments`);
        const depts = dRes.data.map((d: any) => ({
          label: d.name,
          value: d.id,
        }));
        setDepartments(depts);
      } catch (err) {
        console.error("Failed to load departments", err);
      }
    })();
  }, []);

  const fetchQueue = async () => {
    if (!selectedDept || selectedDept === "undefined") return;
    try {
      const res = await get(`${ENDPOINTS.GET_DEPT_QUEUE}/${selectedDept}`);
      setQueue(res.data);
    } catch (err: any) {
      console.error("Failed to load queue", err);
      if (err.response?.status !== 422) {
        showError(err.response?.data?.message || "Failed to load queue");
      }
    }
  };

  // 2. Sync URL -> State (Highest Priority)
  useEffect(() => {
    if (deptId && deptId !== "undefined") {
      if (deptId !== selectedDept) {
        setSelectedDept(deptId);
      }
    } else if (departments.length > 0) {
      // Fallback only if URL has no specific department
      if (!isAdmin && userDeptId) {
        if (userDeptId !== selectedDept) setSelectedDept(userDeptId);
      } else {
        const opdTarget = departments.find(
          (d) =>
            d.label.toUpperCase().includes("OPD") ||
            d.label.toUpperCase().includes("OUTPATIENT"),
        );
        const fallback = opdTarget ? opdTarget.value : departments[0].value;
        if (fallback !== selectedDept) setSelectedDept(fallback);
      }
    }
  }, [deptId, departments, isAdmin, userDeptId]);

  // 3. Sync State -> URL & Background Updates
  useEffect(() => {
    if (selectedDept && selectedDept !== "undefined") {
      localStorage.setItem("last_selected_dept", selectedDept);

      // Sync URL with selection
      if (selectedDept !== deptId) {
        navigate(`/queue/${selectedDept}`, { replace: true });
      }

      fetchQueue();
      const interval = setInterval(fetchQueue, 10000);
      return () => clearInterval(interval);
    }
  }, [selectedDept, deptId]);

  const callNext = async () => {
    if (!selectedDept) return;
    try {
      showLoader();
      const res = await post(
        `${ENDPOINTS.CALL_NEXT.replace("{id}", selectedDept)}?called_by=${STAFF_UUID}`,
        {},
      );
      const patientToken = res.main_token || res.token_number || "Next Patient";
      showSuccess(`Called ${patientToken} successfully!`);
      fetchQueue();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err?.message ||
        "Check if another patient is already active.";
      showWarn(msg);
    } finally {
      hideLoader();
    }
  };

  const openPaymentDialog = (
    queue_id: string,
    dept_name: string,
    token: string,
  ) => {
    setActiveQueueId(queue_id);
    setActiveToken(token);
    setFeeItems([{ name: `${dept_name} Fee`, amount: 500 }]);
    setPayMethod(null); // Force selection
    setPaymentVisible(true);
  };

  const handlePayment = async () => {
    if (!activeQueueId || !payMethod) return;
    try {
      showLoader();
      await post(`/queue/${activeQueueId}/pay`, {
        items: feeItems,
        method: payMethod,
      });
      showSuccess("Payment Recorded Successfully!");
      setPaymentVisible(false);
      fetchQueue();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err?.message ||
        "Payment recording failed";
      showError(msg);
    } finally {
      hideLoader();
    }
  };

  const handleSkipFee = async (queue_id: string, dept_name: string) => {
    try {
      showLoader();
      await post(`/queue/${queue_id}/pay`, {
        items: [{ name: `${dept_name} Fee (Skipped)`, amount: 0 }],
        method: "Waived",
      });
      showSuccess("Fee Waived/Skipped Successfully!");
      fetchQueue();
    } catch (err: any) {
      showError("Failed to skip fee");
    } finally {
      hideLoader();
    }
  };

  const openVitalsDialog = async (visit_id: string, token: string) => {
    setActiveVisitId(visit_id);
    setActiveToken(token);
    setVitalsData({
      temperature: "",
      blood_pressure: "",
      pulse: "",
      spo2: "",
      sugar_level: "",
    });

    try {
      showLoader();
      const res = await get(`${ENDPOINTS.ADD_VITALS}/visit/${visit_id}`);
      if (res.data && res.data.length > 0) {
        // Use most recent record
        const latest = res.data[0];
        setVitalsData({
          temperature: latest.temperature || "",
          blood_pressure: latest.blood_pressure || "",
          pulse: latest.pulse || "",
          spo2: latest.spo2 || "",
          sugar_level: latest.sugar_level || "",
        });
      }
    } catch (err) {
      console.error("Vitals fetch failed:", err);
    } finally {
      hideLoader();
      setVitalsVisible(true);
    }
  };

  const handleVitalsSubmit = async () => {
    try {
      showLoader();
      await post(ENDPOINTS.ADD_VITALS, {
        ...vitalsData,
        visit_id: activeVisitId,
      });
      showSuccess("Vitals recorded!");
      setVitalsVisible(false);
    } catch (err: any) {
      showError(err);
    } finally {
      hideLoader();
    }
  };

  const startService = async (queue_id: string) => {
    try {
      showLoader();
      await post(
        `${ENDPOINTS.START_SERVICE.replace("{id}", queue_id)}?handled_by=${STAFF_UUID}`,
        {},
      );
      showSuccess("Service started!");
      fetchQueue();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err?.message ||
        "Failed to start service. Check payment status.";
      showWarn(msg);
    } finally {
      hideLoader();
    }
  };

  const putOnHold = async (queue_id: string) => {
    try {
      showLoader();
      const res = await post(
        `${ENDPOINTS.HOLD_PATIENT.replace("{id}", queue_id)}?performed_by=${STAFF_UUID}`,
        {},
      );
      const tkn = res.data?.token_number || res.token_number || "Patient";
      showSuccess(`${tkn} has been put on hold.`);
      fetchQueue();
    } catch (err: any) {
      const msg =
        err.response?.data?.message || err?.message || "Failed to put on hold";
      showError(msg);
    } finally {
      hideLoader();
    }
  };

  const openTransferDialog = (
    queue_id: string,
    visit_id: string,
    token: string,
  ) => {
    setActiveQueueId(queue_id);
    setActiveVisitId(visit_id);
    setActiveToken(token);
    setTransferDeptId(null);
    setDeptReport(""); // Reset report
    setTransferVisible(true);
  };

  const handleDischarge = async () => {
    if (!activeQueueId || !activeVisitId) return;
    try {
      showLoader();
      // 2. Find Discharge Dept ID
      const dischargeDept = departments.find((d) => d.label === "Discharge");
      const dischargeDeptId = dischargeDept ? dischargeDept.value : null;

      // 1. Complete current service with notes and target dept
      await post(
        `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", activeQueueId)}`,
        {
          completed_by: STAFF_UUID,
          notes: deptReport,
          moved_to_dept_id: dischargeDeptId,
        },
      );

      if (dischargeDeptId) {
        // 3. Move to Discharge Queue
        await post(ENDPOINTS.JOIN_QUEUE, {
          visit_id: activeVisitId,
          department_id: dischargeDeptId,
          priority_score: 0,
        });
        showSuccess("Patient routed to Discharge department.");
      } else {
        showSuccess("Service completed.");
      }
      setTransferVisible(false);
      fetchQueue();
    } catch (err: any) {
      showError(err.response?.data?.message || "Discharge failed");
    } finally {
      hideLoader();
    }
  };

  const handleTransfer = async () => {
    if (!activeQueueId || !activeVisitId || !transferDeptId) return;
    try {
      showLoader();
      // 1. Complete Current Service with notes and target dept
      await post(
        `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", activeQueueId)}`,
        {
          completed_by: STAFF_UUID,
          notes: deptReport,
          moved_to_dept_id: transferDeptId,
        },
      );

      // 2. Join New Department Queue
      await post(ENDPOINTS.JOIN_QUEUE, {
        visit_id: activeVisitId,
        department_id: transferDeptId,
        priority_score: 0, // Optional: Retain previous or reset priority
      });

      showSuccess("Patient physically transferred to new Department!");
      setTransferVisible(false);
      fetchQueue();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err?.message ||
        "Failed to transfer patient";
      showError(msg);
    } finally {
      hideLoader();
    }
  };

  const showPatientDetails = async (patientId: string) => {
    if (!patientId) return;
    try {
      showLoader();
      const res = await get(`${ENDPOINTS.GET_ALL_PATIENTS}/${patientId}`);
      setPatientDetails(res.data);
      setPatientDetailsVisible(true);
    } catch (err: any) {
      showError("Failed to fetch patient details");
    } finally {
      hideLoader();
    }
  };

  const getTriageConfig = (level: number, enteredAt: string) => {
    const entryTime = new Date(enteredAt);
    const now = new Date();
    const waitMins = Math.floor((now.getTime() - entryTime.getTime()) / 60000);

    let effectiveLevel = level;
    let isEscalated = false;

    // Sequential escalation
    if (level === 5 && waitMins > 120) {
      effectiveLevel = 4;
      isEscalated = true;
    }
    if (effectiveLevel === 4 && waitMins > 60) {
      effectiveLevel = 3;
      isEscalated = true;
    }
    if (effectiveLevel === 3 && waitMins > 30) {
      effectiveLevel = 2;
      isEscalated = true;
    }
    if (effectiveLevel === 2 && waitMins > 15) {
      effectiveLevel = 1;
      isEscalated = true;
    }

    const configs: Record<number, any> = {
      1: {
        color: "danger",
        bg: "!bg-red-100/90",
        border: "border-red-600",
        label: "L1 - CRITICAL",
        text: "!text-red-700",
        dot: "bg-red-500",
      },
      2: {
        color: "warning",
        bg: "!bg-orange-100/90",
        border: "border-orange-500",
        label: "L2 - EMERGENCY",
        text: "!text-orange-700",
        dot: "bg-orange-500",
      },
      3: {
        color: "info",
        bg: "!bg-blue-100/90",
        border: "border-blue-500",
        label: "L3 - URGENT",
        text: "!text-blue-700",
        dot: "bg-blue-500",
      },
      4: {
        color: "success",
        bg: "!bg-green-100/90",
        border: "border-green-500",
        label: "L4 - STABLE",
        text: "!text-green-700",
        dot: "bg-green-500",
      },
      5: {
        color: "secondary",
        bg: "!bg-gray-100/90",
        border: "border-gray-400",
        label: "L5 - ROUTINE",
        text: "!text-gray-700",
        dot: "bg-gray-400",
      },
    };

    let isDelayed = false;
    if (level === 1) isDelayed = true;
    if (level === 2 && waitMins > 15) isDelayed = true;
    if (level === 3 && waitMins > 30) isDelayed = true;
    if (level === 4 && waitMins > 60) isDelayed = true;
    if (level === 5 && waitMins > 120) isDelayed = true;

    return {
      ...configs[effectiveLevel],
      isEscalated,
      isDelayed,
      waitMins,
      effectiveLevel,
    };
  };

  const patientNameBody = (row: any) => {
    return (
      <Button
        label={row.patient_name || "Unknown Patient"}
        text
        onClick={() => showPatientDetails(row.patient_id)}
        className="p-0 text-left font-bold text-primary hover:underline"
      />
    );
  };

  const tokenBody = (row: any) => {
    const config = getTriageConfig(row.triage_level, row.entered_at);

    return (
      <div className="flex flex-col gap-1">
        <Tag
          value={row.main_token || "--"}
          style={{ backgroundColor: "var(--color-primary)" }}
          className="text-sm font-black shadow-sm"
        />
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-gray-400">
            DEPT: {row.token_number}
          </span>
          <div className="flex items-center gap-1">
            <span className={`text-[9px] font-black uppercase ${config.text}`}>
              {config.label}
            </span>
            {config.isEscalated && (
              <i
                className="pi pi-arrow-up text-[8px] text-red-500 animate-bounce"
                title="Escalated due to wait time"
              ></i>
            )}
          </div>
        </div>
      </div>
    );
  };

  const waitingTimeBody = (row: any) => {
    const entryTime = new Date(row.entered_at);
    const now = new Date();
    const diffMs = now.getTime() - entryTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) return `${diffMins}m`;
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return `${h}h ${m}m`;
  };

  const renderWaitingTimeColumn = (row: any) => {
    const entryTime = new Date(row.entered_at);
    const now = new Date();
    const diffMs = now.getTime() - entryTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const label = waitingTimeBody(row);

    let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
    let iconClass = "pi pi-clock text-emerald-500";

    if (diffMins >= 30) {
      badgeClass = "bg-rose-50 text-rose-700 border-rose-200 animate-pulse";
      iconClass = "pi pi-exclamation-triangle text-rose-500";
    } else if (diffMins >= 15) {
      badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
      iconClass = "pi pi-clock text-amber-500";
    }

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black tracking-tight ${badgeClass}`}>
        <i className={`${iconClass} text-[10px]`}></i>
        {label}
      </span>
    );
  };

  const statusBody = (row: any) => {
    let severity: any = "info";
    let label = row.status.toUpperCase().replace("_", " ");

    switch (row.status) {
      case "waiting":
        severity = "secondary";
        break;
      case "called":
        severity = "danger";
        break;
      case "in_progress":
        severity = "success";
        break;
      case "hold":
        severity = "warning";
        label = "ON HOLD";
        break;
      case "completed":
        severity = "info";
        break;
      default:
        severity = "warning";
    }

    const mainTag = (
      <Tag
        value={label}
        severity={severity}
        icon={row.status === "hold" ? "pi pi-exclamation-triangle" : undefined}
      />
    );

    if (isDischarge && row.bill_status === "pending") {
      return (
        <div className="flex flex-col gap-1 items-start">
          {mainTag}
          <Tag
            value={`BILL PENDING: ₹${row.bill_amount}`}
            severity="danger"
            className="text-[9px] animate-pulse shadow-sm"
          />
        </div>
      );
    }

    if (isDischarge && row.bill_status === "paid") {
      return (
        <div className="flex flex-col gap-1 items-start">
          {mainTag}
          <Tag
            value="BILL SETTLED"
            severity="success"
            className="text-[9px] font-black"
          />
        </div>
      );
    }

    if (row.payment_status === "pending") {
      return (
        <div className="flex flex-col gap-1 items-start">
          {mainTag}
          <Tag
            value="PAYMENT PENDING"
            severity="warning"
            className="text-[9px] animate-pulse border border-orange-200 bg-orange-50 text-orange-600"
          />
        </div>
      );
    }

    if (row.payment_status === "paid") {
      return (
        <div className="flex flex-col gap-1 items-start">
          {mainTag}
          <Tag
            value="FEE PAID"
            severity="success"
            className="text-[9px] font-black"
          />
        </div>
      );
    }

    return mainTag;
  };

  const actionBody = (row: any) => {
    if (isDischarge) {
      return (
        <div className="flex gap-2">
          {row.bill_status !== "pending" && (
            <Button
              label="Final Discharge"
              icon="pi pi-check-circle"
              severity="success"
              className="p-button-sm font-black shadow-xl"
              onClick={async () => {
                try {
                  showLoader();
                  // Mark queue as complete
                  await post(
                    `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", row.id)}`,
                    {
                      completed_by: STAFF_UUID,
                      notes: "Final discharge successful.",
                    },
                  );
                  showSuccess("Patient Discharged Successfully!");
                  fetchQueue();
                } catch (err) {
                  showError("Discharge failed");
                } finally {
                  hideLoader();
                }
              }}
            />
          )}
          <Button
            icon="pi pi-external-link"
            label="Open Billing"
            className="p-button-sm p-button-outlined font-bold"
            onClick={() =>
              navigate(`/queue/${selectedDept}/workbench/${row.visit_id}`)
            }
          />
        </div>
      );
    }

    const isNotMine =
      !isAdmin &&
      (row.status === "called" ||
        row.status === "in_progress" ||
        row.status === "hold") &&
      row.called_by &&
      row.called_by !== STAFF_UUID &&
      row.handled_by !== STAFF_UUID;

    return (
      <div className="flex gap-2">
        {/* VITALS SHORTCUT */}
        <Button
          icon="pi pi-heart"
          severity="danger"
          rounded
          outlined
          tooltip="Record/View Vitals"
          onClick={() => openVitalsDialog(row.visit_id, row.token_number)}
          size="small"
        />

        {/* TREAT PATIENT - Only shown when IN_PROGRESS */}
        {row.status === "in_progress" && (
          <Button
            icon="pi pi-user-edit"
            label={
              deptLabel?.toLowerCase().includes("pharmacy")
                ? "Dispense Meds"
                : deptLabel?.toLowerCase().includes("discharge")
                  ? "Settle Bill"
                  : "Open Workbench"
            }
            severity="info"
            rounded
            size="small"
            tooltip={
              isNotMine
                ? `Being handled by ${row.handled_by_name || row.called_by_name}`
                : undefined
            }
            onClick={() =>
              navigate(`/queue/${selectedDept}/workbench/${row.visit_id}`)
            }
            disabled={isNotMine}
          />
        )}

        {row.status === "waiting" && (
          <div className="flex gap-1">
            {row.payment_status === "pending" && (
              <>
                <Button
                  label="Pay Fee"
                  size="small"
                  icon="pi pi-credit-card"
                  severity="warning"
                  onClick={() =>
                    openPaymentDialog(
                      row.id,
                      deptLabel || "Dept",
                      row.token_number,
                    )
                  }
                />
                <Button
                  label="Skip"
                  size="small"
                  icon="pi pi-forward"
                  severity="warning"
                  outlined
                  tooltip="Skip/Waive Department Fee"
                  onClick={() => handleSkipFee(row.id, deptLabel || "Dept")}
                />
              </>
            )}
            <span className="text-gray-400 text-xs self-center px-2 italic">
              Waiting...
            </span>
          </div>
        )}

        {row.status === "called" && (
          <div className="flex gap-1">
            {row.payment_status === "pending" ? (
              <>
                <Button
                  label="Pay Fee"
                  size="small"
                  icon="pi pi-credit-card"
                  severity="warning"
                  onClick={() =>
                    openPaymentDialog(
                      row.id,
                      deptLabel || "Dept",
                      row.token_number,
                    )
                  }
                  disabled={isNotMine}
                />
                <Button
                  label="Skip"
                  size="small"
                  icon="pi pi-forward"
                  severity="warning"
                  outlined
                  tooltip="Skip/Waive Department Fee"
                  onClick={() => handleSkipFee(row.id, deptLabel || "Dept")}
                  disabled={isNotMine}
                />
              </>
            ) : (
              <Button
                label="Start"
                size="small"
                icon="pi pi-play"
                severity="success"
                onClick={() => startService(row.id)}
                disabled={isNotMine}
              />
            )}
            <Button
              icon="pi pi-pause"
              label="Hold"
              severity="warning"
              text
              outlined
              size="small"
              onClick={() => putOnHold(row.id)}
              disabled={isNotMine}
            />
          </div>
        )}

        {row.status === "in_progress" && (
          <div className="flex gap-1">
            <Button
              icon="pi pi-pause"
              label="Hold"
              severity="warning"
              text
              outlined
              size="small"
              onClick={() => putOnHold(row.id)}
              disabled={isNotMine}
            />
            <Button
              label="Complete"
              size="small"
              icon="pi pi-check"
              severity="success"
              onClick={() =>
                openTransferDialog(row.id, row.visit_id, row.token_number)
              }
              disabled={isNotMine || row.payment_status === "pending"}
            />
          </div>
        )}

        {row.status === "hold" && (
          <div className="flex gap-1">
            {row.payment_status === "pending" ? (
              <>
                <Button
                  label="Pay Fee"
                  size="small"
                  icon="pi pi-credit-card"
                  severity="warning"
                  onClick={() =>
                    openPaymentDialog(
                      row.id,
                      deptLabel || "Dept",
                      row.token_number,
                    )
                  }
                  disabled={isNotMine}
                />
                <Button
                  label="Skip"
                  size="small"
                  icon="pi pi-forward"
                  severity="warning"
                  outlined
                  tooltip="Skip/Waive Department Fee"
                  onClick={() => handleSkipFee(row.id, deptLabel || "Dept")}
                  disabled={isNotMine}
                />
              </>
            ) : (
              <Button
                label="Resume"
                size="small"
                icon="pi pi-play"
                severity="success"
                onClick={() => startService(row.id)}
                disabled={isNotMine}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const entryTimeBody = (row: any) => {
    return (
      <div className="flex flex-col">
        <span className="text-xs font-bold text-gray-700">
          {formatTime12H(row.entered_at)}
        </span>
        <span className="text-[10px] text-gray-400 font-medium">
          {formatDateDDMMYYYY(row.entered_at)}
        </span>
      </div>
    );
  };

  const activeQueueList = queue
    .filter((q) => {
      const matchesSearch = (q.main_token || "")
        .toLowerCase()
        .includes(tokenSearch.toLowerCase());
      return q.status !== "completed" && matchesSearch;
    })
    .sort((a, b) => {
      // 1. Priority Score (Emergency/Critical first)
      const pA = parseFloat(a.priority_score || 0);
      const pB = parseFloat(b.priority_score || 0);
      if (pA !== pB) return pB - pA;

      // 2. Newly Added First (Descending Entry Time)
      return (
        new Date(b.entered_at).getTime() - new Date(a.entered_at).getTime()
      );
    });

  const completedQueueList = queue.filter((q) => q.status === "completed");
  const hasActivePatient = queue.some(
    (q) =>
      ["called", "in_progress"].includes(q.status) &&
      (q.called_by === STAFF_UUID || q.handled_by === STAFF_UUID),
  );
  const nowServing = queue
    .filter((q) => ["called", "in_progress"].includes(q.status))
    .sort((a, b) => {
      const pA = parseFloat(a.priority_score || 0);
      const pB = parseFloat(b.priority_score || 0);
      if (pA !== pB) return pB - pA;
      return (
        new Date(b.entered_at).getTime() - new Date(a.entered_at).getTime()
      );
    });

  return (
    <div className="p-4 max-w-6xl mx-auto space-y-6">
      <Message
        content="Department Queue Management"
        className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl"
      />

      {/* TRIAGE LEGEND */}
      <div className="bg-gradient-to-r from-gray-50 to-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 p-2 rounded-lg">
            <i className="pi pi-list text-gray-500"></i>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] leading-tight">
              System Guidance
            </span>
            <span className="text-sm font-black text-gray-800">
              Triage Priority Levels
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {[
            {
              l: "L1",
              n: "Immediate",
              c: "bg-red-500",
              bg: "bg-red-50",
              t: "Critical",
              icon: "pi-exclamation-circle",
            },
            {
              l: "L2",
              n: "15m",
              c: "bg-orange-500",
              bg: "bg-orange-50",
              t: "Emergency",
              icon: "pi-bolt",
            },
            {
              l: "L3",
              n: "30m",
              c: "bg-blue-500",
              bg: "bg-blue-50",
              t: "Urgent",
              icon: "pi-clock",
            },
            {
              l: "L4",
              n: "60m",
              c: "bg-green-500",
              bg: "bg-green-50",
              t: "Stable",
              icon: "pi-check",
            },
            {
              l: "L5",
              n: "120m",
              c: "bg-gray-400",
              bg: "bg-gray-50",
              t: "Routine",
              icon: "pi-info-circle",
            },
          ].map((item) => (
            <div
              key={item.l}
              className={`group relative flex items-center ${item.bg} border border-gray-100 px-3 py-2 rounded-xl hover:shadow-md transition-all duration-300`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${item.c} animate-pulse mr-3`}
              ></div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-gray-800 leading-none">
                  {item.l} • {item.t}
                </span>
                <span className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter mt-0.5">
                  {item.n}
                </span>
              </div>

              {/* Tooltip helper */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[8px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20 font-bold uppercase tracking-widest">
                Max Wait: {item.n}
              </div>
            </div>
          ))}
        </div>

        {/* <div className="hidden lg:flex items-center gap-2 bg-red-50/50 px-3 py-2 rounded-xl border border-red-100/50">
          <i className="pi pi-shield text-red-500 text-xs shadow-sm"></i>
          <span className="text-[9px] text-red-600 font-black uppercase tracking-tighter">
            Threshold Breach Alerts Enabled
          </span>
        </div> */}
      </div>

      {/* HEADER: Dept Selection & Search */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white/70 backdrop-blur-md p-5 rounded-xl shadow-sm border border-white/40">
        <div className="flex-1 space-y-1">
          <label className="required font-bold text-primary">
            Active Management Department
          </label>
          <div className="flex items-center gap-3">
            <Dropdown
              value={selectedDept}
              options={departments}
              onChange={(e) => setSelectedDept(e.value)}
              placeholder="Select Department"
              className="w-56"
              disabled={!isAdmin && !!userDeptId}
              tooltip={
                !isAdmin && !!userDeptId ? "Department locked by role" : ""
              }
            />
            {!isAdmin && userDeptId && (
              <Tag
                value="Locked"
                severity="secondary"
                className="text-[10px]"
              />
            )}
          </div>
        </div>

        <div className="flex gap-4 items-center">
          <span className="p-input-icon-left w-full md:w-64 relative">
            <i className="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
            <InputText
              value={tokenSearch}
              onChange={(e) => setTokenSearch(e.target.value)}
              placeholder="Search by Token #..."
              className="w-full pl-10 h-10 rounded-lg border-gray-200"
            />
          </span>
          <div className="h-8 w-[1px] bg-gray-200 hidden md:block"></div>
          <div className="flex gap-3">
            <Button
              label="Refresh"
              icon="pi pi-refresh"
              text
              severity="secondary"
              onClick={fetchQueue}
            />
            <Button
              label="Next Patient"
              icon="pi pi-megaphone"
              severity="danger"
              className="font-bold shadow-lg"
              onClick={callNext}
              disabled={!selectedDept || hasActivePatient}
              tooltip={
                hasActivePatient
                  ? "Complete or Hold existing active patient first"
                  : ""
              }
              tooltipOptions={{ showOnDisabled: true }}
            />
          </div>
        </div>
      </div>
      {/* NOW SERVING SPOTLIGHT - VIBRANT PRIMARY GLASS FINISH */}
      {nowServing.length > 0 && (
        <div className="relative overflow-hidden rounded-2xl mb-6 shadow-2xl shadow-primary/20">
          {/* More Vivid Clinical Glass Backdrop */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#e3eff6] via-[#d1e5f0] to-[#b8d9e9]/90 backdrop-blur-3xl"></div>
          <div className="absolute inset-0 border border-white/60 rounded-2xl"></div>
          <div className="absolute inset-0 bg-gradient-to-tr from-white/20 via-transparent to-white/10 pointer-events-none"></div>

          <div className="relative p-0.5">
            <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              {nowServing.map((p, idx) => (
                <div
                  key={idx}
                  className="flex-1 p-3.5 flex flex-col xl:flex-row items-center justify-between gap-4"
                >
                  {/* TOKEN & INFO AREA - HIGH CONTRAST ON PRIMARY */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="bg-white/60 backdrop-blur-xl p-2.5 rounded-xl border border-white/80 flex flex-col items-center min-w-[80px] shadow-sm">
                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] block mb-0.5">
                          Pass No
                        </span>
                        <div className="text-2xl font-black text-primary">
                          {p.main_token}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <Tag
                            value={p.status.toUpperCase().replace("_", " ")}
                            severity={
                              p.status === "called"
                                ? "danger"
                                : p.status === "in_progress"
                                  ? "success"
                                  : "warning"
                            }
                            className="text-[8px] font-black px-2"
                          />
                          {p.payment_status === "pending" && (
                            <Tag
                              value="PAYMENT PENDING"
                              severity="warning"
                              className="text-[8px] animate-pulse border border-orange-200 bg-orange-50 text-orange-600"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-gray-900 uppercase tracking-[0.1em]">
                            Current Patient
                          </span>
                          <Tag
                            value={`TRIAGE L${p.triage_level}`}
                            className="bg-primary text-white border-none text-[8px] font-black"
                          />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
                        {p.patient_name || "Anonymous Patient"}
                      </h3>
                      <div className="flex gap-3 items-center text-[10px] font-bold text-gray-900 uppercase">
                        <span>Dept: {p.token_number}</span>
                        <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                        <span className="text-slate-700 font-black italic">
                          Staff:{" "}
                          {p.handled_by_name ||
                            p.called_by_name ||
                            "Clinic Staff"}
                        </span>
                        {/* {(p.called_by === STAFF_UUID ||
                          p.handled_by === STAFF_UUID) && (
                          <>
                            <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                            <Tag
                              value="Your Patient"
                              className="bg-yellow-400 text-black border-none text-[8px] animate-pulse"
                            />
                          </>
                        )} */}
                      </div>
                    </div>
                  </div>

                  {/* ACTIONS - FLOATING GLASS PANEL */}
                  <div className="flex-1 flex items-center gap-2 bg-white/60 backdrop-blur-xl p-2 rounded-2xl border border-white shadow-sm ml-3">
                    <div className="flex items-center bg-gray-100/50 px-3 py-1.5 rounded-xl border border-gray-200/50">
                      <Tag
                        value={p.payment_status?.toUpperCase()}
                        severity={
                          p.payment_status === "paid" ? "success" : "warning"
                        }
                        className="text-[9px]"
                      />
                    </div>
                    <div className="h-10 w-[1px] bg-white/10 mx-1 hidden sm:block"></div>{" "}
                    <div className="flex gap-2 items-center">
                      {isDischarge ? (
                        <>
                          <Tag
                            value={p.bill_status?.toUpperCase() || "PENDING"}
                            severity={
                              p.bill_status === "paid" ? "success" : "danger"
                            }
                            className="font-black px-3"
                          />
                          <Button
                            label={
                              p.bill_status === "paid"
                                ? "Final Discharge"
                                : `Settle ₹${p.bill_amount}`
                            }
                            icon={
                              p.bill_status === "paid"
                                ? "pi pi-check-circle"
                                : "pi pi-credit-card"
                            }
                            className={`p-button-sm font-bold rounded-xl px-4 h-9 border-none !text-white shadow-lg transition-all ${p.bill_status === "paid" ? "!bg-[#22c55e] hover:!bg-[#16a34a]" : "!bg-[#ef4444] hover:!bg-[#dc2626]"}`}
                            onClick={async () => {
                              if (p.bill_status === "paid") {
                                try {
                                  showLoader();
                                  await post(
                                    `${ENDPOINTS.COMPLETE_SERVICE.replace("{id}", p.id)}`,
                                    {
                                      completed_by: STAFF_UUID,
                                      notes: "Final discharge from spotlight.",
                                      is_ready_for_discharge: true,
                                    },
                                  );
                                  showSuccess("Discharged!");
                                  fetchQueue();
                                } catch (err) {
                                  showError("Failed");
                                } finally {
                                  hideLoader();
                                }
                              } else {
                                navigate(
                                  `/queue/${selectedDept}/workbench/${p.visit_id}`,
                                );
                              }
                            }}
                          />
                        </>
                      ) : (
                        <>
                          {p.payment_status === "pending" && (
                            <>
                              <Button
                                label="Pay Fee"
                                icon="pi pi-credit-card"
                                className="p-button-sm font-bold rounded-xl px-4 h-9 border-none !text-white shadow-lg !bg-[#f59e0b] hover:!bg-[#d97706] transition-all"
                                onClick={() => {
                                  const deptName =
                                    departments.find(
                                      (d) => d.value === selectedDept,
                                    )?.label || "Clinic";
                                  openPaymentDialog(
                                    p.id,
                                    deptName,
                                    p.token_number,
                                  );
                                }}
                              />
                              <Button
                                label="Skip"
                                icon="pi pi-forward"
                                className="p-button-sm font-bold rounded-xl px-4 h-9 border-none !text-white shadow-lg !bg-[#f59e0b] hover:!bg-[#d97706] transition-all"
                                outlined
                                onClick={() => {
                                  const deptName =
                                    departments.find(
                                      (d) => d.value === selectedDept,
                                    )?.label || "Clinic";
                                  handleSkipFee(p.id, deptName);
                                }}
                                tooltip="Waive Department Fee"
                              />
                            </>
                          )}
                          {p.status === "called" &&
                            p.payment_status === "paid" && (
                              <Button
                                label="Start Service"
                                icon="pi pi-play"
                                className="p-button-sm font-bold rounded-xl px-4 h-9 border-none !text-white shadow-lg !bg-[#22c55e] hover:!bg-[#16a34a] transition-all"
                                onClick={() => startService(p.id)}
                              />
                            )}
                        </>
                      )}

                      <Button
                        label="Hold"
                        icon="pi pi-pause"
                        className="p-button-sm font-bold rounded-xl px-4 h-9 border-none !text-white shadow-lg !bg-[#f59e0b] hover:!bg-[#d97706] transition-all"
                        onClick={() => putOnHold(p.id)}
                        disabled={
                          !isAdmin &&
                          p.called_by !== STAFF_UUID &&
                          p.handled_by !== STAFF_UUID
                        }
                      />
                      <Button
                        icon="pi pi-heart-fill"
                        className="p-button-danger p-button-text !text-red-500 bg-red-50/30 border border-red-100 hover:bg-red-50 w-9 h-9 rounded-xl shadow-sm transition-all"
                        tooltip="Patient Vitals"
                        onClick={() =>
                          openVitalsDialog(p.visit_id, p.token_number)
                        }
                      />
                      {p.status === "in_progress" && (
                        <Button
                          label={
                            isDischarge
                              ? "Settle Bill"
                              : deptLabel?.toLowerCase().includes("pharmacy")
                                ? "Dispense Meds"
                                : "Open Workbench"
                          }
                          icon="pi pi-external-link"
                          className="p-button-sm font-bold px-4 h-9 rounded-xl border-none !text-white !bg-[#6366f1] hover:!bg-[#4f46e5] shadow-lg shadow-indigo-500/20 transition-all"
                          onClick={() =>
                            navigate(
                              `/queue/${selectedDept}/workbench/${p.visit_id}`,
                            )
                          }
                          disabled={
                            !isAdmin &&
                            p.called_by !== STAFF_UUID &&
                            p.handled_by !== STAFF_UUID
                          }
                        />
                      )}
                      <div className="flex-1"></div>
                      {!isDischarge && (
                        <Button
                          label="Complete"
                          icon="pi pi-check-circle"
                          className="p-button-sm font-bold px-6 h-9 rounded-xl border-none !text-white !bg-[#22c55e] hover:!bg-[#16a34a] shadow-lg shadow-green-500/30 transition-all"
                          onClick={() =>
                            openTransferDialog(p.id, p.visit_id, p.token_number)
                          }
                          disabled={
                            p.payment_status === "pending" ||
                            (!isAdmin &&
                              p.called_by !== STAFF_UUID &&
                              p.handled_by !== STAFF_UUID)
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* QUEUE TABLES */}
      <div className="rounded-xl bg-white/80 backdrop-blur-md shadow-sm border border-white/40 overflow-hidden">
        <TabView>
          <TabPanel header="Active Patients" leftIcon="pi pi-users mr-2">
            <DataTable
              value={activeQueueList}
              paginator
              rows={10}
              className="p-3"
              emptyMessage="No active patients in this queue."
              rowClassName={(data) => {
                const config = getTriageConfig(
                  data.triage_level,
                  data.entered_at,
                );

                const isNotMine =
                  !isAdmin &&
                  (data.status === "called" ||
                    data.status === "in_progress" ||
                    data.status === "hold") &&
                  data.called_by &&
                  data.called_by !== STAFF_UUID &&
                  data.handled_by !== STAFF_UUID;

                const isActive =
                  data.status === "called" || data.status === "in_progress";
                const isCritical =
                  config.effectiveLevel === 1 || config.effectiveLevel === 2;

                return {
                  [`border-l-[6px] ${config.border} transition-all duration-500`]: true,
                  "bg-primary/10 backdrop-blur-xl !text-primary shadow-inner border-y border-primary/20 transition-all":
                    isActive,
                  [`${isCritical && config.isDelayed ? config.bg : "!bg-white"} !font-bold shadow-sm`]:
                    config.isDelayed && !isActive,
                  "!bg-white":
                    !config.isDelayed && !isActive && data.status !== "hold",
                  "!bg-red-50/60 border-l-[6px] !border-l-red-500":
                    data.status === "hold" && !isActive,
                  "opacity-50 grayscale pointer-events-none select-none italic":
                    isNotMine,
                };
              }}
            >
              <Column
                field="token_number"
                header="Token / Triage"
                body={tokenBody}
                style={{ width: "10%" }}
              />
              <Column
                header="Patient Name"
                body={patientNameBody}
                style={{ width: "18%" }}
              />
              <Column
                field="entered_at"
                header="Entry Time"
                body={(row) => (
                  <span className="text-[11px] font-black text-gray-800">
                    {entryTimeBody(row)}
                  </span>
                )}
                sortable
                style={{ width: "10%" }}
              />
              <Column
                header="Waiting Duration"
                body={renderWaitingTimeColumn}
                style={{ width: "12%" }}
              />
              <Column
                header="Status"
                body={statusBody}
                style={{ width: "12%" }}
              />
              <Column
                header="Handler Staff"
                body={(row) => {
                  const isWaiting = !row.handled_by_name && !row.called_by_name;
                  return (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black tracking-tight ${
                      isWaiting 
                        ? "bg-gray-50 text-gray-500 border-gray-200" 
                        : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    }`}>
                      <i className={`pi ${isWaiting ? "pi-user text-gray-400" : "pi-user-edit text-indigo-500"} text-[10px]`}></i>
                      {row.handled_by_name || row.called_by_name || "Waiting"}
                    </span>
                  );
                }}
                style={{ width: "15%" }}
              />
              <Column
                header="Actions"
                body={actionBody}
                style={{ width: "25%" }}
              />
            </DataTable>
          </TabPanel>
          <TabPanel
            header="Completed Consultations"
            leftIcon="pi pi-check-circle mr-2"
          >
            <DataTable
              value={completedQueueList}
              paginator
              rows={10}
              className="p-3"
              emptyMessage="No completed patients yet."
            >
              <Column
                field="token_number"
                header="Token"
                style={{ width: "8%", fontWeight: "bold" }}
              />
              <Column
                header="Patient"
                body={(row) => (
                  <span className="font-bold text-gray-700">
                    {row.patient_name}
                  </span>
                )}
                style={{ width: "12%" }}
              />
              <Column
                field="notes"
                header="Clinical Notes"
                style={{ width: "25%" }}
                className="text-xs italic text-gray-600"
                body={(row) => (
                  <div className="flex justify-between items-start gap-2">
                    <span>{row.notes || "--"}</span>
                    {/* <Button icon="pi pi-pencil" text className="p-0 h-6 w-6" onClick={() => openNoteEdit(row)} tooltip="Edit Note" /> */}
                  </div>
                )}
              />
              <Column
                header="Movement"
                body={(row) =>
                  row.moved_to_dept_name ? (
                    <Tag
                      value={row.moved_to_dept_name}
                      severity="info"
                      className="text-[10px]"
                    />
                  ) : (
                    <span className="text-gray-400 font-bold text-[10px]">
                      DISCHARGED
                    </span>
                  )
                }
                style={{ width: "12%" }}
              />
              <Column
                header="Entered / Started"
                body={(row) => (
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-600">
                      {formatTime12H(row.entered_at)}
                    </span>
                    <span className="text-[9px] text-gray-400">
                      {formatDateDDMMYYYY(row.entered_at)}
                    </span>
                  </div>
                )}
                style={{ width: "13%" }}
              />
              <Column
                header="Exited / Completed"
                body={(row) => (
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-primary">
                      {formatTime12H(row.completed_at)}
                    </span>
                    <span className="text-[9px] text-gray-400">
                      {formatDateDDMMYYYY(row.completed_at)}
                    </span>
                  </div>
                )}
                style={{ width: "13%" }}
              />
              <Column
                header="Status"
                body={() => (
                  <Tag
                    value="FINISHED"
                    severity="success"
                    className="text-[10px] font-black"
                  />
                )}
                style={{ width: "10%" }}
              />
            </DataTable>
          </TabPanel>
        </TabView>
      </div>

      {/* MODALS */}
      <Dialog
        header={
          <div className="flex items-center gap-3">
            <i className="pi pi-credit-card text-primary text-xl"></i>
            <div>
              <span className="block text-sm text-gray-500 font-normal">
                Billing Process
              </span>
              <span className="text-lg">
                Process Fees -{" "}
                <Tag value={activeToken} severity="danger" className="ml-1" />
              </span>
            </div>
          </div>
        }
        visible={paymentVisible}
        style={{ width: "450px" }}
        onHide={() => setPaymentVisible(false)}
      >
        <div className="space-y-4 pt-2">
          {/* ... (Billing Items) */}
          <div className="space-y-3">
            <label className="font-bold text-gray-700 text-xs uppercase tracking-wider">
              Fee Breakdown
            </label>
            {feeItems.map((item, idx) => (
              <div
                key={idx}
                className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg border border-gray-100"
              >
                <InputText
                  value={item.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFeeItems((prev) => {
                      const n = [...prev];
                      n[idx].name = val;
                      return n;
                    });
                  }}
                  className="w-full text-sm p-2"
                />
                <InputNumber
                  value={item.amount}
                  onValueChange={(e) => {
                    const val = e.value || 0;
                    setFeeItems((prev) => {
                      const n = [...prev];
                      n[idx].amount = val;
                      return n;
                    });
                  }}
                  className="w-28 text-sm"
                  mode="currency"
                  currency="INR"
                />
                <Button
                  icon="pi pi-trash"
                  severity="danger"
                  text
                  onClick={() =>
                    setFeeItems(feeItems.filter((_, i) => i !== idx))
                  }
                  disabled={feeItems.length === 1}
                />
              </div>
            ))}
            <Button
              label="Add Service"
              icon="pi pi-plus"
              text
              onClick={() =>
                setFeeItems([...feeItems, { name: "", amount: 0 }])
              }
            />
          </div>

          <div className="p-3 bg-primary/5 rounded-xl border border-primary/10 flex justify-between items-center">
            <span className="font-bold text-primary text-sm uppercase">
              Total Payable:
            </span>
            <span className="text-xl font-black text-primary">
              ₹
              {feeItems
                .reduce((acc, curr) => acc + curr.amount, 0)
                .toLocaleString()}
            </span>
          </div>

          <div className="field">
            <label className="font-bold text-gray-700 text-xs mb-2 block uppercase tracking-wider">
              Payment Method *
            </label>
            <div className="flex flex-wrap gap-2">
              {["Cash", "UPI", "Card"].map((m) => (
                <Button
                  key={m}
                  label={m}
                  size="small"
                  severity={
                    m === "Cash" ? "success" : m === "UPI" ? "info" : "help"
                  }
                  onClick={() => setPayMethod(m)}
                  outlined={payMethod !== m}
                  raised={payMethod === m}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 justify-between items-center pt-3 border-t">
            <Button
              label="Free / Skip Fee"
              severity="warning"
              icon="pi pi-forward"
              text
              className="font-bold underline"
              onClick={() => {
                setFeeItems([
                  { name: "Complimentary / Gap Service", amount: 0 },
                ]);
                setPayMethod("Cash");
              }}
            />
            <div className="flex gap-2">
              <Button
                label="Cancel"
                text
                severity="secondary"
                onClick={() => setPaymentVisible(false)}
              />
              <Button
                label="Finalize"
                severity="success"
                onClick={handlePayment}
                disabled={!payMethod}
              />
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        header={
          <div className="flex items-center gap-3">
            <i className="pi pi-heart-fill text-danger text-xl"></i>
            <div>
              <span className="block text-sm text-gray-500 font-normal">
                Clinical Vitals
              </span>
              <span className="text-lg">
                Visit Vitals -{" "}
                <Tag value={activeToken} severity="danger" className="ml-1" />
              </span>
            </div>
          </div>
        }
        visible={vitalsVisible}
        style={{ width: "420px" }}
        onHide={() => setVitalsVisible(false)}
      >
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="field">
              <label className="text-xs font-bold text-gray-500 uppercase">
                Temp (°F)
              </label>
              <InputText
                value={vitalsData.temperature}
                onChange={(e) =>
                  setVitalsData({ ...vitalsData, temperature: e.target.value })
                }
                className="w-full text-sm"
              />
            </div>
            <div className="field">
              <label className="text-xs font-bold text-gray-500 uppercase">
                BP (mmHg)
              </label>
              <InputText
                value={vitalsData.blood_pressure}
                onChange={(e) =>
                  setVitalsData({
                    ...vitalsData,
                    blood_pressure: e.target.value,
                  })
                }
                className="w-full text-sm"
              />
            </div>
            <div className="field">
              <label className="text-xs font-bold text-gray-500 uppercase">
                Pulse (bpm)
              </label>
              <InputText
                value={vitalsData.pulse}
                onChange={(e) =>
                  setVitalsData({ ...vitalsData, pulse: e.target.value })
                }
                className="w-full text-sm"
              />
            </div>
            <div className="field">
              <label className="text-xs font-bold text-gray-500 uppercase">
                SpO2 (%)
              </label>
              <InputText
                value={vitalsData.spo2}
                onChange={(e) =>
                  setVitalsData({ ...vitalsData, spo2: e.target.value })
                }
                className="w-full text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-3 border-t">
            <Button
              label="Cancel"
              text
              severity="secondary"
              onClick={() => setVitalsVisible(false)}
            />
            <Button
              label="Save Vitals"
              severity="info"
              onClick={handleVitalsSubmit}
            />
          </div>
        </div>
      </Dialog>

      <Dialog
        header={
          <div className="flex items-center gap-2">
            <i className="pi pi-check-circle text-primary"></i>
            <span>Complete Service Actions</span>
          </div>
        }
        visible={transferVisible}
        style={{ width: "450px" }}
        onHide={() => setTransferVisible(false)}
        className="rounded-xl"
      >
        <div className="space-y-6 pt-2">
          <div className="field space-y-2">
            <label className="text-xs font-black text-primary uppercase tracking-widest flex items-center gap-2">
              <i className="pi pi-file-edit"></i> Department Report / Clinical
              Notes
            </label>
            <InputTextarea
              value={deptReport}
              onChange={(e) => setDeptReport(e.target.value)}
              placeholder="Enter clinical findings..."
              className="w-full text-sm border-primary/20"
              autoResize
            />
          </div>

          <div className="p-4 border rounded-xl bg-blue-50/30 border-blue-100 space-y-3">
            <label className="font-bold text-blue-700 block text-xs uppercase tracking-widest">
              Internal Transfer
            </label>
            <Dropdown
              filter
              options={departments.filter(
                (d) => d.value !== selectedDept && d.label !== "Discharge",
              )}
              value={transferDeptId}
              onChange={(e) => setTransferDeptId(e.value)}
              placeholder="Select Target Department..."
              className="w-full text-sm"
            />
            <Button
              label="Transfer to Department"
              icon="pi pi-send"
              severity="info"
              className="w-full font-bold"
              onClick={handleTransfer}
              disabled={!transferDeptId}
            />
          </div>

          <Divider align="center">
            <span className="text-[10px] text-gray-400 font-bold">OR</span>
          </Divider>

          <div className="flex flex-col gap-2">
            <Button
              label="Ready for Discharge"
              severity="warning"
              icon="pi pi-sign-out"
              className="w-full font-bold h-12 shadow-md"
              onClick={handleDischarge}
            />
            <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-widest mt-2 italic">
              Note: Patients must visit the discharge department to end the
              visit.
            </p>
          </div>
        </div>
      </Dialog>

      {/* PATIENT DETAILS MODAL */}
      <Dialog
        header={
          <div className="flex items-center gap-3">
            <i className="pi pi-id-card text-primary text-2xl"></i>
            <div>
              <span className="block text-sm text-gray-500 font-normal">
                Electronic Health Record
              </span>
              <span className="text-xl">Patient Basic Details</span>
            </div>
          </div>
        }
        visible={patientDetailsVisible}
        style={{ width: "500px" }}
        onHide={() => setPatientDetailsVisible(false)}
        className="rounded-xl shadow-2xl"
      >
        {patientDetails && (
          <div className="space-y-6 pt-2">
            <div className="flex items-center gap-4 bg-primary/5 p-4 rounded-xl border border-primary/10">
              <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary text-2xl font-black">
                {patientDetails.full_name[0]}
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-black text-gray-800 m-0">
                  {patientDetails.full_name}
                </h2>
                <div className="flex gap-2 items-center mt-1">
                  <Tag
                    value={`MRD: ${patientDetails.patient_id}`}
                    severity="info"
                    className="text-[10px] font-bold"
                  />
                  <span className="text-gray-400 text-xs">•</span>
                  <span className="text-sm font-bold text-gray-500 uppercase">
                    {patientDetails.gender} | {patientDetails.age} Yrs
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 px-2">
              <div className="space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  Phone Number
                </span>
                <span className="text-sm font-bold text-gray-700">
                  {patientDetails.phone}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  Alt. Phone
                </span>
                <span className="text-sm font-bold text-gray-700">
                  {patientDetails.alternate_phone || "None"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  Blood Group
                </span>
                <span className="text-sm font-bold text-red-600">
                  {patientDetails.blood_group || "Not Recorded"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  DOB
                </span>
                <span className="text-sm font-bold text-gray-700 text-xs uppercase tracking-widest flex items-center gap-2">
                  {patientDetails.date_of_birth || "N/A"}
                </span>
              </div>
              <div className="col-span-2 space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  Residential Address
                </span>
                <span className="text-sm font-medium text-gray-600 italic">
                  {patientDetails.address ||
                    "Address not provided during registration."}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                  Guardian Name
                </span>
                <span className="text-sm font-bold text-gray-700">
                  {patientDetails.father_name || "N/A"}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button
                label="Close Dashboard"
                severity="secondary"
                text
                onClick={() => setPatientDetailsVisible(false)}
                className="font-bold"
              />
            </div>
          </div>
        )}
      </Dialog>

      {/* EDIT NOTE MODAL */}
    </div>
  );
}
