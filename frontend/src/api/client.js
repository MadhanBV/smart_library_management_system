import axios from "axios";

const configuredBaseUrl =
  (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");
const apiBaseUrl = configuredBaseUrl.endsWith("/api")
  ? configuredBaseUrl
  : `${configuredBaseUrl}/api`;

const client = axios.create({
  baseURL: apiBaseUrl,
});

// Helper function to get session ID from localStorage
const getSessionId = () => localStorage.getItem("sessionId");

// Add sessionId to every request
client.interceptors.request.use((config) => {
  const sessionId = getSessionId();
  const method = String(config.method || "get").toLowerCase();

  if (sessionId && method !== "get") {
    config.data = {
      ...config.data,
      sessionId,
    };
  }
  return config;
});

// Authentication APIs
export const authApi = {
  login: (rollNumber, password) =>
    client.post("/login", { rollNumber, password }),
  logout: () => client.post("/logout", {}),
  verifySession: () => client.post("/verify-session", {}),
  getStudentInfo: (rollNumber) =>
    client.post("/get-student-info", { rollNumber }),
};

// Seat Management APIs
export const seatApi = {
  allocateSeat: (name, rollNumber, seatType, floor) =>
    client.post("/allocate-seat", { name, rollNumber, seatType, floor }),
  confirmSeat: (rollNumber) =>
    client.post("/confirm-seat", { rollNumber }),
  getDashboard: () =>
    client.get("/dashboard"),
  exitSeat: (rollNumber) =>
    client.post("/exit", { rollNumber }),
  health: () =>
    client.get("/health"),
};

export default client;