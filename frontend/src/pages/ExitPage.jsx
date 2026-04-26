import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { seatApi } from "../api/client";
import Button from "../components/Button";
import Alert from "../components/Alert";

export default function ExitPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleExit = async () => {
    setError("");
    setLoading(true);

    try {
      const studentInfo = JSON.parse(localStorage.getItem("studentInfo") || "{}");
      const response = await seatApi.exitSeat(studentInfo.rollNumber);

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/");
        }, 2000);
      } else {
        setError(response.data.message || "Failed to exit library");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Connection error");
      console.error("Exit error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
              PRESIDENCY UNIVERSITY
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Exit Library</h1>
            <p className="text-sm text-slate-600">Release your current seat</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-soft">
          {!success ? (
            <>
              <div className="mb-8 text-center">
                <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                  <svg className="h-8 w-8 text-primary-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2m14-4V7a2 2 0 00-2-2H7a2 2 0 00-2 2v2" />
                  </svg>
                </div>
                <h2 className="mb-2 text-2xl font-bold tracking-tight text-slate-900">
                  Exit Library?
                </h2>
                <p className="text-slate-600">
                  Confirm that you are leaving the library. Your seat will be released and
                  made available for other students.
                </p>
              </div>

              {error ? <Alert message={error} type="error" className="mb-6" /> : null}

              <div className="space-y-4">
                <Button
                  onClick={handleExit}
                  disabled={loading}
                  variant="primary"
                  className="w-full"
                >
                  {loading ? "Processing..." : "Yes, Exit Now"}
                </Button>
                <Button
                  onClick={() => navigate("/")}
                  variant="outline"
                  disabled={loading}
                  className="w-full"
                >
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center">
              <div className="mb-4 inline-flex h-16 w-16 animate-bounce items-center justify-center rounded-full bg-primary-100">
                <svg className="h-8 w-8 text-primary-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="mb-2 text-2xl font-bold tracking-tight text-slate-900">
                Seat Released
              </h2>
              <p className="mb-2 text-slate-600">Your seat has been released successfully.</p>
              <p className="text-sm text-slate-500">Redirecting to home...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
