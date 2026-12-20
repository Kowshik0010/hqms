import { useEffect, useState } from "react";
import { AutoComplete } from "primereact/autocomplete";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { useFormik } from "formik";
import { BLOOD_GROUP_OPTIONS, GENDER_OPTIONS } from "../utils/LOV";
import * as Yup from "yup";
import { InputTextarea } from "primereact/inputtextarea";
import { Message } from "primereact/message";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { formatDate } from "../utils/common";
import { useLocation, useNavigate } from "react-router-dom";
import { showSuccess, showError } from "../utils/toast";

type PatientRegisterForm = {
  full_name: string;
  phone: string;
  age: string;
  date_of_birth: Date | null;
  gender: string;
  blood_group: string;
  address: string;
  father_name: string;
  mother_name: string;
  alternate_phone: string;
};

export default function PatientRegister() {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const { post, get } = useApi();
  const location = useLocation();
  const navigate = useNavigate();

  const validationSchema = Yup.object({
    full_name: Yup.string().required("Full name is required"),
    phone: Yup.string()
      .required("Phone is required")
      .matches(/^[0-9]{10}$/, "Invalid phone"),
    age: Yup.number().nullable().min(0, "Invalid age"),
    gender: Yup.string().required("Gender is required"),
    address: Yup.string().required("Address is required"),
    father_name: Yup.string().required("Father's name is required"),
  });

  // 🧾 FORM
  const formik = useFormik<PatientRegisterForm>({
    validationSchema,
    initialValues: {
      full_name: "",
      phone: "",
      age: "",
      date_of_birth: null,
      gender: "",
      blood_group: "",
      address: "",
      father_name: "",
      mother_name: "",
      alternate_phone: "",
    },
    onSubmit: async (values) => {
      try {
        const payload = {
          ...values,
          date_of_birth: formatDate(values.date_of_birth),
        };

        const res = await post(`${ENDPOINTS.REGISTER_PATIENT}`, payload);
        const newPatient = res?.data || res;

        showSuccess("Patient Registered Successfully!");

        if (location.state?.from === '/add-visit') {
          // Pass the new patient back to AddVisit
          navigate('/add-visit', { state: { newPatient } });
        } else {
          // Standard flow - maybe go to list or clear
          navigate('/patient-list');
        }
      } catch (err: any) {
        showError(err);
      }
    },
  });

  const patientLOV = async () => {
    const response = await get(ENDPOINTS.GET_PATIENT_LOV);
    setPatients(response.data);
  };

  const isFieldInvalid = (name: string) =>
    !!(
      formik.touched[name as keyof typeof formik.values] &&
      formik.errors[name as keyof typeof formik.values]
    );

  const getFieldError = (name: string) =>
    isFieldInvalid(name)
      ? (formik.errors[name as keyof typeof formik.values] as string)
      : "";

  const handleSelect = (patient: any) => {
    setSelectedPatient(patient);

    formik.setValues({
      ...formik.values,
      full_name: patient?.full_name || "",
      phone: patient?.phone || "",
      alternate_phone: patient?.alternate_phone || "",
      gender: patient?.gender || "",
      blood_group: patient?.blood_group || "",
      address: patient?.address || "",
    });
  };

  const searchPatients = async (query: string) => {
    if (!query) {
      setPatients(patients);
      return;
    }

    const q = query.toLowerCase();

    const filtered = patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.patient_id.toLowerCase().includes(q),
    );

    setPatients(filtered);
  };

  useEffect(() => {
    const fetchPatientLOV = async () => {
      await patientLOV();
    };
    fetchPatientLOV();

    const state = location.state as any;
    if (state?.patient) {
      setIsViewMode(true);
      const p = state.patient;
      formik.setValues({
        full_name: p.full_name || "",
        phone: p.phone || "",
        age: p.age || "",
        date_of_birth: p.date_of_birth ? new Date(p.date_of_birth) : null as any,
        gender: p.gender || "",
        blood_group: p.blood_group || "",
        address: p.address || "",
        father_name: p.father_name || "",
        mother_name: p.mother_name || "",
        alternate_phone: p.alternate_phone || "",
      });
      setSelectedPatient(p);
    }
  }, [location.state]);

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-6">
      <Message content="Patient Registration & Search" className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl" />

      {/* 🔍 SEARCH */}
      {!isViewMode && (
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
          <label className="font-bold text-primary">Search Existing patient</label>
          <div className="p-fluid mt-1">
            <AutoComplete
              value={selectedPatient}
              suggestions={patients}
              completeMethod={(e) => searchPatients(e.query)}
              field="full_name"
              dropdown
              onChange={(e) => handleSelect(e.value)}
              loadingIcon="none"
              placeholder="Search by Name or Patient ID"
              itemTemplate={(item) => (
                <div className="text-sm">
                  <span className="font-bold text-gray-800">{item.full_name}</span> -
                  <span className="text-primary ml-1">{item.patient_id}</span>
                </div>
              )}
              selectedItemTemplate={(item) => {
                if (!item) return "";
                return `${item.full_name} - ${item.patient_id}`;
              }}
            />
          </div>
        </div>
      )}
      {!selectedPatient && !isViewMode && <></>}

      {/* 🧾 NEW PATIENT FORM */}
      {(!selectedPatient || isViewMode) && (
        <form onSubmit={formik.handleSubmit} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 space-y-6">
          <Message
            content={isViewMode ? "Patient Details View" : "New Patient Registration"}
            className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-6"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
            <div>
              <label className="required font-medium text-gray-700">Full Name</label>
              <InputText
                className={`w-full ${isFieldInvalid("full_name") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("full_name")}
                disabled={isViewMode}
                placeholder="Enter full name"
              />
              {getFieldError("full_name") && (
                <small className="error-text">
                  {getFieldError("full_name")}
                </small>
              )}
            </div>

            <div>
              <label className="required font-medium text-gray-700">Phone Number</label>
              <InputText
                keyfilter="num"
                className={`w-full ${isFieldInvalid("phone") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("phone")}
                disabled={isViewMode}
                placeholder="10-digit number"
              />
              {getFieldError("phone") && (
                <small className="error-text">{getFieldError("phone")}</small>
              )}
            </div>

            <div>
              <label className="font-medium text-gray-700">Alternate Phone</label>
              <InputText 
                keyfilter="num"
                {...formik.getFieldProps("alternate_phone")} 
                disabled={isViewMode} 
                className="w-full" 
                placeholder="Secondary contact" 
              />
            </div>

            <div>
              <label className="required font-medium text-gray-700">Age</label>
              <InputText
                type="number"
                keyfilter="num"
                className={`w-full ${isFieldInvalid("age") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("age")}
                disabled={isViewMode}
                placeholder="Current age"
              />
              {getFieldError("age") && (
                <small className="error-text">{getFieldError("age")}</small>
              )}
            </div>

            <div>
              <label className="required font-medium text-gray-700">Gender</label>
              <Dropdown
                filter
                className={`w-full ${isFieldInvalid("gender") ? "p-invalid" : ""}`}
                options={GENDER_OPTIONS}
                value={formik.values.gender}
                onChange={(e) => formik.setFieldValue("gender", e.value)}
                disabled={isViewMode}
                placeholder="Select Gender"
              />
              {getFieldError("gender") && (
                <small className="error-text">{getFieldError("gender")}</small>
              )}
            </div>

            <div>
              <label className="font-medium text-gray-700">Date of Birth</label>
              <div className="relative w-full">
                <Calendar
                  value={formik.values.date_of_birth}
                  dateFormat="dd-mm-yy"
                  onChange={(e) =>
                    formik.setFieldValue("date_of_birth", e.value)
                  }
                  className="w-full"
                  disabled={isViewMode}
                  inputClassName={`w-full ${isFieldInvalid("date_of_birth") ? "p-invalid" : ""}`}
                  placeholder="DD-MM-YYYY"
                />
                <i className="pi pi-calendar absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[14px] pointer-events-none" />
              </div>
            </div>

            <div>
              <label>Blood Group</label>
              <Dropdown
                filter
                className="w-full"
                options={BLOOD_GROUP_OPTIONS}
                value={formik.values.blood_group}
                onChange={(e) => formik.setFieldValue("blood_group", e.value)}
                disabled={isViewMode}
                placeholder="Select Blood Group"
              />
            </div>

            <div>
              <label className="required font-medium text-gray-700">Guardian Name</label>
              <InputText
                className={`w-full ${isFieldInvalid("father_name") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("father_name")}
                disabled={isViewMode}
                placeholder="Father / Guardian Name"
              />
              {getFieldError("father_name") && (
                <small className="error-text">
                  {getFieldError("father_name")}
                </small>
              )}
            </div>

            {/* <div>
              <label>Mother's Name</label>
              <InputText
                className="w-full"
                {...formik.getFieldProps("mother_name")}
                disabled={isViewMode}
                placeholder="Mother's Name"
              />
            </div> */}

            <div className="col-span-1 md:col-span-3">
              <label className="required font-medium text-gray-700">Permanent Address</label>
              <InputTextarea
                className={`w-full text-sm font-medium ${isFieldInvalid("address") ? "p-invalid" : ""}`}
                rows={3}
                {...formik.getFieldProps("address")}
                disabled={isViewMode}
                placeholder="Complete residential address..."
              />
              {getFieldError("address") && (
                <small className="error-text">{getFieldError("address")}</small>
              )}
            </div>
          </div>

          {/* SUBMIT */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t mt-4">
            <Button
              type="button"
              label={isViewMode ? "Back to List" : "Clear Form"}
              severity="secondary"
              text
              onClick={() => isViewMode ? navigate('/patient-list') : (setSelectedPatient(null), formik.resetForm())}
            />
            {!isViewMode && <Button type="submit" label="Register Patient" icon="pi pi-user-plus" className="font-bold shadow-md" />}
          </div>
        </form>
      )}

      {/* EXISTING PATIENT CARD */}
      {selectedPatient !== null && !isViewMode && (
        <div className="space-y-6">
          <Message
            content={() => (
              <span className="font-bold">
                Existing Patient Profile: {selectedPatient.full_name}{" "}
                {selectedPatient?.patient_id ? `[${selectedPatient.patient_id}]` : ""}
              </span>
            )}
            className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-xl border border-gray-200 bg-white shadow-sm">
            <div>
              <label>Full Name</label>
              <p className="font-bold text-gray-800 p-2 bg-gray-50 rounded">{selectedPatient.full_name}</p>
            </div>

            <div>
              <label>Phone</label>
              <p className="font-bold text-gray-800 p-2 bg-gray-50 rounded">{selectedPatient.phone}</p>
            </div>

            <div>
              <label>Gender</label>
              <p className="font-bold text-gray-800 p-2 bg-gray-50 rounded">{selectedPatient.gender}</p>
            </div>

            <div>
              <label>Blood Group</label>
              <p className="font-bold text-gray-800 p-2 bg-gray-50 rounded">{selectedPatient.blood_group || 'N/A'}</p>
            </div>

            <div>
              <label>Alternate Phone</label>
              <p className="font-bold text-gray-800 p-2 bg-gray-50 rounded">{selectedPatient.alternate_phone || 'N/A'}</p>
            </div>

            <div className="md:col-span-3">
              <label>Address</label>
              <p className="font-medium text-gray-700 p-3 bg-gray-50 rounded border border-gray-100">{selectedPatient.address}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button label="Clear Selection" severity="danger" text onClick={() => { setSelectedPatient(null); formik.resetForm(); }} />
            <Button label="Create New Visit" icon="pi pi-external-link" onClick={() => navigate('/add-visit')} />
          </div>
        </div>
      )}
    </div>
  );
}
