import { useEffect, useState, useCallback } from "react";
import { Card } from "primereact/card";
import { DataTable } from "primereact/datatable";
import type { DataTableStateEvent } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tag } from "primereact/tag";
import { TabView, TabPanel } from "primereact/tabview";
import { InputText } from "primereact/inputtext";
import { useNavigate } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { formatDateDDMMYYYY, formatTime12H } from "../utils/dateFormatter";

export default function Dashboard() {
  const [activeData, setActiveData] = useState<any>(null);
  const [completedData, setCompletedData] = useState<any>(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [debouncedFilter, setDebouncedFilter] = useState("");
  const [loadingActive, setLoadingActive] = useState(false);
  const [loadingCompleted, setLoadingCompleted] = useState(false);
  const [activeParams, setActiveParams] = useState({
    first: 0,
    rows: 10,
    page: 1,
  });
  const [completedParams, setCompletedParams] = useState({
    first: 0,
    rows: 10,
    page: 1,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilter(globalFilter);
    }, 500);
    return () => clearTimeout(timer);
  }, [globalFilter]);

  const navigate = useNavigate();
  const { get } = useApi();

  // RBAC
  const userProfile = JSON.parse(localStorage.getItem("user_profile") || "{}");
  const isAdmin = userProfile.role?.toLowerCase() === "admin";
  const userDept = userProfile.department_name || "Department";

  const fetchActive = useCallback(async () => {
    try {
      setLoadingActive(true);
      let url = `${ENDPOINTS.DASHBOARD_SUMMARY}?skip=${activeParams.first}&limit=${activeParams.rows}&status=active`;
      if (debouncedFilter) url += `&search=${debouncedFilter}`;
      const res = await get(url);
      setActiveData(res.data || res);
    } catch (err) {
      console.error("Failed to load active patients");
    } finally {
      setLoadingActive(false);
    }
  }, [activeParams, debouncedFilter, get]);

  const fetchCompleted = useCallback(async () => {
    try {
      setLoadingCompleted(true);
      let url = `${ENDPOINTS.DASHBOARD_SUMMARY}?skip=${completedParams.first}&limit=${completedParams.rows}&status=completed`;
      if (debouncedFilter) url += `&search=${debouncedFilter}`;
      const res = await get(url);
      setCompletedData(res.data || res);
    } catch (err) {
      console.error("Failed to load history");
    } finally {
      setLoadingCompleted(false);
    }
  }, [completedParams, debouncedFilter, get]);

  useEffect(() => {
    fetchActive();
    const interval = setInterval(() => fetchActive(), 60000);
    return () => clearInterval(interval);
  }, [fetchActive]);

  useEffect(() => {
    fetchCompleted();
    const interval = setInterval(() => fetchCompleted(), 60000);
    return () => clearInterval(interval);
  }, [fetchCompleted]);

  const onPageActive = (event: DataTableStateEvent) => {
    setActiveParams({
      ...activeParams,
      first: event.first,
      rows: event.rows,
      page: (event.page || 0) + 1,
    });
  };

  const onPageCompleted = (event: DataTableStateEvent) => {
    setCompletedParams({
      ...completedParams,
      first: event.first,
      rows: event.rows,
      page: (event.page || 0) + 1,
    });
  };

  const openPatientDetails = (patient_id: string) => {
    navigate(`/patient-journey?pid=${patient_id}`);
  };

  const statusBody = (row: any) => {
    let severity: any = "info";
    switch (row.status) {
      case "waiting":
        severity = "warning";
        break;
      case "called":
        severity = "danger";
        break;
      case "in_progress":
        severity = "success";
        break;
      case "completed":
        severity = "info";
        break;
      default:
        severity = "secondary";
    }
    return (
      <Tag
        value={row.status.toUpperCase()}
        severity={severity}
        rounded
        className="px-3"
      />
    );
  };

  const mainTokenBody = (row: any) => {
    return (
      <span className="font-extrabold text-primary text-xl tracking-tighter">
        {row.main_token}
      </span>
    );
  };

  const deptBody = (row: any) => {
    return (
      <div className="flex flex-col">
        <span className="font-bold">{row.current_dept}</span>
        <Tag
          value={row.current_token}
          severity="danger"
          className="w-fit text-[10px] mt-1"
        />
      </div>
    );
  };

  const billBody = (row: any) => {
    const isPaid = row.bill_status === "paid";
    return (
      <div className="flex flex-col">
        <span className="font-black">
          ₹{row.bill_amount.toLocaleString() || 0}
        </span>
        <span
          className={`text-[10px] font-bold ${isPaid ? "text-green-400" : "text-amber-400"}`}
        >
          {isPaid ? "PAID" : "PENDING"}
        </span>
      </div>
    );
  };
  return (
    <div className="p-4 space-y-6">
      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-[#4d9cbe] to-[#3a7e9e] text-white">
          <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
            Total visits
          </p>
          <div className="flex justify-between items-end">
            <h2 className="text-4xl font-black text-white">
              {activeData?.stats?.total_today || 0}
            </h2>
            <i className="pi pi-calendar text-white/30 text-3xl"></i>
          </div>
        </Card>

        <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-amber-400 to-orange-500 text-white">
          <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
            Queue Size
          </p>
          <div className="flex justify-between items-end">
            <h2 className="text-4xl font-black text-white">
              {activeData?.stats?.active_now || 0}
            </h2>
            <i className="pi pi-clock text-white/30 text-3xl"></i>
          </div>
        </Card>

        <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
          <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
            Discharged
          </p>
          <div className="flex justify-between items-end">
            <h2 className="text-4xl font-black text-white">
              {activeData?.stats?.completed_today || 0}
            </h2>
            <i className="pi pi-check-circle text-white/30 text-3xl"></i>
          </div>
        </Card>

        {isAdmin ? (
          <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
            <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
              Rev. Today
            </p>
            <div className="flex justify-between items-end">
              <h2 className="text-3xl font-black text-white leading-tight">
                ₹{activeData?.stats?.revenue_today?.toLocaleString() || 0}
              </h2>
              <i className="pi pi-wallet text-white/30 text-3xl"></i>
            </div>
          </Card>
        ) : (
          <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-primary to-[#2a5298] text-white">
            <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
              {userDept}
            </p>
            <div className="flex justify-between items-end">
              <h2 className="text-2xl font-black text-white italic leading-tight">
                Active Duty
              </h2>
              <i className="pi pi-shield text-white/30 text-3xl"></i>
            </div>
          </Card>
        )}

        <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-sky-400 to-blue-500 text-white">
          <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
            Staff Count
          </p>
          <div className="flex justify-between items-end">
            <h2 className="text-4xl font-black text-white">
              {activeData?.stats?.total_users || 0}
            </h2>
            <i className="pi pi-users text-white/30 text-3xl"></i>
          </div>
        </Card>

        <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.12)] border-none bg-gradient-to-br from-purple-500 to-pink-600 text-white">
          <p className="text-[10px] text-white/80 font-bold uppercase mb-1">
            Patients
          </p>
          <div className="flex justify-between items-end">
            <h2 className="text-4xl font-black text-white">
              {activeData?.stats?.total_patients || 0}
            </h2>
            <i className="pi pi-user text-white/30 text-3xl"></i>
          </div>
        </Card>
      </div>

      {/* TABLE CONTAINER - RESTORED VIBRANT GLASSMORPHISM */}
      <div className="bg-primary/20 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-white/20 p-8 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
          <div>
            <h2 className="text-3xl font-black text-primary tracking-tight mb-3 drop-shadow-sm">
              Clinical Dashboard
            </h2>
            <div className="flex flex-wrap gap-3">
              {activeData?.stats?.dept_stats?.map((dept: any, idx: number) => (
                <div
                  key={idx}
                  className="bg-white/40 border border-primary/10 px-3 py-1.5 rounded-full flex items-center gap-2 backdrop-blur-md"
                >
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                    {dept.department}
                  </span>
                  <span className="bg-primary text-white text-[11px] font-black px-2 py-0.5 rounded-full min-w-[20px] text-center shadow-lg">
                    {dept.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <span className="p-input-icon-left w-full md:w-80 relative">
            <i className="pi pi-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
            <InputText
              className="w-full rounded-2xl pl-12 h-11 border-white/10 bg-white/5 text-white placeholder:text-gray-500 focus:border-primary focus:bg-white/10 transition-all shadow-inner"
              placeholder="Search Main Token or Name..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
          </span>
        </div>

        <TabView>
          <TabPanel
            header="Active Operations"
            leftIcon="pi pi-bolt mr-2 text-warning"
          >
            <DataTable
              value={activeData?.patients || []}
              lazy
              paginator
              first={activeParams.first}
              rows={activeParams.rows}
              totalRecords={activeData?.total_records || 0}
              onPage={onPageActive}
              loading={loadingActive}
              onRowClick={(e) => openPatientDetails(e.data.patient_id)}
              rowClassName={() =>
                "cursor-pointer hover:bg-white/5 transition-all duration-200 group border-b border-white/5"
              }
              emptyMessage={
                <span className="text-gray-400">No active patients found.</span>
              }
              className="p-datatable-sm"
              pt={{
                headerRow: {
                  className: "bg-transparent border-b border-white/10",
                },
                bodyRow: { className: "border-b border-white/5" },
              }}
            >
              <Column
                field="visit_number"
                header="Visit No"
                style={{ width: "15%" }}
                className="font-mono text-[10px]"
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Main Token"
                body={mainTokenBody}
                style={{ width: "10%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                field="patient_name"
                header="Patient Name"
                style={{ width: "20%" }}
                className="font-bold text-primary group-hover:underline transition-all"
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Dept & Local Token"
                body={deptBody}
                style={{ width: "15%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Status"
                body={statusBody}
                style={{ width: "10%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Date & Time"
                body={(row) => (
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500">
                      {formatDateDDMMYYYY(row.entered_at)}
                    </span>
                    <span className="text-[12px] font-mono font-bold">
                      {formatTime12H(row.entered_at)}
                    </span>
                  </div>
                )}
                style={{ width: "16%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Fees (INR)"
                body={billBody}
                style={{ width: "10%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header=""
                body={() => (
                  <i className="pi pi-chevron-right text-gray-600 group-hover:text-primary transition-all"></i>
                )}
                headerClassName="!bg-transparent !border-b !border-white/10"
              />
            </DataTable>
          </TabPanel>
          <TabPanel
            header="Discharged History"
            leftIcon="pi pi-check-circle mr-2 text-success"
          >
            <DataTable
              value={completedData?.patients || []}
              lazy
              paginator
              first={completedParams.first}
              rows={completedParams.rows}
              totalRecords={completedData?.total_records || 0}
              onPage={onPageCompleted}
              loading={loadingCompleted}
              onRowClick={(e) => openPatientDetails(e.data.patient_id)}
              rowClassName={() =>
                "cursor-pointer hover:bg-white/5 transition-all duration-200 group border-b border-white/5"
              }
              emptyMessage={
                <span className="text-gray-400 text-sm italic">
                  No discharged patients found for your department today.
                </span>
              }
              className="p-datatable-sm"
              pt={{
                headerRow: {
                  className: "bg-transparent border-b border-white/10",
                },
                bodyRow: { className: "border-b border-white/5" },
              }}
            >
              <Column
                field="visit_number"
                header="Visit No"
                style={{ width: "20%" }}
                className="font-mono text-[10px]"
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                field="patient_name"
                header="Patient Name"
                style={{ width: "30%" }}
                className="font-bold text-primary group-hover:underline transition-all"
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Status"
                body={statusBody}
                style={{ width: "20%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header="Discharged Time"
                body={(row) => (
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500">
                      {row.completed_at
                        ? formatDateDDMMYYYY(row.completed_at)
                        : formatDateDDMMYYYY(row.entered_at)}
                    </span>
                    <span className="text-[12px] font-mono text-success font-bold">
                      {row.completed_at
                        ? formatTime12H(row.completed_at)
                        : formatTime12H(row.entered_at)}
                    </span>
                  </div>
                )}
                style={{ width: "25%" }}
                headerClassName="!bg-transparent !text-gray-400 !text-[11px] !font-bold !uppercase !border-b !border-white/10"
              />
              <Column
                header=""
                body={() => (
                  <i className="pi pi-chevron-right text-gray-600 group-hover:text-primary transition-all"></i>
                )}
                headerClassName="!bg-transparent !border-b !border-white/10"
              />
            </DataTable>
          </TabPanel>
        </TabView>
      </div>
    </div>
  );
}
