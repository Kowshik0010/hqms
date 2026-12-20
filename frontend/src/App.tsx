import { Toast } from "primereact/toast";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginForm from "./components/LoginForm";

import { useEffect, useRef } from "react";
import { setToastRef } from "./utils/toast";
import { LoaderProvider } from "./context/loaderProvider";

import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import UserRegister from "./pages/UserRegister";
import UserList from "./pages/UserList";
import PatientRegister from "./pages/PatientRegister";
import PatientList from "./pages/PatientList";
import AddVisit from "./pages/AddVisit";
import AddVitals from "./pages/AddVitals";
import QueueList from "./pages/QueueList";
import PatientJourney from "./pages/PatientJourney";
import PublicToken from "./pages/PublicToken";
import ResetPassword from "./pages/ResetPassword";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import DoctorWorkbench from "./pages/DoctorWorkbench";

function App() {
  const toast = useRef<Toast>(null);

  useEffect(() => {
    if (toast.current) {
      setToastRef(toast.current);
    }
  }, []);

  return (
    <>
      <Toast ref={toast} position="top-right" />
      <LoaderProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LoginForm />} />
            <Route path="/online-token" element={<PublicToken />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="add-user"
                element={
                  <ProtectedRoute>
                    <UserRegister />
                  </ProtectedRoute>
                }
              />
              <Route
                path="user-list"
                element={
                  <ProtectedRoute>
                    <UserList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="add-user"
                element={
                  <ProtectedRoute>
                    <UserRegister />
                  </ProtectedRoute>
                }
              />
              <Route
                path="add-patient"
                element={
                  <ProtectedRoute>
                    <PatientRegister />
                  </ProtectedRoute>
                }
              />
              <Route
                path="patient-list"
                element={
                  <ProtectedRoute>
                    <PatientList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="add-visit"
                element={
                  <ProtectedRoute>
                    <AddVisit />
                  </ProtectedRoute>
                }
              />
              <Route
                path="add-vitals"
                element={
                  <ProtectedRoute>
                    <AddVitals />
                  </ProtectedRoute>
                }
              />
              <Route
                path="queue/:deptId?"
                element={
                  <ProtectedRoute>
                    <QueueList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="patient-journey"
                element={
                  <ProtectedRoute>
                    <PatientJourney />
                  </ProtectedRoute>
                }
              />
              <Route
                path="queue/:dept_id/workbench/:visit_id"
                element={
                  <ProtectedRoute>
                    <DoctorWorkbench />
                  </ProtectedRoute>
                }
              />
              <Route
                path="analytics"
                element={
                  <ProtectedRoute>
                    <AnalyticsDashboard />
                  </ProtectedRoute>
                }
              />

            </Route>
          </Routes>
        </BrowserRouter>
      </LoaderProvider>
    </>
  );
}

export default App;
