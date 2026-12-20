import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Button } from "primereact/button";
import { Card } from "primereact/card";

import { useFormik } from "formik";
import * as Yup from "yup";
import { useNavigate } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { showSuccess, showError } from "../utils/toast";
import { useLoader } from "../hooks/useLoader";
import { Divider } from "primereact/divider";
const BannerImage = "/Banner.png";
const LogoImage = "/Logo.png";

export default function Login() {
  const navigate = useNavigate();
  const { post, get, errorMessage } = useApi();
  const { showLoader, hideLoader } = useLoader();

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: Yup.object({
      email: Yup.string().required("Username is required"),
      password: Yup.string().required("Password is required"),
    }),
    onSubmit: async (values) => {
      try {
        showLoader();
        const response = await post(ENDPOINTS.LOGIN, values);
        if (response.data && response.data.access_token) {
          localStorage.setItem("access_token", response.data.access_token);
        } else {
          localStorage.setItem("access_token", response.access_token);
        }

        // Fetch User Profile for RBAC
        const profileRes = await get(ENDPOINTS.GET_ME);
        const profile = profileRes?.data || profileRes;
        localStorage.setItem("user_profile", JSON.stringify(profile));

        showSuccess(response.message);

        if (profile.must_reset_password) {
          navigate("/reset-password");
        } else {
          navigate("/dashboard");
        }
      } catch (err: any) {
        console.error("Login Error:", err?.response?.data);
        const message = err.response?.data?.message || errorMessage;
        showError(message);
      } finally {
        hideLoader();
      }
    },
  });
  const cardHeader = (
    <div className="text-center mb-4">
      <img
        src={LogoImage}
        alt="Logo"
        className="w-full h-28 object-contain mx-auto mb-2"
      />
      {/* <h2 className="text-2xl font-bold text-primary">
        Lifeline Care Hospital
      </h2> */}
    </div>
  );

  return (
    <div className="relative h-screen w-screen flex items-center justify-end overflow-hidden pr-6 md:pr-16 lg:pr-24">
      {/* FULL SCREEN BANNER BACKGROUND */}
      <div className="absolute inset-0 w-full h-full">
        <img
          src={BannerImage}
          alt="Hospital"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-950/40"></div>
      </div>

      {/* RIGHT-ALIGNED LOGIN CARD OVERLAY */}
      <div className="relative z-10 w-full max-w-md px-4">
        <Card
          className="w-full shadow-2xl bg-white/95 border border-white/20 p-4 rounded-3xl"
          header={cardHeader}
        >
          <form onSubmit={formik.handleSubmit} className="flex flex-col gap-4">
            {/* Username */}
            <div>
              <label className="block mb-1 text-sm font-semibold text-gray-700">
                Username or Email
              </label>
              <InputText
                name="email"
                value={formik.values.email}
                onChange={formik.handleChange}
                className={`w-full ${
                  formik.touched.email && formik.errors.email ? "p-invalid" : ""
                }`}
              />
              {formik.touched.email && formik.errors.email && (
                <span className="error-text text-xs text-red-500 mt-1 block">
                  {formik.errors.email}
                </span>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block mb-1 text-sm font-semibold text-gray-700">
                Password
              </label>
              <Password
                name="password"
                value={formik.values.password}
                onChange={formik.handleChange}
                feedback={false}
                toggleMask
                inputClassName={`w-full ${
                  formik.touched.password && formik.errors.password
                    ? "p-invalid"
                    : ""
                }`}
                className="w-full"
              />
              {formik.touched.password && formik.errors.password && (
                <span className="error-text text-xs text-red-500 mt-1 block">
                  {formik.errors.password}
                </span>
              )}
            </div>

            {/* Button */}
            <Button
              type="submit"
              label="Login"
              className="w-full mt-2 font-bold text-sm h-12 shadow-md rounded-xl"
            />

            <div className="text-center mt-2">
              <Divider align="center">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  Patient Portal
                </span>
              </Divider>
              <Button
                type="button"
                label="Book Online Token"
                icon="pi pi-bolt"
                className="p-button-outlined p-button-secondary w-full border-2 font-bold h-12 rounded-xl"
                onClick={() => navigate("/online-token")}
              />
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
