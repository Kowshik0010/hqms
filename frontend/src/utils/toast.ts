import { Toast } from "primereact/toast";
import { getErrorMessage } from "./common";

let toastRef: Toast | null = null;

export const setToastRef = (ref: Toast) => {
  toastRef = ref;
};

// 🔥 common style generator
const getToastStyle = (type: "success" | "error" | "warn" | "info") => {
  const base =
    "rounded-xl px-4 py-3 flex items-start gap-3 shadow-xl backdrop-blur animate-fade-in";

  const variants = {
    success: "bg-green-50/90 border-l-4 border-green-500 text-green-900",
    error: "bg-red-50/90 border-l-4 border-red-500 text-red-900",
    warn: "bg-yellow-50/90 border-l-4 border-yellow-500 text-yellow-900",
    info: "bg-blue-50/90 border-l-4 border-blue-500 text-blue-900",
  };

  return `${base} ${variants[type]}`;
};

// ✅ SUCCESS
export const showSuccess = (message: string) => {
  toastRef?.show({
    severity: "success",
    summary: "Success",
    detail: message,
    life: 4000,
    className: getToastStyle("success"),
    icon: "pi pi-check-circle text-green-500 text-lg",
  });
};

// ❌ ERROR
export const showError = (message: any) => {
  const msg = getErrorMessage(message);
  toastRef?.show({
    severity: "error",
    summary: "Error",
    detail: msg,
    life: 5000,
    className: getToastStyle("error"),
    icon: "pi pi-times-circle text-red-500 text-lg",
  });
};

// ⚠️ WARN
export const showWarn = (message: string) => {
  toastRef?.show({
    severity: "warn",
    summary: "Warning",
    detail: message,
    life: 3500,
    className: getToastStyle("warn"),
    icon: "pi pi-exclamation-triangle text-yellow-500 text-lg",
  });
};

// ℹ️ INFO
export const showInfo = (message: string) => {
  toastRef?.show({
    severity: "info",
    summary: "Info",
    detail: message,
    life: 3000,
    className: getToastStyle("info"),
    icon: "pi pi-info-circle text-blue-500 text-lg",
  });
};
