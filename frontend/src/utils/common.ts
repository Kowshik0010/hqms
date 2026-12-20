export const formatDate = (date: Date | null) => {
  if (!date) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const getErrorMessage = (err: any): string => {
  if (!err) return "Something went wrong";
  if (typeof err === "string") return err;

  // Handle Axios/API error structure
  const responseData = err.response?.data;
  
  if (responseData) {
    // 1. FastAPI / Pydantic validation errors (the "blank screen" culprit)
    if (responseData.detail && Array.isArray(responseData.detail)) {
      return responseData.detail
        .map((d: any) => {
          const field = d.loc && d.loc.length > 1 ? d.loc[d.loc.length - 1] : "";
          return field ? `${field}: ${d.msg}` : d.msg;
        })
        .join(", ");
    }

    // 2. Direct string detail
    if (typeof responseData.detail === "string") return responseData.detail;

    // 3. Custom message field
    if (responseData.message && typeof responseData.message === "string") return responseData.message;
  }

  // Fallback to generic error message
  return err.message || "An unexpected error occurred";
};
