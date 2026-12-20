import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AutoComplete } from "primereact/autocomplete";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { Divider } from "primereact/divider";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { useLoader } from "../hooks/useLoader";
import { formatDateDDMMYYYY, formatTime12H } from "../utils/dateFormatter";

export default function PatientJourney() {
  const [patientList, setPatientList] = useState<any[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [historyData, setHistoryData] = useState<any>(null);

  const { get } = useApi();
  const { showLoader, hideLoader } = useLoader();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const patientId = params.get("pid");
    if (patientId) {
      fetchFullHistory(patientId);
    }
  }, [location]);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await get(ENDPOINTS.GET_PATIENT_LOV);
        setPatientList(res.data || res);
      } catch (err) {
        console.error("Failed to load patients");
      }
    };
    fetchPatients();
  }, []);

  const fetchFullHistory = async (patient_id: string) => {
    try {
      showLoader();
      const res = await get(
        ENDPOINTS.GET_PATIENT_HISTORY.replace("{id}", patient_id),
      );
      const data = res?.data || res;
      setHistoryData(data);
      if (data?.patient) {
        setSelectedPatient(data.patient);
      }
    } catch (err) {
      console.error(err);
    } finally {
      hideLoader();
    }
  };

  const searchPatients = (event: any) => {
    let query = event.query.toLowerCase();
    let _filtered = patientList.filter((p: any) => {
      return (
        p.full_name.toLowerCase().includes(query) ||
        p.patient_id.toLowerCase().includes(query) ||
        p.phone.includes(query)
      );
    });
    setFilteredPatients(_filtered);
  };

  const renderVisitCard = (visitData: any) => {
    const { visit, vitals, billing, department_logs } = visitData;

    // Map timeline events for THIS specific visit
    const events = [
      {
        status: "Registered",
        date: visit.created_at,
        icon: "pi pi-building",
        color: "#6366F1",
        notes: null,
      },
      ...(department_logs || [])
        .map((log: any) => [
          log.entered_at && {
            status: `${log.department_name} - Sent`,
            date: log.entered_at,
            icon: "pi pi-check",
            color: "#3B82F6",
            notes: null,
          },
          log.started_at && {
            status: `${log.department_name} - In Progress`,
            date: log.started_at,
            icon: "pi pi-play",
            color: "#4CAF50",
            notes: null,
          },
          log.completed_at && {
            status: `${log.department_name} - Completed`,
            date: log.completed_at,
            icon: "pi pi-check-circle",
            color: "#00BCD4",
            notes: log.notes,
          },
        ])
        .flat()
        .filter(Boolean),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return (
      <div
        key={visit.id}
        className="relative pl-8 border-l-2 border-primary/20 pb-12 last:pb-0"
      >
        {/* VISIT INDICATOR MARKER */}
        <div className="absolute -left-[11px] top-0 w-5 h-5 rounded-full bg-primary border-4 border-white shadow-sm ring-2 ring-primary/10"></div>

        <Card className="shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100">
          <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl font-black text-gray-800 tracking-tight">
                  {visit.visit_number}
                </span>
                <Tag
                  value={visit.visit_type}
                  severity="info"
                  className="text-[10px] uppercase"
                />
                <Tag
                  value={visit.status}
                  severity={
                    visit.status === "completed" ? "success" : "warning"
                  }
                  className="text-[10px] uppercase"
                />
              </div>
              <p className="text-gray-500 text-sm italic">
                " {visit.complaint || "No complaint recorded"} "
              </p>
            </div>
            <div className="text-right flex flex-col items-end">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Visit Date
              </span>
              <span className="text-lg font-bold text-primary">
                {formatDateDDMMYYYY(visit.created_at)}
              </span>
              <span className="text-sm font-medium text-gray-400">
                {formatTime12H(visit.created_at)}
              </span>
            </div>
          </div>

          <Divider align="left" className="!my-4">
            <span className="text-[10px] font-bold text-gray-300 uppercase tracking-tighter">
              Clinical Record
            </span>
          </Divider>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* VITALS SECTION */}
            <div className="lg:col-span-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
              <h4 className="text-xs font-black text-gray-400 uppercase mb-4 flex items-center gap-2">
                <i className="pi pi-heart-fill text-red-500"></i> Vital Signs
              </h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    label: "BP",
                    val: vitals?.blood_pressure,
                    color: "text-red-500",
                  },
                  {
                    label: "Temp",
                    val: vitals?.temperature ? vitals.temperature + "°F" : null,
                    color: "text-orange-500",
                  },
                  {
                    label: "Pulse",
                    val: vitals?.pulse,
                    color: "text-indigo-500",
                  },
                  {
                    label: "SPO2",
                    val: vitals?.spo2 ? vitals.spo2 + "%" : null,
                    color: "text-blue-500",
                  },
                ].map((v) => (
                  <div
                    key={v.label}
                    className="bg-white p-2 rounded-lg border border-gray-100 shadow-sm"
                  >
                    <p className="text-[9px] font-bold text-gray-400 uppercase leading-none mb-1">
                      {v.label}
                    </p>
                    <p className={`text-sm font-bold ${v.color}`}>
                      {v.val || "--"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* BILLING SUMMARY */}
            <div className="lg:col-span-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
              <h4 className="text-xs font-black text-gray-400 uppercase mb-4 flex items-center gap-2">
                <i className="pi pi-credit-card text-blue-500"></i> Charges &
                Fees
              </h4>
              <div className="space-y-2 max-h-[140px] overflow-auto pr-1">
                {billing?.items?.length > 0 ? (
                  billing.items.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex justify-between text-[11px] pb-1 border-b border-gray-100 last:border-0"
                    >
                      <span className="text-gray-600 truncate mr-2">
                        {item.item_name}
                      </span>
                      <span className="font-bold text-gray-800">
                        ₹{item.amount}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-gray-400 italic">
                    No billable items
                  </p>
                )}
              </div>
              <div className="mt-4 pt-2 border-t flex justify-between items-center">
                <span className="text-xs font-bold text-gray-500">
                  Subtotal
                </span>
                <span className="text-md font-black text-gray-800">
                  ₹{billing?.total_amount || 0}
                </span>
              </div>
            </div>

            {/* MINI JOURNEY JOURNEY */}
            <div className="lg:col-span-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
              <h4 className="text-xs font-black text-gray-400 uppercase mb-4 flex items-center gap-2">
                <i className="pi pi-map-marker text-green-500"></i> Department
                Journey
              </h4>
              <div className="space-y-3">
                {events.slice(0, 10).map((ev, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-1 border-b border-gray-100 last:border-0 pb-2"
                  >
                    <div className="flex items-center gap-3">
                      <i
                        className={`${ev.icon} text-[10px]`}
                        style={{ color: ev.color }}
                      ></i>
                      <span className="text-[10px] font-bold text-gray-700 uppercase tracking-tight">
                        {ev.status}
                      </span>
                      <span className="text-[9px] ml-auto font-mono text-gray-400">
                        {formatTime12H(ev.date)}
                      </span>
                    </div>
                    {ev.notes && (
                      <div className="ml-6 p-2 bg-blue-50/50 rounded-lg border-l-2 border-blue-200">
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-tighter mb-1">
                          Department Report
                        </p>
                        <p className="text-[11px] text-gray-600 leading-relaxed italic">
                          "{ev.notes}"
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div className="p-4 max-w-6xl mx-auto space-y-8">
      {/* SEARCH SECTION */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl font-black text-gray-800 flex items-center gap-3">
              <i className="pi pi-history text-primary text-2xl"></i>
              Patient EHR Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Unified Electronic Health Record & Visit History
            </p>
          </div>

          <div className="w-full md:w-96 flex flex-col gap-2">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest">
              Find Patient Record
            </label>
            <div className="relative w-full">
              <i className="pi pi-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
              <AutoComplete
                value={selectedPatient}
                suggestions={filteredPatients}
                completeMethod={searchPatients}
                field="full_name"
                itemTemplate={(item) => (
                  <div className="flex justify-between items-center w-full px-1 py-0.5">
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-800 text-sm">
                        {item.full_name}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {item.phone}
                      </span>
                    </div>
                    <Tag
                      value={item.patient_id}
                      className="text-[9px] font-black bg-primary text-white border-none"
                    />
                  </div>
                )}
                onChange={(e) => {
                  setSelectedPatient(e.value);
                  if (e.value.id)
                    navigate(`/patient-journey?pid=${e.value.id}`);
                }}
                loadingIcon="pi pi-spin pi-spinner"
                placeholder="Search Patient Name / ID / Phone..."
                className="w-full"
                inputClassName="w-full pl-11 h-12 rounded-xl border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {historyData && (
        <div className="space-y-8">
          {/* STICKY PATIENT HEADER */}
          <div className="bg-[#1e293b] p-8 rounded-3xl shadow-xl flex flex-wrap justify-between items-center gap-6 sticky top-4 z-50 border border-white/10">
            <div className="flex items-center gap-6">
              <div className="bg-white/10 w-20 h-20 rounded-2xl flex items-center justify-center text-white border border-white/20 backdrop-blur-md">
                <i className="pi pi-user text-4xl"></i>
              </div>
              <div className="space-y-1">
                <h2 className="text-3xl font-black text-white leading-tight uppercase tracking-tight">
                  {historyData.patient?.full_name}
                </h2>
                <div className="flex flex-wrap gap-3 pt-1">
                  <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-blue-300 border border-white/5 uppercase tracking-wider">
                    PID: {historyData.patient?.patient_id}
                  </span>
                  <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-green-300 border border-white/5 uppercase">
                    {historyData.patient?.age} Yrs •{" "}
                    {historyData.patient?.gender}
                  </span>
                  <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-red-300 border border-white/5 uppercase">
                    Blood Group: {historyData.patient?.blood_group || "--"}
                  </span>
                  <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-gray-300 border border-white/5 capitalize tracking-normal italic font-medium">
                    S/O-D/O: {historyData.patient?.father_name || "--"}
                  </span>
                  <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-orange-300 border border-white/5 uppercase flex items-center gap-1">
                    <i className="pi pi-phone text-[8px]"></i>{" "}
                    {historyData.patient?.phone}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-12 bg-white/5 p-4 rounded-2xl border border-white/5">
              <div className="text-center">
                <label className="text-[10px] font-black text-gray-400 block uppercase mb-1 tracking-widest">
                  Lifetime Visits
                </label>
                <span className="text-4xl font-black text-white leading-none">
                  {historyData.history?.length || 0}
                </span>
              </div>
              <div className="border-l border-white/10 pl-12 text-center">
                <label className="text-[10px] font-black text-gray-400 block uppercase mb-1 tracking-widest">
                  Patient Since
                </label>
                <span className="text-lg font-black text-white block">
                  {formatDateDDMMYYYY(historyData.patient?.created_at)}
                </span>
              </div>
            </div>
          </div>

          <Divider align="left" className="!my-10">
            <span className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-3">
              <i className="pi pi-sort-alt"></i> Clinical History Timeline
            </span>
          </Divider>

          {/* CHRONOLOGICAL HISTORY SCROLL */}
          <div className="space-y-6 pb-20">
            {historyData.history?.length > 0 ? (
              historyData.history.map((record: any) => renderVisitCard(record))
            ) : (
              <div className="text-center py-32 bg-gray-50/50 rounded-[2.5rem] border border-dashed border-gray-200 flex flex-col items-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <i className="pi pi-folder-open text-4xl text-gray-300"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800">
                  No History Available
                </h3>
                <p className="text-gray-400 mt-2 max-w-xs mx-auto">
                  This patient currently has no historical visits or clinical
                  records associated with their ID.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
