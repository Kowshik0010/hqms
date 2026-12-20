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
import { showSuccess, showError, showWarn } from "../utils/toast";
import { Tag } from "primereact/tag";
import { Divider } from "primereact/divider";
import { Card } from "primereact/card";
import { useState } from "react";

type PublicTokenForm = {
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
  patient_mrd: string;
};

export default function PublicToken() {
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [tokenResult, setTokenResult] = useState<any>(null);
  const [patientFound, setPatientFound] = useState<any>(null);

  const { post, get } = useApi();

  const validationSchema = Yup.object({
    patient_mrd: Yup.string(),
    full_name: Yup.string().when("patient_mrd", {
      is: (val: string) => !val || val.length === 0,
      then: (schema) => schema.required("Full name is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    phone: Yup.string().when("patient_mrd", {
      is: (val: string) => !val || val.length === 0,
      then: (schema) => schema.required("Phone is required").matches(/^[0-9]{10}$/, "Invalid phone (10 digits)"),
      otherwise: (schema) => schema.notRequired(),
    }),
    age: Yup.number().nullable().min(0, "Invalid age"),
    gender: Yup.string().when("patient_mrd", {
      is: (val: string) => !val || val.length === 0,
      then: (schema) => schema.required("Gender is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    address: Yup.string().when("patient_mrd", {
      is: (val: string) => !val || val.length === 0,
      then: (schema) => schema.required("Address is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
    father_name: Yup.string().when("patient_mrd", {
      is: (val: string) => !val || val.length === 0,
      then: (schema) => schema.required("Guardian name is required"),
      otherwise: (schema) => schema.notRequired(),
    }),
  });

  const formik = useFormik<PublicTokenForm>({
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
      patient_mrd: "",
    },
    onSubmit: async (values) => {
      setLoading(true);
      try {
        const payload = {
          ...values,
          date_of_birth: formatDate(values.date_of_birth),
        };

        const res = await post(ENDPOINTS.PUBLIC_REGISTER_TOKEN, payload);
        setTokenResult(res.data || res);
        showSuccess("Token generated successfully!");
      } catch (err: any) {
        showError(err);
      } finally {
        setLoading(false);
      }
    },
  });

  const verifyMRD = async () => {
    if (!formik.values.patient_mrd) return;
    setVerifying(true);
    setPatientFound(null);
    try {
      // We use the common patient lookup if allowed, or it will trigger 404 handled by catch
      const res = await get(`${ENDPOINTS.GET_ALL_PATIENTS}${formik.values.patient_mrd}`);
      if (res.data) {
        setPatientFound(res.data);
        showSuccess(`Patient Found: ${res.data.full_name}`);
      }
    } catch (err: any) {
      showWarn("MRD not found. Please fill details as a new patient.");
      formik.setFieldValue("patient_mrd", "");
    } finally {
      setVerifying(false);
    }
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

  if (tokenResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-2xl border-t-4 border-primary rounded-2xl overflow-hidden">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <i className="pi pi-check text-3xl text-green-600"></i>
              </div>
            </div>
            <h1 className="text-2xl font-black text-gray-800">Token Generated</h1>
            <div className="bg-primary/5 p-6 rounded-2xl border-2 border-dashed border-primary/20">
              <span className="text-[10px] font-bold text-primary uppercase block mb-1">Token Number</span>
              <span className="text-6xl font-black text-primary">{tokenResult.token_number}</span>
            </div>
            <div className="space-y-1 pt-2">
              <p className="font-bold text-gray-700">{tokenResult.patient_name}</p>
              <Tag value={`MRD: ${tokenResult.patient_mrd}`} severity="info" className="text-[10px]" />
            </div>
            <Divider />
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-xl">
              <div className="text-left">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Department</span>
                <p className="font-bold text-gray-700">{tokenResult.department_name}</p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-bold text-gray-400 uppercase">Est. Wait</span>
                <p className="font-bold text-primary">{tokenResult.estimated_wait_time} Mins</p>
              </div>
            </div>
            <div className="pt-4">
              <Button label="New Registration" icon="pi pi-plus" text className="font-bold" onClick={() => { setTokenResult(null); formik.resetForm(); setPatientFound(null); }} />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-6">
      <div className="text-center py-4">
        <h1 className="text-3xl font-black text-primary tracking-tight">Public Token Portal</h1>
        <p className="text-gray-500 text-sm">Online Appointment & Token Generation</p>
      </div>

      <Message content="Online OPD Token Generation" className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl" />

      {/* 🔍 SEARCH / MRD SECTION */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <label className="font-bold text-primary block mb-2">Search Existing Patient MRD</label>
        <div className="flex gap-2">
          <div className="p-inputgroup flex-1">
            <InputText
              id="patient_mrd"
              name="patient_mrd"
              placeholder="Enter MRD Number (e.g. PAT123456)"
              value={formik.values.patient_mrd}
              onChange={formik.handleChange}
              className="w-full"
            />
          </div>
          <Button
            label="Verify"
            icon="pi pi-search"
            severity="info"
            onClick={verifyMRD}
            loading={verifying}
          />
        </div>
        {patientFound && (
          <Message severity="success" content={`Verified: ${patientFound.full_name}`} className="mt-3 w-full justify-start" />
        )}
      </div>

      {/* 🧾 REGISTRATION FORM (DITTO OF INTERNAL) */}
      {(!patientFound) && (
        <form onSubmit={formik.handleSubmit} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 space-y-6">
          <Message
            content="New Patient Registration"
            className="w-full justify-start border-l-[4px] border-primary text-primary bg-primary/5 rounded-lg mb-6"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
            <div>
              <label className="required font-medium text-gray-700">Full Name</label>
              <InputText
                className={`w-full ${isFieldInvalid("full_name") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("full_name")}
                placeholder="Enter full name"
              />
              {getFieldError("full_name") && <small className="error-text">{getFieldError("full_name")}</small>}
            </div>

            <div>
              <label className="required font-medium text-gray-700">Phone Number</label>
              <InputText
                keyfilter="num"
                className={`w-full ${isFieldInvalid("phone") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("phone")}
                placeholder="10-digit number"
              />
              {getFieldError("phone") && <small className="error-text">{getFieldError("phone")}</small>}
            </div>

            <div>
              <label className="font-medium text-gray-700">Alternate Phone</label>
              <InputText
                keyfilter="num"
                {...formik.getFieldProps("alternate_phone")}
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
                placeholder="Current age"
              />
              {getFieldError("age") && <small className="error-text">{getFieldError("age")}</small>}
            </div>

            <div>
              <label className="required font-medium text-gray-700">Gender</label>
              <Dropdown
                filter
                className={`w-full ${isFieldInvalid("gender") ? "p-invalid" : ""}`}
                options={GENDER_OPTIONS}
                value={formik.values.gender}
                onChange={(e) => formik.setFieldValue("gender", e.value)}
                placeholder="Select Gender"
              />
              {getFieldError("gender") && <small className="error-text">{getFieldError("gender")}</small>}
            </div>

            <div>
              <label className="font-medium text-gray-700">Date of Birth</label>
              <div className="relative w-full">
                <Calendar
                  value={formik.values.date_of_birth}
                  dateFormat="dd-mm-yy"
                  onChange={(e) => formik.setFieldValue("date_of_birth", e.value)}
                  className="w-full"
                  inputClassName="w-full"
                  placeholder="DD-MM-YYYY"
                />
                <i className="pi pi-calendar absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[14px] pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="font-medium text-gray-700">Blood Group</label>
              <Dropdown
                filter
                className="w-full"
                options={BLOOD_GROUP_OPTIONS}
                value={formik.values.blood_group}
                onChange={(e) => formik.setFieldValue("blood_group", e.value)}
                placeholder="Select Blood Group"
              />
            </div>

            <div>
              <label className="required font-medium text-gray-700">Guardian Name</label>
              <InputText
                className={`w-full ${isFieldInvalid("father_name") ? "p-invalid" : ""}`}
                {...formik.getFieldProps("father_name")}
                placeholder="Father / Guardian Name"
              />
              {getFieldError("father_name") && <small className="error-text">{getFieldError("father_name")}</small>}
            </div>

            <div>
              <label className="font-medium text-gray-700">Mother's Name</label>
              <InputText
                className="w-full"
                {...formik.getFieldProps("mother_name")}
                placeholder="Mother's Name"
              />
            </div>

            <div className="col-span-1 md:col-span-3">
              <label className="required font-medium text-gray-700">Permanent Address</label>
              <InputTextarea
                className={`w-full text-sm font-medium ${isFieldInvalid("address") ? "p-invalid" : ""}`}
                rows={3}
                {...formik.getFieldProps("address")}
                placeholder="Complete residential address..."
              />
              {getFieldError("address") && <small className="error-text">{getFieldError("address")}</small>}
            </div>
          </div>

          <div className="pt-4 border-t flex justify-center">
            <Button
              type="submit"
              label="Register & Generate Token"
              icon="pi pi-ticket"
              loading={loading}
              className="px-8 font-bold"
            />
          </div>
        </form>
      )}

      {patientFound && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 border-b pb-4">
            <div className="text-center md:text-left">
              <span className="text-gray-400 text-[10px] uppercase font-black tracking-widest block mb-1">Generating Token For</span>
              <h2 className="text-3xl font-black text-primary">{patientFound.full_name}</h2>
              <Tag value={`MRD: ${patientFound.patient_id}`} severity="info" className="mt-2" />
            </div>
            
            <div className="flex gap-2">
              <Button 
                label="Generate Token Now" 
                icon="pi pi-bolt" 
                className="p-button-lg font-bold px-8 h-16 shadow-lg animate-pulse" 
                onClick={() => formik.handleSubmit()} 
                loading={loading} 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Phone</span>
              <p className="font-bold text-gray-700">{patientFound.phone}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Gender</span>
              <p className="font-bold text-gray-700 uppercase">{patientFound.gender}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Age</span>
              <p className="font-bold text-gray-700">{patientFound.age} Years</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Blood Group</span>
              <p className="font-bold text-gray-700">{patientFound.blood_group || 'N/A'}</p>
            </div>
            <div className="md:col-span-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Registered Address</span>
              <p className="font-medium text-gray-600">{patientFound.address}</p>
            </div>
          </div>

          <div className="text-center pt-2">
            <Button label="Not your record? Search again" text onClick={() => { setPatientFound(null); formik.setFieldValue("patient_mrd", ""); }} />
          </div>
        </div>
      )}
    </div>
  );
}
