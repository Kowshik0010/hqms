import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { classNames } from "primereact/utils";
import { Button } from "primereact/button";
import { Divider } from "primereact/divider";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);

  const userRaw = localStorage.getItem("user_profile");
  const user = userRaw
    ? JSON.parse(userRaw)
    : { name: "Doctor", role: "doctor" };

  const menuGroups = [
    {
      title: "Main",
      items: [
        {
          label: "Command Center",
          icon: "pi pi-home",
          path: "/dashboard",
          roles: ["admin", "doctor", "nurse", "receptionist", "cashier"],
        },
        {
          label: "Analytics",
          icon: "pi pi-chart-bar",
          path: "/analytics",
          roles: ["admin", "doctor"],
        },
        {
          label: "Add Visit",
          icon: "pi pi-calendar-plus",
          path: "/add-visit",
          roles: ["admin", "receptionist"],
        },
        {
          label: "Queue",
          icon: "pi pi-list",
          path: "/queue",
          roles: [
            "admin",
            "doctor",
            "nurse",
            "receptionist",
            "cashier",
            "pharmacist",
          ],
        },
        {
          label: "Patient Journey",
          icon: "pi pi-map",
          path: "/patient-journey",
          roles: ["admin", "doctor", "nurse", "receptionist"],
        },
      ],
    },
    {
      title: "Others",
      items: [
        {
          label: "Add User",
          icon: "pi pi-user-plus",
          path: "/add-user",
          roles: ["admin"],
        },
        {
          label: "Users",
          icon: "pi pi-users",
          path: "/user-list",
          roles: ["admin"],
        },
        {
          label: "Add Patient",
          icon: "pi pi-user-plus",
          path: "/add-patient",
          roles: ["admin", "receptionist"],
        },
        {
          label: "Patients",
          icon: "pi pi-users",
          path: "/patient-list",
          roles: ["admin", "receptionist"],
        },
      ],
    },
  ];

  // Filter menus based on role
  const filteredGroups = menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.roles.includes(user.role?.toLowerCase()),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div
      className={classNames(
        "flex flex-col justify-between h-full rounded-2xl",
        "bg-white/70 backdrop-blur-xl border border-white/30 shadow-xl",
        "transition-all duration-300",
        collapsed ? "w-20 p-2" : "w-64 p-3",
      )}
    >
      {/* TOP */}
      <div>
        {/* HEADER */}
        <div
          className={
            !collapsed
              ? "flex items-center justify-between mb-4"
              : "flex items-center justify-center mb-4"
          }
        >
          {!collapsed && (
            <div>
              <h2 className="text-lg font-semibold text-primary">
                Lifeline Care
              </h2>
              <p className="text-xs text-gray-500">
                Hospital Management System
              </p>
            </div>
          )}

          <Button
            onClick={() => setCollapsed(!collapsed)}
            className="w-10 h-10 flex items-center justify-center rounded-lg border hover:bg-secondary transition-all"
          >
            <i className="pi pi-angle-double-right text-white"></i>
          </Button>
        </div>
        <Divider />

        {/* MENU */}
        <div className="space-y-1">
          {filteredGroups.map((group) => (
            <div key={group.title}>
              {/* ITEMS */}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = location.pathname.startsWith(item.path);

                  return (
                    <div
                      key={item.label}
                      onClick={() => navigate(item.path)}
                      title={collapsed ? item.label : ""}
                      className={classNames(
                        "flex items-center rounded-xl cursor-pointer transition-all",
                        collapsed ? "justify-center" : "gap-1 px-1",
                        "h-9",

                        active
                          ? "bg-primary text-white shadow"
                          : "text-gray-600 hover:bg-primary/10 hover:text-primary",
                      )}
                    >
                      {/* ICON */}
                      <div className="flex items-center justify-center w-8 h-8">
                        <i className={`${item.icon} text-base`} />
                      </div>

                      {/* LABEL */}
                      {!collapsed && (
                        <span className="text-[13px] font-medium">
                          {item.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM */}
      <div className="space-y-3">
        <Divider />
        {/* USER */}
        <div
          className={classNames(
            "flex items-center gap-3",
            collapsed && "justify-center",
          )}
        >
          <div
            className={classNames(
              "rounded-full bg-primary/10 flex items-center justify-center text-primary font-black",
              collapsed ? "w-8 h-8 text-xs" : "w-10 h-10 text-lg",
            )}
          >
            {user.full_name?.charAt(0) || "U"}
          </div>

          {!collapsed && (
            <div>
              <p className="text-sm font-medium truncate w-32">
                {user.full_name}
              </p>
              <p className="text-[10px] text-gray-400 uppercase font-black">
                {user.role}
              </p>
            </div>
          )}
        </div>

        {/* LOGOUT */}
        <div
          onClick={() => {
            localStorage.removeItem("access_token");
            localStorage.removeItem("user_profile");
            navigate("/");
          }}
          className="flex items-center justify-center gap-3 h-10 rounded-lg text-red-500 hover:bg-red-100 cursor-pointer"
        >
          <i className="pi pi-sign-out text-lg" />
          {!collapsed && <span>Logout</span>}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
