import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AutoComplete } from "primereact/autocomplete";
import { InputTextarea } from "primereact/inputtextarea";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { Message } from "primereact/message";
import { Dialog } from "primereact/dialog";
import { useFormik } from "formik";
import * as Yup from "yup";

import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { showSuccess, showError } from "../utils/toast";
import { useLoader } from "../hooks/useLoader";

export default function AddVisit() {
  const [patients, setPatients] = useState<any[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  const [departments, setDepartments] = useState<any[]>([]);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  const { post, get } = useApi();
  const { showLoader, hideLoader } = useLoader();
  const navigate = useNavigate();
  const location = useLocation();

  const fetchData = async () => {
    try {
      showLoader();
      const pRes = await get(ENDPOINTS.GET_PATIENT_LOV);
      setPatients(pRes.data);

      const dRes = await get(`${ENDPOINTS.COMMON_LOV}/departments`);
      setDepartments(
        dRes.data.map((d: any) => ({ label: d.name, value: d.id })),
      );
    } catch (err) {
      console.error(err);
    } finally {
      hideLoader();
    }
  };

  useEffect(() => {
    fetchData();

    // Auto-select if returned from registration
    if (location.state?.newPatient) {
      setSelectedPatient(location.state.newPatient);
      // Clear state so it doesn't re-select on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const searchPatients = (event: any) => {
    setTimeout(() => {
      let _filtered;
      if (!event.query.trim().length) {
        _filtered = [...patients];
      } else {
        _filtered = patients.filter((p) => {
          return (
            p.full_name.toLowerCase().startsWith(event.query.toLowerCase()) ||
            p.patient_id.toLowerCase().startsWith(event.query.toLowerCase())
          );
        });
      }
      setFilteredPatients(_filtered);
    }, 250);
  };

  const formik = useFormik({
    initialValues: {
      visit_type: "OPD",
      visit_source: "walk_in",
      complaint: "",
      triage_level: 5,
      department_id: "",
    },
    validationSchema: Yup.object({
      visit_type: Yup.string().required("Required"),
      complaint: Yup.string().required("Required"),
      department_id: Yup.string().required("Select a department to join queue"),
    }),
    onSubmit: async (values) => {
      if (!selectedPatient) {
        showError("Please select a patient first.");
        return;
      }
      showLoader();
      try {
        // 1. Create Visit
        const visitPayload = {
          patient_id: selectedPatient.id,
          visit_type: values.visit_type,
          visit_source: values.visit_source,
          complaint: values.complaint,
          triage_level: values.triage_level,
        };
        const visitRes = await post(ENDPOINTS.REGISTER_VISIT, visitPayload);
        const visitId = visitRes?.id || visitRes?.data?.id;

        if (!visitId) {
          throw new Error("Visit ID was not returned by the server");
        }

        // 2. Join Queue
        const queuePayload = {
          visit_id: visitId,
          department_id: values.department_id,
          priority_score: 5 - values.triage_level,
        };
        const queueRes = await post(ENDPOINTS.JOIN_QUEUE, queuePayload);

        const mainToken =
          visitRes?.token_number || visitRes?.data?.token_number;
        const localToken =
          queueRes?.token_number || queueRes?.data?.token_number;
        setGeneratedToken(mainToken); // Show TKN0001
        showSuccess(
          `Visit registered! Main Token: ${mainToken || "N/A"}, Local Token: ${localToken || "N/A"}`,
        );

        // CLEAR FIELDS
        formik.resetForm();
        setSelectedPatient(null);
      } catch (err: any) {
        showError(err);
      } finally {
        hideLoader();
      }
    },
  });

  const isFieldInvalid = (name: string, f: any) =>
    !!(f.touched[name] && f.errors[name]);

  const getFieldErrorMsg = (name: string, f: any) =>
    isFieldInvalid(name, f) ? (f.errors[name] as string) : "";

  const getInputClass = (name: string, f: any) =>
    `w-full ${isFieldInvalid(name, f) ? "p-invalid" : ""}`;

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-6">
      <Message
        content="Patient Visit & Queue Registration"
        className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl"
      />

      {/* SEARCH */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <label className="required text-primary font-bold">
          Search Existing Patient
        </label>
        <div className="flex gap-2">
          <span className="p-fluid flex-1">
            <AutoComplete
              value={selectedPatient}
              suggestions={filteredPatients}
              completeMethod={searchPatients}
              field="full_name"
              dropdown
              onChange={(e) => setSelectedPatient(e.value)}
              placeholder="Search by Name or PAT ID"
              itemTemplate={(item) => (
                <div className="text-sm">
                  <span className="font-bold text-gray-800">
                    {item.full_name}
                  </span>{" "}
                  -<span className="text-primary ml-1">{item.patient_id}</span>
                  <span className="text-gray-400 ml-2">({item.phone})</span>
                </div>
              )}
            />
          </span>
          <Button
            icon="pi pi-user-plus"
            label="New Patient"
            onClick={() =>
              navigate("/add-patient", { state: { from: "/add-visit" } })
            }
          />
        </div>
      </div>

      {selectedPatient && (
        <form onSubmit={formik.handleSubmit} className="space-y-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
            <Message
              content="Patient Selection Overview"
              className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-4"
            />
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border border-gray-100 mb-6">
              <div>
                <p className="font-bold text-xl text-primary">
                  {selectedPatient.full_name}{" "}
                  <span className="text-sm font-normal text-gray-400">
                    [{selectedPatient.patient_id}]
                  </span>
                </p>
                <div className="flex gap-4 mt-1 text-sm text-gray-600">
                  <span>
                    <strong>Age:</strong> {selectedPatient.age}
                  </span>
                  <span>
                    <strong>Gender:</strong> {selectedPatient.gender}
                  </span>
                  <span>
                    <strong>Blood:</strong>{" "}
                    {selectedPatient.blood_group || "N/A"}
                  </span>
                </div>
              </div>
              <Button
                type="button"
                icon="pi pi-times"
                rounded
                text
                severity="danger"
                tooltip="Change Patient"
                onClick={() => setSelectedPatient(null)}
              />
            </div>

            <Message
              content="Visit Information"
              className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-4"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="required">Visit Type</label>
                <Dropdown
                  filter
                  options={[
                    { label: "OPD (Consultation)", value: "OPD" },
                    { label: "Emergency (ER)", value: "ER" },
                  ]}
                  {...formik.getFieldProps("visit_type")}
                  onChange={(e) => formik.setFieldValue("visit_type", e.value)}
                  className={getInputClass("visit_type", formik)}
                />
                {getFieldErrorMsg("visit_type", formik) && (
                  <small className="error-text">
                    {getFieldErrorMsg("visit_type", formik)}
                  </small>
                )}
              </div>
              <div>
                <label className="required">Triage Level</label>
                <Dropdown
                  filter
                  options={[
                    { label: "Priority 1 - Resuscitation", value: 1 },
                    { label: "Priority 2 - Emergent", value: 2 },
                    { label: "Priority 3 - Urgent", value: 3 },
                    { label: "Priority 4 - Less Urgent", value: 4 },
                    { label: "Priority 5 - Non Urgent", value: 5 },
                  ]}
                  {...formik.getFieldProps("triage_level")}
                  onChange={(e) =>
                    formik.setFieldValue("triage_level", e.value)
                  }
                  className={getInputClass("triage_level", formik)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="required">
                  Chief Complaint / Reason for Visit
                </label>
                <InputTextarea
                  rows={3}
                  placeholder="Enter patient complaints or symptoms..."
                  className={
                    getInputClass("complaint", formik) + " text-sm font-medium"
                  }
                  {...formik.getFieldProps("complaint")}
                />
                {getFieldErrorMsg("complaint", formik) && (
                  <small className="error-text">
                    {getFieldErrorMsg("complaint", formik)}
                  </small>
                )}
              </div>

              <div className="md:col-span-2 mt-4">
                <Message
                  content="Target Queue Allocation"
                  className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-4"
                />
              </div>

              <div className="md:col-span-2">
                <label className="required">Assign to Department</label>
                <Dropdown
                  options={departments}
                  placeholder="Search Department..."
                  filter
                  {...formik.getFieldProps("department_id")}
                  onChange={(e) =>
                    formik.setFieldValue("department_id", e.value)
                  }
                  className={getInputClass("department_id", formik)}
                />
                {getFieldErrorMsg("department_id", formik) && (
                  <small className="error-text">
                    {getFieldErrorMsg("department_id", formik)}
                  </small>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-8 border-t mt-6">
              <Button
                type="button"
                label="Back to Dashboard"
                onClick={() => navigate("/dashboard")}
                text
                severity="secondary"
              />
              <Button
                type="submit"
                label="Register & Allocate Token"
                icon="pi pi-ticket"
                className="font-bold shadow-lg"
              />
            </div>
          </div>
        </form>
      )}

      {/* TOKEN DIALOG */}
      <Dialog
        header="Token Generated"
        visible={!!generatedToken}
        onHide={() => {
          setGeneratedToken(null);
          navigate("/queue");
        }}
        style={{ width: "300px" }}
        className="text-center"
      >
        <div className="flex flex-col items-center justify-center p-4">
          <i className="pi pi-check-circle text-green-500 text-5xl mb-3"></i>
          <p className="text-gray-600 mb-2">Patient added to Queue</p>
          <h1 className="text-4xl font-extrabold text-primary border-4 border-primary rounded-xl px-6 py-3 tracking-widest">
            {generatedToken}
          </h1>

          <Button
            label="Done"
            className="mt-6 w-full"
            onClick={() => navigate("/queue")}
          />
        </div>
      </Dialog>
    </div>
  );
}
