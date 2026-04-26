import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import Button from "../components/Button";
import CardContainer from "../components/CardContainer";
import Input from "../components/Input";
import client from "../api/client";

export default function RegistrationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const floor = location.state?.floor;
  const seatType = location.state?.seatType;

  const handleGetSeat = async () => {
    if (!name.trim() || !studentId.trim()) {
      setError("Please enter both name and student ID.");
      return;
    }

    if (!floor || !seatType) {
      setError("Please start from the seat preference page.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await client.post("/allocate-seat", {
        name: name.trim(),
        studentId: studentId.trim(),
        floor,
        seatType,
      });

      navigate("/seat-result", {
        state: {
          name: name.trim(),
          studentId: studentId.trim(),
          seat: response.data.seat,
        },
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Seat allocation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CardContainer 
      title="Student Registration" 
      description="Enter your details to reserve a matching seat"
    >
      <div className="space-y-6">
        {/* Selected Preferences Summary */}
        <div className="bg-gradient-to-r from-primary-50 to-accent-50 rounded-lg p-4 border border-primary-100">
          <p className="text-xs text-slate-600 font-medium mb-2">Your Selection:</p>
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-slate-500">Floor:</span>
              <p className="font-semibold text-primary-900 capitalize">
                {floor === "ground" ? "Ground Floor" : "First Floor"}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Seat Type:</span>
              <p className="font-semibold text-primary-900 capitalize">
                {seatType === "computer"
                  ? "Computer Station"
                  : seatType === "charging"
                  ? "Charging Station"
                  : "Standard Seat"}
              </p>
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          <Input
            label="Full Name"
            placeholder="Enter your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <Input
            label="Student ID"
            placeholder="e.g., STU001234"
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            required
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex gap-2 p-4 rounded-lg bg-red-50 border border-red-200">
            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button 
            variant="primary" 
            onClick={handleGetSeat} 
            disabled={loading}
            className="flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m5.506 0C15.751 20.569 12.606 22 9 22s-6.75-1.431-8.753-3.429M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {loading ? "Finding Seat..." : "Find & Reserve Seat"}
          </Button>

          <Button 
            variant="secondary"
            size="sm"
            onClick={() => navigate("/enter")}
            className="text-sm"
          >
            ← Change Preferences
          </Button>
        </div>
      </div>
    </CardContainer>
  );
}