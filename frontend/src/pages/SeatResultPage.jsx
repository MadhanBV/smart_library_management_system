import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { seatApi } from "../api/client";
import Button from "../components/Button";
import Alert from "../components/Alert";

export default function SeatResultPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const seat = JSON.parse(localStorage.getItem("allocatedSeat") || "null");
  const studentInfo = JSON.parse(localStorage.getItem("studentInfo") || "{}");

  if (!seat) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
        <header className="border-b border-slate-200 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-4">
            <button
              onClick={() => navigate("/")}
              className="rounded-lg p-2 transition hover:bg-primary-50"
            >
              <svg className="h-6 w-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Seat Result</h1>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-soft">
            <Alert
              message="No seat allocation was found. Please allocate a seat first."
              type="warning"
            />
            <Button onClick={() => navigate("/enter")} className="mt-6 w-full">
              Go Back to Seat Selection
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const handleConfirmEntry = async () => {
    setError("");
    setLoading(true);

    try {
      const response = await seatApi.confirmSeat(studentInfo.rollNumber);

      if (response.data.success) {
        localStorage.removeItem("allocatedSeat");
        navigate("/");
      } else {
        setError(response.data.message || "Failed to confirm seat");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Connection error");
      console.error("Confirm seat error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-4">
          <button
            onClick={() => navigate("/enter")}
            className="rounded-lg p-2 transition hover:bg-primary-50"
          >
            <svg className="h-6 w-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
              PRESIDENCY UNIVERSITY
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Seat Allocated</h1>
            <p className="text-sm text-slate-600">Confirm entry to your assigned seat</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <div className="bg-gradient-to-r from-primary-600 to-accent-600 px-8 py-12 text-center text-white">
            <div className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-white/20">
              <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="mb-2 text-3xl font-bold tracking-tight">Seat Assigned</h2>
            <p>Your seat has been allocated successfully.</p>
          </div>

          <div className="p-8">
            {error ? <Alert message={error} type="error" className="mb-6" /> : null}

            <div className="mb-8 grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-primary-100 bg-primary-50 p-4 text-center">
                <p className="mb-1 text-sm font-semibold text-slate-600">Seat ID</p>
                <p className="text-2xl font-bold text-primary-700">{seat.seatId}</p>
              </div>
              <div className="rounded-xl border border-accent-100 bg-accent-50 p-4 text-center">
                <p className="mb-1 text-sm font-semibold text-slate-600">Floor</p>
                <p className="text-lg font-bold capitalize text-accent-700">
                  {seat.floor === "ground" ? "Ground" : "First"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="mb-1 text-sm font-semibold text-slate-600">Type</p>
                <p className="text-lg font-bold capitalize text-slate-700">
                  {seat.type === "charging" ? "Charging" : "Standard"}
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-lg bg-slate-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-600">
                Your Information
              </p>
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Name:</span>{" "}
                  {studentInfo.name || "Not set"}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Roll Number:</span>{" "}
                  {studentInfo.rollNumber}
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm text-amber-800">
                <span className="font-semibold">Important:</span> Please confirm entry within
                2 minutes or your seat will be released.
              </p>
            </div>

            <div className="space-y-3">
              <Button onClick={handleConfirmEntry} disabled={loading} className="w-full">
                {loading ? "Confirming..." : "Confirm & Check In"}
              </Button>
              <Button
                onClick={() => navigate("/enter")}
                variant="outline"
                disabled={loading}
                className="w-full"
              >
                Change Seat Selection
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
