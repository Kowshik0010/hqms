import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }: any) => {
  const token = localStorage.getItem("access_token");

  if (!token) {
    return <Navigate to="/" replace />;
  }

  const userRaw = localStorage.getItem("user_profile");
  const user = userRaw ? JSON.parse(userRaw) : null;

  if (user?.must_reset_password) {
     return <Navigate to="/reset-password" replace />;
  }

  return children;
};

export default ProtectedRoute;
