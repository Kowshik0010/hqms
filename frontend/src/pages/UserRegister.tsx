import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";

import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { InputTextarea } from "primereact/inputtextarea";
import { Chips } from "primereact/chips";
import { Message } from "primereact/message";

import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { useLoader } from "../hooks/useLoader";
import { useNavigate, useLocation } from "react-router-dom";
import { showSuccess, showError } from "../utils/toast";
import {
  SPECIALIZATION_OPTIONS,
  DEGREE_OPTIONS,
  DESIGNATION_OPTIONS,
  BLOOD_GROUP_OPTIONS,
} from "../utils/LOV";

const UserRegister = () => {
  const [roles, setRoles] = useState<{ label: string; value: string }[]>([]);
  const [departments, setDepartments] = useState<
    { label: string; value: string }[]
  >([]);
  const [isViewMode, setIsViewMode] = useState(false);

  const { get, post } = useApi();
  const { showLoader, hideLoader } = useLoader();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchLOV = async () => {
      try {
        const res = await get(`${ENDPOINTS.COMMON_LOV}/roles`);
        setRoles(res.data.map((r: any) => ({ label: r.name, value: r.id })));

        const deptRes = await get(`${ENDPOINTS.COMMON_LOV}/departments`);
        setDepartments(
          deptRes.data.map((d: any) => ({ label: d.name, value: d.id })),
        );
      } catch (error) {
        console.error("Error fetching LOV:", error);
      }
    };

    const state = location.state as any;
    if (state?.user) {
      setIsViewMode(true);
      const userData = state.user;
      console.log("User Data for View/Edit:", userData);

      const wHours = userData.working_hours?.shift || "";
      const bHours = userData.break_hours?.timing || "";

      formik.setValues({
        full_name: userData.full_name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        alternative_phone: userData.alternative_phone || "",
        emergency_contact: userData.emergency_contact || "",
        registration_number: userData.registration_number || "",
        working_hours_str: wHours,
        break_hours_str: bHours,
        skills: userData.skills || [],
        password: "",
        role_id: userData.role.id || "",
        department_id: userData.department.id || "",
        is_active: userData.is_active !== undefined ? userData.is_active : true,
        blood_group: userData.blood_group || "",
        aadhaar_number: userData.aadhaar_number || "",
        date_of_birth: userData.date_of_birth
          ? new Date(userData.date_of_birth)
          : (null as any),
        gender: userData.gender || "",
        address: userData.address || "",
        date_of_joining: userData.date_of_joining
          ? new Date(userData.date_of_joining)
          : (null as any),
        designation: userData.designation || "",
        degree: userData.degree || "",
        specialization: userData.specialization || "",
        license_number: userData.license_number || "",
      });
    }

    fetchLOV();
  }, [location.state]);

  const formatDate = (date: Date | null) => {
    if (!date) return null;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const formik = useFormik({
    initialValues: {
      full_name: "",
      email: "",
      phone: "",
      alternative_phone: "",
      emergency_contact: "",
      registration_number: "",
      working_hours_str: "",
      break_hours_str: "",
      skills: [],
      password: "",
      role_id: "",
      department_id: "",
      is_active: true,
      blood_group: "",
      aadhaar_number: "",
      date_of_birth: null,
      gender: "",
      address: "",
      date_of_joining: null,
      designation: "",
      degree: "",
      specialization: "",
      license_number: "",
    },

    validationSchema: Yup.object({
      full_name: Yup.string().required("Full name is required"),
      email: Yup.string().email("Invalid email").required("Email is required"),
      password: Yup.string()
        .required("Password is required")
        .min(6, "Password must be at least 6 characters"),
      role_id: Yup.string().required("Role is required"),
      date_of_birth: Yup.date()
        .nullable()
        .required("Date of birth is required")
        .max(new Date(), "Date of birth cannot be in the future"),
      phone: Yup.string()
        .matches(/^[0-9]{10}$/, "Phone must be 10 digits")
        .required("Phone number is required"),
      aadhaar_number: Yup.string()
        .matches(/^[0-9]{12}$/, "Aadhaar must be 12 digits")
        .required("Aadhaar number is required"),
      gender: Yup.string().required("Gender is required"),
      blood_group: Yup.string().required("Blood group is required"),
      degree: Yup.string().required("Degree is required"),
      specialization: Yup.string().required("Specialization is required"),
      designation: Yup.string().required("Designation is required"),
      date_of_joining: Yup.date().required("Date of joining is required"),
    }),

    onSubmit: async (values) => {
      try {
        const payload: any = {
          ...values,
          working_hours: { shift: values.working_hours_str },
          break_hours: { timing: values.break_hours_str },
          date_of_birth: formatDate(values.date_of_birth),
          date_of_joining: formatDate(values.date_of_joining),
        };
        delete payload.working_hours_str;
        delete payload.break_hours_str;

        showLoader();
        const response = await post(ENDPOINTS.REGISTER_USER, payload);
        showSuccess(response.message);
        navigate("/user-list");
      } catch (err: any) {
        console.error("Registration Error:", err);
        showError(err);
      } finally {
        hideLoader();
      }
    },
  });

  const isFieldInvalid = (name: string) =>
    !!(
      formik.touched[name as keyof typeof formik.values] &&
      formik.errors[name as keyof typeof formik.values]
    );

  const getFieldError = (name: string) =>
    isFieldInvalid(name)
      ? (formik.errors[name as keyof typeof formik.values] as string)
      : "";

  const getInputClass = (name: string) =>
    `w-full ${isFieldInvalid(name) ? "p-invalid" : ""}`;

  return (
    <div className="p-5">
      <h2 className="text-xl font-semibold mb-4">
        {isViewMode ? "View User Details" : "Registration"}
      </h2>

      <form onSubmit={formik.handleSubmit} className="space-y-6">
        <Message
          content="Basic Details"
          className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl my-3"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
          {/* FULL NAME */}

          <div>
            <label className="required">Full Name</label>
            <InputText
              name="full_name"
              value={formik.values.full_name}
              onChange={formik.handleChange}
              className={getInputClass("full_name") + " w-full"}
              disabled={isViewMode}
            />
            {getFieldError("full_name") && (
              <small className="error-text">{getFieldError("full_name")}</small>
            )}
          </div>
          {/* EMAIL */}
          <div>
            <label className="required">Email</label>
            <InputText
              name="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              className={getInputClass("email") + " w-full"}
              disabled={isViewMode}
            />
            {getFieldError("email") && (
              <small className="error-text">{getFieldError("email")}</small>
            )}
          </div>
          {/* DOB */}
          <div>
            <label className="required">Date of Birth</label>

            <div className="relative w-full">
              <Calendar
                value={formik.values.date_of_birth}
                dateFormat="dd/mm/yy"
                maxDate={new Date()}
                onChange={(e) => formik.setFieldValue("date_of_birth", e.value)}
                className={getInputClass("date_of_birth")}
                inputClassName={
                  isFieldInvalid("date_of_birth") ? "p-invalid" : ""
                }
                disabled={isViewMode}
              />
              <i className="pi pi-calendar absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[14px] pointer-events-none" />
            </div>

            {getFieldError("date_of_birth") && (
              <small className="error-text">
                {getFieldError("date_of_birth")}
              </small>
            )}
          </div>
          {/* GENDER */}
          <div>
            <label className="required">Gender</label>
            <Dropdown
              options={[
                { label: "Male", value: "male" },
                { label: "Female", value: "female" },
              ]}
              value={formik.values.gender}
              onChange={(e) => formik.setFieldValue("gender", e.value)}
              className={isFieldInvalid("gender") ? "p-invalid" : ""}
              disabled={isViewMode}
            />
            {getFieldError("gender") && (
              <small className="error-text">{getFieldError("gender")}</small>
            )}
          </div>
          {/* PHONE */}
          <div>
            <label className="required">Phone</label>
            <InputText
              name="phone"
              keyfilter="num"
              value={formik.values.phone}
              onChange={formik.handleChange}
              className={
                isFieldInvalid("phone") ? "p-invalid w-full" : "w-full"
              }
              disabled={isViewMode}
            />
            {getFieldError("phone") && (
              <small className="error-text">{getFieldError("phone")}</small>
            )}
          </div>
          {/* ALTERNATIVE PHONE */}
          <div>
            <label>Alternative Phone</label>
            <InputText
              name="alternative_phone"
              keyfilter="num"
              value={formik.values.alternative_phone}
              onChange={formik.handleChange}
              className="w-full"
              disabled={isViewMode}
            />
          </div>
          {/* EMERGENCY CONTACT */}
          <div>
            <label>Emergency Contact</label>
            <InputText
              name="emergency_contact"
              keyfilter="num"
              value={formik.values.emergency_contact}
              onChange={formik.handleChange}
              className="w-full"
              disabled={isViewMode}
            />
          </div>
          {/* BLOOD GROUP */}
          <div>
            <label className="required">Blood Group</label>
            <Dropdown
              options={BLOOD_GROUP_OPTIONS}
              value={formik.values.blood_group}
              onChange={(e) => formik.setFieldValue("blood_group", e.value)}
              className={isFieldInvalid("blood_group") ? "p-invalid" : ""}
              disabled={isViewMode}
            />
            {getFieldError("blood_group") && (
              <small className="error-text">
                {getFieldError("blood_group")}
              </small>
            )}
          </div>
          {/* AADHAAR */}
          <div>
            <label className="required">Aadhaar</label>
            <InputText
              name="aadhaar_number"
              keyfilter="num"
              value={formik.values.aadhaar_number}
              onChange={formik.handleChange}
              className={getInputClass("aadhaar_number")}
              disabled={isViewMode}
            />
            {getFieldError("aadhaar_number") && (
              <small className="error-text">
                {getFieldError("aadhaar_number")}
              </small>
            )}
          </div>
          {/* PASSWORD */}
          {!isViewMode && (
            <div>
              <label className="required">Password</label>
              <InputText
                type="password"
                name="password"
                value={formik.values.password}
                onChange={formik.handleChange}
                className={getInputClass("password")}
                disabled={isViewMode}
              />
              {getFieldError("password") && (
                <small className="error-text">
                  {getFieldError("password")}
                </small>
              )}
            </div>
          )}
          <div className="col-span-1 md:col-span-3">
            {/* ADDRESS */}
            <div>
              <label>Address</label>
              <InputTextarea
                name="address"
                value={formik.values.address}
                onChange={formik.handleChange}
                className="w-full text-sm font-medium"
                rows={3}
                disabled={isViewMode}
              />
            </div>
          </div>
        </div>

        <Message
          content="Professional Details"
          className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl my-3"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
          {/* ROLE */}
          <div>
            <label className="required">Role</label>
            <Dropdown
              value={formik.values.role_id}
              options={roles}
              onChange={(e) => formik.setFieldValue("role_id", e.value)}
              placeholder="Select Role"
              className={getInputClass("role_id")}
              disabled={isViewMode}
            />
            {getFieldError("role_id") && (
              <small className="error-text">{getFieldError("role_id")}</small>
            )}
          </div>
          {/* DEPARTMENT */}
          <div>
            <label>Department</label>
            <Dropdown
              value={formik.values.department_id}
              options={departments}
              onChange={(e) => formik.setFieldValue("department_id", e.value)}
              placeholder="Select Department"
              className="w-full"
              disabled={isViewMode}
            />
          </div>
          {/* DESIGNATION */}
          <div>
            <label className="required">Designation</label>
            <Dropdown
              options={DESIGNATION_OPTIONS}
              filter
              name="designation"
              value={formik.values.designation}
              onChange={formik.handleChange}
              className={getInputClass("designation")}
              disabled={isViewMode}
            />
            {getFieldError("designation") && (
              <small className="error-text">
                {getFieldError("designation")}
              </small>
            )}
          </div>
          {/* DEGREE */}
          <div>
            <label className="required">Degree</label>
            <Dropdown
              options={DEGREE_OPTIONS}
              name="degree"
              filter
              value={formik.values.degree}
              onChange={formik.handleChange}
              className={getInputClass("degree")}
              disabled={isViewMode}
            />
            {getFieldError("degree") && (
              <small className="error-text">{getFieldError("degree")}</small>
            )}
          </div>
          {/* SPECIALIZATION */}
          <div>
            <label className="required">Specialization</label>
            <Dropdown
              options={SPECIALIZATION_OPTIONS}
              filter
              name="specialization"
              value={formik.values.specialization}
              onChange={formik.handleChange}
              className={getInputClass("specialization")}
              disabled={isViewMode}
            />
            {getFieldError("specialization") && (
              <small className="error-text">
                {getFieldError("specialization")}
              </small>
            )}
          </div>
          {/* LICENSE NO */}
          <div>
            <label>License Number</label>
            <InputText
              name="license_number"
              value={formik.values.license_number}
              onChange={formik.handleChange}
              disabled={isViewMode}
            />
          </div>
          {/* REGISTRATION NUMBER */}
          <div>
            <label>Medical Registration No.</label>
            <InputText
              name="registration_number"
              value={formik.values.registration_number}
              onChange={formik.handleChange}
              className="w-full"
              disabled={isViewMode}
            />
          </div>
          {/* DOJ */}
          <div>
            <label className="required">Date of Joining</label>

            <div className="relative w-full">
              <Calendar
                value={formik.values.date_of_joining}
                dateFormat="dd/mm/yy"
                onChange={(e) =>
                  formik.setFieldValue("date_of_joining", e.value)
                }
                className={getInputClass("date_of_joining")}
                inputClassName={
                  isFieldInvalid("date_of_joining") ? "input-error" : ""
                }
                disabled={isViewMode}
              />
              <i className="pi pi-calendar absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[14px] pointer-events-none" />
            </div>

            {getFieldError("date_of_joining") && (
              <small className="error-text">
                {getFieldError("date_of_joining")}
              </small>
            )}
          </div>
        </div>

        <Message
          content="Working Configuration and Skills"
          className="w-full justify-start border-l-[6px] border-primary text-primary bg-primary/5 rounded-xl my-3"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
          {/* WORKING HOURS */}
          <div>
            <label>Working Hours (Shift)</label>
            <InputText
              name="working_hours_str"
              value={formik.values.working_hours_str}
              onChange={formik.handleChange}
              className="w-full"
              placeholder="e.g. 9AM-5PM"
              disabled={isViewMode}
            />
          </div>
          {/* BREAK HOURS */}
          <div>
            <label>Break Hours (Timing)</label>
            <InputText
              name="break_hours_str"
              value={formik.values.break_hours_str}
              onChange={formik.handleChange}
              className="w-full"
              placeholder="e.g. 1PM-2PM"
              disabled={isViewMode}
            />
          </div>
          <div className="col-span-1 md:col-span-3">
            {/* SKILLS */}
            <div className="col-span-1 md:col-span-2">
              <label>
                Skills <small>(Press Enter to add)</small>
              </label>
              <div className="p-fluid">
                <Chips
                  name="skills"
                  value={formik.values.skills}
                  onChange={(e) => formik.setFieldValue("skills", e.value)}
                  className="w-full text-sm"
                  disabled={isViewMode}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SUBMIT */}
        <div className="col-span-3 flex items-center justify-end gap-3 mt-4">
          <Button
            type="button"
            label={isViewMode ? "Back" : "Cancel"}
            className="!bg-gray-200 !text-gray-700 hover:!bg-gray-200 border border-gray-200"
            onClick={() => navigate("/user-list")}
          />
          {!isViewMode && <Button type="submit" label="Add User" />}
        </div>
      </form>
    </div>
  );
};

export default UserRegister;
