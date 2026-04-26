import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import QRScannerPage from "./pages/QRScannerPage";
import EnterPage from "./pages/EnterPage";
import RegistrationPage from "./pages/RegistrationPage";
import SeatResultPage from "./pages/SeatResultPage";
import DashboardPage from "./pages/DashboardPage";
import ExitPage from "./pages/ExitPage";

// Protected route component
function ProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    const sessionId = localStorage.getItem("sessionId");
    setIsAuthenticated(!!sessionId);
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scan"
        element={
          <ProtectedRoute>
            <QRScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/enter"
        element={
          <ProtectedRoute>
            <EnterPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/register"
        element={
          <ProtectedRoute>
            <RegistrationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seat-result"
        element={
          <ProtectedRoute>
            <SeatResultPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exit"
        element={
          <ProtectedRoute>
            <ExitPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}