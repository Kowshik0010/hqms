import { useEffect, useState } from "react";
import { AutoComplete } from "primereact/autocomplete";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { useFormik } from "formik";
import * as Yup from "yup";

import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { useLoader } from "../hooks/useLoader";
import { Message } from "primereact/message";
import { showSuccess, showError } from "../utils/toast";

export default function AddVitals() {
  const [activeVisits, setActiveVisits] = useState<any[]>([]);
  const [filteredVisits, setFilteredVisits] = useState<any[]>([]);
  const [selectedVisit, setSelectedVisit] = useState<any>(null);

  const { post, get } = useApi();
  const { showLoader, hideLoader } = useLoader();

  useEffect(() => {
    const fetchActiveVisits = async () => {
      try {
        const res = await get(`${ENDPOINTS.GET_ALL_VISITS}active`);
        setActiveVisits(res.data);
      } catch (err) {
        console.error("Failed to fetch active visits", err);
      }
    };
    fetchActiveVisits();
  }, []);

  const searchVisits = (event: any) => {
    setTimeout(() => {
      let _filtered;
      if (!event.query.trim().length) {
        _filtered = [...activeVisits];
      } else {
        _filtered = activeVisits.filter((v) => {
          return v.visit_number.toLowerCase().includes(event.query.toLowerCase()) ||
            v.patient.full_name.toLowerCase().includes(event.query.toLowerCase());
        });
      }
      setFilteredVisits(_filtered);
    }, 250);
  };

  const formik = useFormik({
    initialValues: {
      temperature: "",
      blood_pressure: "",
      sugar_level: "",
      pulse: "",
      spo2: "",
      pain_score: 0,
      severity: "mild"
    },
    validationSchema: Yup.object({
      temperature: Yup.string(),
      blood_pressure: Yup.string(),
      pulse: Yup.string(),
      spo2: Yup.string(),
    }),
    onSubmit: async (values) => {
      if (!selectedVisit) {
        showError("Please select a valid visit.");
        return;
      }
      showLoader();
      try {
        const payload = {
          ...values,
          visit_id: selectedVisit.id
        };
        await post(ENDPOINTS.ADD_VITALS, payload);
        showSuccess("Vitals recorded successfully!");
        setSelectedVisit(null);
        formik.resetForm();
      } catch (err: any) {
        showError(err?.message || "Failed to add vitals");
      } finally {
        hideLoader();
      }
    }
  });

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-6">
      <Message content="Record Patient Vitals" className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl" />

      {/* SEARCH VISITS */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <label className="required font-bold text-primary">Search Active Visit</label>
        <div className="p-fluid mt-1">
          <AutoComplete
            value={selectedVisit}
            suggestions={filteredVisits}
            completeMethod={searchVisits}
            field="visit_number"
            dropdown
            onChange={(e) => setSelectedVisit(e.value)}
            placeholder="Search by Patient Name or Visit Number"
            itemTemplate={(item) => (
              <div className="text-sm">
                <span className="font-bold text-gray-800">{item.patient.full_name}</span> -
                <span className="text-primary ml-1">{item.visit_number}</span>
              </div>
            )}
            selectedItemTemplate={(item) => {
              if (!item || !item.patient) return "";
              return `${item.patient.full_name} - ${item.visit_number}`;
            }}
          />
        </div>
      </div>

      {selectedVisit && (
        <form onSubmit={formik.handleSubmit} className="space-y-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
            <Message content="Core Vital Signs" className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-6" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
              <div>
                <label>Temperature (°F / °C)</label>
                <div className="p-inputgroup flex-1">
                  <span className="p-inputgroup-addon bg-gray-50 border-r-0"><i className="pi pi-thermometer"></i></span>
                  <InputText placeholder="e.g. 98.6" {...formik.getFieldProps("temperature")} className="w-full" />
                </div>
              </div>

              <div>
                <label>Blood Pressure (mmHg)</label>
                <div className="p-inputgroup flex-1">
                  <span className="p-inputgroup-addon bg-gray-50 border-r-0"><i className="pi pi-info-circle"></i></span>
                  <InputText placeholder="e.g. 120/80" {...formik.getFieldProps("blood_pressure")} className="w-full" />
                </div>
              </div>

              <div>
                <label>Pulse Rate (bpm)</label>
                <div className="p-inputgroup flex-1">
                  <span className="p-inputgroup-addon bg-gray-50 border-r-0"><i className="pi pi-bolt"></i></span>
                  <InputText placeholder="e.g. 72" {...formik.getFieldProps("pulse")} className="w-full" />
                </div>
              </div>

              <div>
                <label>Oxygen Saturation (SpO2 %)</label>
                <InputText placeholder="e.g. 98" {...formik.getFieldProps("spo2")} className="w-full" />
              </div>

              <div>
                <label>Blood Sugar (mg/dL)</label>
                <InputText placeholder="e.g. 100" {...formik.getFieldProps("sugar_level")} className="w-full" />
              </div>

              <div>
                <label>Pain Score (VAS 0-10)</label>
                <Dropdown
                  filter
                  options={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => ({ label: v.toString(), value: v }))}
                  {...formik.getFieldProps("pain_score")}
                  onChange={(e) => formik.setFieldValue("pain_score", e.value)}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-8 border-t mt-6">
              <Button type="button" label="Change Patient" onClick={() => setSelectedVisit(null)} text severity="danger" />
              <Button type="submit" label="Record & Save Vitals" icon="pi pi-check" className="font-bold shadow-md" />
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
