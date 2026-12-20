import { useFormik } from "formik";
import * as Yup from "yup";
import { Card } from "primereact/card";
import { Password } from "primereact/password";
import { Button } from "primereact/button";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { showSuccess, showError } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import { useLoader } from "../hooks/useLoader";

const ResetPassword = () => {
  const { post } = useApi();
  const { showLoader, hideLoader } = useLoader();
  const navigate = useNavigate();

  const userRaw = localStorage.getItem("user_profile");
  const user = userRaw ? JSON.parse(userRaw) : null;

  const formik = useFormik({
    initialValues: {
      password: "",
      confirmPassword: "",
    },
    validationSchema: Yup.object({
      password: Yup.string()
        .required("New password is required")
        .min(6, "Password must be at least 6 characters"),
      confirmPassword: Yup.string()
        .required("Please confirm your password")
        .oneOf([Yup.ref("password")], "Passwords must match"),
    }),
    onSubmit: async (values) => {
      try {
        showLoader();
        await post(ENDPOINTS.CHANGE_PASSWORD, {
          new_password: values.password,
        });
        
        // Update local storage MUST reset flag
        if (user) {
          user.must_reset_password = false;
          localStorage.setItem("user_profile", JSON.stringify(user));
        }

        showSuccess("Password updated successfully! Please login again.");
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_profile");
        navigate("/");
      } catch (err: any) {
        showError(err);
      } finally {
        hideLoader();
      }
    },
  });

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-6">
      <Card className="w-full max-w-md shadow-lg" title="Reset Your Password">
        <p className="text-gray-500 mb-6 text-sm">
          Since this is your first login or your password was reset by an admin, you must change it before proceeding.
        </p>
        
        <form onSubmit={formik.handleSubmit} className="flex flex-col gap-6">
          <div>
            <label className="block mb-2 font-medium text-gray-700">New Password</label>
            <Password
              name="password"
              value={formik.values.password}
              onChange={formik.handleChange}
              toggleMask
              className="w-full"
              inputClassName="w-full"
              pt={{
                input: { className: "w-full" }
              }}
            />
            {formik.touched.password && formik.errors.password && (
              <small className="text-red-500 block mt-1">{formik.errors.password}</small>
            )}
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Confirm New Password</label>
            <Password
              name="confirmPassword"
              value={formik.values.confirmPassword}
              onChange={formik.handleChange}
              toggleMask
              feedback={false}
              className="w-full"
              inputClassName="w-full"
              pt={{
                input: { className: "w-full" }
              }}
            />
            {formik.touched.confirmPassword && formik.errors.confirmPassword && (
              <small className="text-red-500 block mt-1">{formik.errors.confirmPassword}</small>
            )}
          </div>

          <Button type="submit" label="Update Password & Login" className="w-full h-12 text-lg font-bold shadow-md" />
        </form>
      </Card>
    </div>
  );
};

export default ResetPassword;
