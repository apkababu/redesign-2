import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 20000,
  headers: { "X-SkillPulse": "1" },
});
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
