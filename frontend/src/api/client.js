import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 20000,
  headers: { "X-SkillPulse": "1" },
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (
      error.response?.status === 401 &&
      !/^(\/api)?\/auth\/(login|signup|logout|me)/.test(url)
    ) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);

export default api;
export function errorMessage(error) {
  if (error.code === "ERR_NETWORK")
    return "Cannot reach the server. Check that the backend is running.";
  if (error.code === "ECONNABORTED")
    return "The request took too long. Please try again.";
  return (
    error.response?.data?.message || "Something went wrong. Please try again."
  );
}
