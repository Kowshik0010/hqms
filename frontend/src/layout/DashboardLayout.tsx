import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

const DashboardLayout = () => {
  return (
    <div className="h-screen bg-gradient-to-br from-blue-50 to-gray-100 p-3">
      <div className="flex h-full gap-3">
        {/* SIDEBAR */}
        <Sidebar />

        {/* CONTENT */}
        <div className="flex-1 rounded-2xl bg-white/60 backdrop-blur-xl border border-white/30 shadow-xl p-5 overflow-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
