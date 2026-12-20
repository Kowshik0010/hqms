import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";

export default function PatientList() {
  const navigate = useNavigate();
  const { get } = useApi();
  const [patients, setPatients] = useState<any[]>([]);

  const fetchPatients = async () => {
    try {
      const res = await get(ENDPOINTS.GET_ALL_PATIENTS);
      setPatients(res.data);
    } catch (err) {
      console.error("Failed to fetch patients", err);
    }
  };

  useEffect(() => {
    (async () => {
      await fetchPatients();
    })();
  }, []);

  const actionBody = (row: any) => {
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-eye"
          outlined
          rounded
          size="small"
          severity="info"
          title="View Patient"
          onClick={() => {
            navigate("/add-patient", { state: { patient: row } });
          }}
        />
      </div>
    );
  };
  
  const formatDateBody = (row: any) => {
    const dateStr = row.last_visited_at || row.updated_at || row.created_at;
    if (!dateStr) return "N/A";
    
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}-${month}-${year} ` + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="p-4">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-semibold">Patients List</h1>

        <Button
          label="Add Patient"
          icon="pi pi-plus"
          className="!bg-primary hover:!bg-secondary !text-white !border-none transition-colors"
          onClick={() => navigate("/add-patient")}
        />
      </div>

      {/* TABLE */}
      <div className="rounded-xl bg-white shadow-sm border border-gray-200">
        <DataTable value={patients} paginator rows={10} className="p-3" emptyMessage="No patients found.">
          <Column field="patient_id" header="Patient ID" style={{ minWidth: '10rem' }} />
          <Column field="full_name" header="Name" style={{ minWidth: '12rem' }} />
          <Column field="phone" header="Phone Number" />
          <Column field="age" header="Age" />
          <Column field="address" header="Address" style={{ minWidth: '15rem' }} />
          <Column header="Last Visited At" body={formatDateBody} style={{ minWidth: '12rem' }} />
          <Column header="Actions" body={actionBody} style={{ minWidth: '8rem' }} />
        </DataTable>
      </div>
    </div>
  );
}
