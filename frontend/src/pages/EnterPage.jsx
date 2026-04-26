import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { seatApi } from "../api/client";
import Button from "../components/Button";
import Alert from "../components/Alert";

/* -------------------------------------------------------
   CONSTANTS
------------------------------------------------------- */
const FLOOR_OPTIONS = [
  {
    value: "ground",
    label: "Ground Floor",
    sub: "Street level - Main entrance",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M3 12l9-9 9 9M5 10v9a1 1 0 0 0 1 1h4v-5h4v5h4a1 1 0 0 0 1-1v-9"
        />
      </svg>
    ),
  },
  {
    value: "first",
    label: "First Floor",
    sub: "Upper level - Quieter zone",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5"
        />
      </svg>
    ),
  },
];

const SEAT_TYPE_OPTIONS = [
  {
    value: "charging",
    label: "Charging Station",
    sub: "Power outlet at desk",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="m13 2-9 13h8l-1 7 9-13h-8l1-7Z"
        />
      </svg>
    ),
  },
  {
    value: "non-charging",
    label: "Standard Seat",
    sub: "Regular study desk",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H4V7ZM4 12v5h16v-5M8 17v2M16 17v2"
        />
      </svg>
    ),
  },
];

const STATUS_CONFIG = {
  available: {
    label: "Available",
    dot: "bg-emerald-500",
    card: "border-slate-200 bg-white hover:border-blue-400 hover:shadow-md cursor-pointer",
    text: "text-slate-800",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-amber-400",
    card: "border-slate-100 bg-slate-50 cursor-not-allowed opacity-60",
    text: "text-slate-400",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-rose-500",
    card: "border-slate-100 bg-slate-50 cursor-not-allowed opacity-50",
    text: "text-slate-400",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

const AUTO_REFRESH_INTERVAL = 9000;

/* -------------------------------------------------------
   SMALL ICON HELPERS
------------------------------------------------------- */
function IconBack() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function IconRefresh({ spinning }) {
  return (
    <svg
      className={`w-4 h-4 transition-transform ${spinning ? "animate-spin" : ""}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 4v5h5M20 20v-5h-5M4 9a9 9 0 0 1 15-3.4M20 15a9 9 0 0 1-15 3.4"
      />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="m5 13 4 4L19 7" />
    </svg>
  );
}

function IconWarning() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
      />
    </svg>
  );
}

/* -------------------------------------------------------
   STEP INDICATOR
------------------------------------------------------- */
function StepIndicator({ currentStep }) {
  const steps = [
    { num: 1, label: "Floor" },
    { num: 2, label: "Seat Type" },
    { num: 3, label: "Pick Seat" },
  ];

  return (
    <div className="flex items-center gap-0">
      {steps.map((step, idx) => {
        const done = currentStep > step.num;
        const active = currentStep === step.num;
        return (
          <div key={step.num} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`
                  flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all
                  ${done ? "bg-blue-600 text-white" : active ? "bg-blue-600 text-white ring-4 ring-blue-100" : "bg-slate-100 text-slate-400"}
                `}
              >
                {done ? <IconCheck /> : step.num}
              </div>
              <span
                className={`text-[11px] font-semibold tracking-wide ${active ? "text-blue-700" : done ? "text-blue-500" : "text-slate-400"}`}
              >
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`w-16 h-0.5 mb-4 mx-1 rounded-full transition-all ${currentStep > step.num ? "bg-blue-500" : "bg-slate-200"}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------
   SELECTION CARD (Floor / SeatType)
------------------------------------------------------- */
function SelectionCard({ option, selected, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onClick(option.value)}
      disabled={disabled}
      className={`
        relative flex items-start gap-4 w-full rounded-2xl border-2 p-5 text-left transition-all duration-200
        ${
          selected
            ? "border-blue-500 bg-blue-50 shadow-sm"
            : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
        }
        ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
      `}
    >
      <div
        className={`flex items-center justify-center w-11 h-11 rounded-xl shrink-0 transition-colors
        ${selected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}
      >
        {option.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-semibold text-[15px] ${selected ? "text-blue-900" : "text-slate-800"}`}>
          {option.label}
        </p>
        <p className={`text-sm mt-0.5 ${selected ? "text-blue-600" : "text-slate-500"}`}>
          {option.sub}
        </p>
      </div>
      <div
        className={`
        flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 transition-all
        ${selected ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"}
      `}
      >
        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
      </div>
    </button>
  );
}

/* -------------------------------------------------------
   SEAT TILE
------------------------------------------------------- */
function SeatTile({ seat, selected, onClick }) {
  const cfg = STATUS_CONFIG[seat.status] || STATUS_CONFIG.available;
  const isAvailable = seat.status === "available";
  const isSelected = selected && isAvailable;

  return (
    <button
      type="button"
      onClick={() => isAvailable && onClick(seat)}
      disabled={!isAvailable}
      className={`
        relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-3 transition-all duration-150
        ${isSelected ? "border-blue-500 bg-blue-600 shadow-lg shadow-blue-200 scale-105" : cfg.card}
      `}
    >
      <svg
        className={`w-5 h-5 ${isSelected ? "text-white" : isAvailable ? "text-slate-500" : "text-slate-300"}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5H4V7ZM4 12v5h16v-5M8 17v2M16 17v2"
        />
      </svg>

      <span
        className={`text-[11px] font-bold tracking-wide leading-none ${isSelected ? "text-white" : cfg.text}`}
      >
        {seat.seatId}
      </span>

      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : cfg.dot}`} />

      {isSelected && (
        <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border-2 border-blue-600 flex items-center justify-center">
          <svg className="w-2.5 h-2.5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-1.414 0l-4-4a1 1 0 1 1 1.414-1.414L8 12.586l7.293-7.293a1 1 0 0 1 1.414 0Z"
            />
          </svg>
        </div>
      )}
    </button>
  );
}

/* -------------------------------------------------------
   LEGEND
------------------------------------------------------- */
function SeatLegend() {
  return (
    <div className="flex items-center gap-5 flex-wrap">
      {Object.entries(STATUS_CONFIG).map(([status, cfg]) => (
        <div key={status} className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
          <span className="text-xs font-medium text-slate-500">{cfg.label}</span>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------
   SUMMARY STRIP
------------------------------------------------------- */
function SummaryStrip({ total, available, selectedSeat }) {
  return (
    <div className="flex items-center gap-4 flex-wrap rounded-2xl border border-slate-200 bg-white px-5 py-3">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Total</span>
        <span className="text-sm font-bold text-slate-900">{total}</span>
      </div>
      <div className="w-px h-4 bg-slate-200" />
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Available</span>
        <span className="text-sm font-bold text-emerald-700">{available}</span>
      </div>
      <div className="w-px h-4 bg-slate-200" />
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Selected</span>
        {selectedSeat ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
            {selectedSeat.seatId}
          </span>
        ) : (
          <span className="text-sm font-medium text-slate-400">None</span>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   CONFIRMATION MODAL
------------------------------------------------------- */
function ConfirmationModal({ seat, floor, seatType, loading, onConfirm, onCancel }) {
  const floorLabel = FLOOR_OPTIONS.find((f) => f.value === floor)?.label || floor;
  const typeLabel = SEAT_TYPE_OPTIONS.find((t) => t.value === seatType)?.label || seatType;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white mx-auto mb-5">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.8}
              d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-slate-900 text-center mb-1">Confirm Seat</h3>
        <p className="text-sm text-slate-500 text-center mb-6">
          Please review your selection before confirming
        </p>

        <div className="rounded-2xl border border-slate-100 bg-slate-50 divide-y divide-slate-100 mb-6">
          {[
            { label: "Seat ID", value: seat.seatId, highlight: true },
            { label: "Floor", value: floorLabel },
            { label: "Seat Type", value: typeLabel },
          ].map(({ label, value, highlight }) => (
            <div key={label} className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-slate-500 font-medium">{label}</span>
              <span className={`text-sm font-bold ${highlight ? "text-blue-700" : "text-slate-800"}`}>
                {value}
              </span>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400 text-center mb-5">
          Note: If this exact seat is taken before confirmation, the system may assign the next
          available seat of the same type.
        </p>

        <div className="flex gap-3">
          <Button onClick={onConfirm} disabled={loading} className="flex-1">
            {loading ? "Allocating..." : "Confirm & Proceed"}
          </Button>
          <Button onClick={onCancel} variant="outline" disabled={loading} className="flex-1">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   MAIN ENTER PAGE
------------------------------------------------------- */
export default function EnterPage() {
  const navigate = useNavigate();

  const [floor, setFloor] = useState("ground");
  const [seatType, setSeatType] = useState("charging");
  const [selectedSeat, setSelectedSeat] = useState(null);

  const [step, setStep] = useState(1);

  const [seats, setSeats] = useState([]);
  const [dashLoading, setDashLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashError, setDashError] = useState("");

  const [allocating, setAllocating] = useState(false);
  const [allocError, setAllocError] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [seatMismatchWarn, setSeatMismatchWarn] = useState("");

  const autoRefreshRef = useRef(null);

  const fetchSeats = useCallback(async (silent = false) => {
    if (!silent) {
      setDashLoading(true);
    } else {
      setRefreshing(true);
    }

    setDashError("");

    try {
      const res = await seatApi.getDashboard();

      if (res.data.success) {
        setSeats(res.data.seats || []);
      } else {
        setDashError("Could not load seat data.");
      }
    } catch (err) {
      setDashError("Connection error while loading seats.");
      console.error(err);
    } finally {
      setDashLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSeats(false);
    autoRefreshRef.current = setInterval(() => fetchSeats(true), AUTO_REFRESH_INTERVAL);

    return () => {
      clearInterval(autoRefreshRef.current);
    };
  }, [fetchSeats]);

  useEffect(() => {
    setSelectedSeat(null);
  }, [floor, seatType]);

  const filteredSeats = useMemo(
    () => seats.filter((s) => s.floor === floor && s.type === seatType),
    [seats, floor, seatType]
  );

  const availableCount = useMemo(
    () => filteredSeats.filter((s) => s.status === "available").length,
    [filteredSeats]
  );

  const handleAllocateSeat = useCallback(async () => {
    setShowConfirmation(false);
    setAllocError("");
    setSeatMismatchWarn("");
    setAllocating(true);

    try {
      const studentInfo = JSON.parse(localStorage.getItem("studentInfo") || "{}");

      const response = await seatApi.allocateSeat(
        studentInfo.name || "Student",
        studentInfo.rollNumber,
        seatType,
        floor
      );

      if (response.data.success) {
        const returnedSeat = response.data.seat;
        localStorage.setItem("allocatedSeat", JSON.stringify(returnedSeat));

        if (selectedSeat && returnedSeat.seatId !== selectedSeat.seatId) {
          setSeatMismatchWarn(
            `Seat ${selectedSeat.seatId} was taken - you've been assigned ${returnedSeat.seatId} instead.`
          );

          setTimeout(() => navigate("/seat-result", { state: { seat: returnedSeat } }), 1800);
        } else {
          navigate("/seat-result", { state: { seat: returnedSeat } });
        }
      } else {
        setAllocError(response.data.message || "Failed to allocate seat.");
      }
    } catch (err) {
      setAllocError(err.response?.data?.message || "Connection error. Please try again.");
      console.error("Allocation error:", err);
    } finally {
      setAllocating(false);
    }
  }, [floor, seatType, selectedSeat, navigate]);

  const handleFloorSelect = (val) => {
    setFloor(val);
    setStep(2);
  };

  const handleTypeSelect = (val) => {
    setSeatType(val);
    setStep(3);
  };

  const handleSeatSelect = (seat) =>
    setSelectedSeat((prev) => (prev?.seatId === seat.seatId ? null : seat));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-6 py-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <IconBack />
          </button>

          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">
              Presidency University - Library
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
              Enter Library
            </h1>
          </div>

          <StepIndicator currentStep={step} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8 space-y-6">
        {allocError && <Alert message={allocError} type="error" />}
        {dashError && <Alert message={dashError} type="warning" />}

        {seatMismatchWarn && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
            <IconWarning />
            <p className="text-sm text-amber-800 font-medium">{seatMismatchWarn}</p>
          </div>
        )}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div
              className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0
              ${step >= 1 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}
            >
              {step > 1 ? <IconCheck /> : "1"}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Choose Floor</h2>
              {step > 1 && (
                <p className="text-xs text-blue-600 font-semibold">
                  {FLOOR_OPTIONS.find((f) => f.value === floor)?.label} selected
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="ml-2 underline underline-offset-2 hover:text-blue-800"
                  >
                    Change
                  </button>
                </p>
              )}
            </div>
          </div>

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FLOOR_OPTIONS.map((opt) => (
                <SelectionCard
                  key={opt.value}
                  option={opt}
                  selected={floor === opt.value}
                  onClick={handleFloorSelect}
                  disabled={false}
                />
              ))}
            </div>
          )}
        </section>

        {step >= 2 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div
                className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0
                ${step >= 2 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}
              >
                {step > 2 ? <IconCheck /> : "2"}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Choose Seat Type</h2>
                {step > 2 && (
                  <p className="text-xs text-blue-600 font-semibold">
                    {SEAT_TYPE_OPTIONS.find((t) => t.value === seatType)?.label} selected
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="ml-2 underline underline-offset-2 hover:text-blue-800"
                    >
                      Change
                    </button>
                  </p>
                )}
              </div>
            </div>

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SEAT_TYPE_OPTIONS.map((opt) => (
                  <SelectionCard
                    key={opt.value}
                    option={opt}
                    selected={seatType === opt.value}
                    onClick={handleTypeSelect}
                    disabled={false}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {step >= 3 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold shrink-0">
                  3
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Pick Your Seat</h2>
                  <p className="text-xs text-slate-500">Tap an available seat to select it</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fetchSeats(true)}
                disabled={refreshing || dashLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 transition-colors"
              >
                <IconRefresh spinning={refreshing} />
                Refresh
              </button>
            </div>

            <div className="mb-4">
              <SummaryStrip
                total={filteredSeats.length}
                available={availableCount}
                selectedSeat={selectedSeat}
              />
            </div>

            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <SeatLegend />
              <span className="text-xs text-slate-400">
                Auto-refreshes every {AUTO_REFRESH_INTERVAL / 1000}s
              </span>
            </div>

            {dashLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <div className="w-8 h-8 border-2 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-sm text-slate-500 font-medium">Loading seats...</p>
              </div>
            ) : filteredSeats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                <svg
                  className="w-10 h-10 text-slate-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9.75 9.75l4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                  />
                </svg>
                <p className="text-sm font-semibold text-slate-500">No seats found</p>
                <p className="text-xs text-slate-400">
                  No {SEAT_TYPE_OPTIONS.find((t) => t.value === seatType)?.label.toLowerCase()} seats
                  on the {FLOOR_OPTIONS.find((f) => f.value === floor)?.label.toLowerCase()}.
                </p>
              </div>
            ) : availableCount === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
                <svg
                  className="w-10 h-10 text-amber-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                  />
                </svg>
                <p className="text-sm font-semibold text-slate-600">All seats are occupied</p>
                <p className="text-xs text-slate-400 mb-3">
                  Try a different floor or seat type, or wait for a seat to free up.
                </p>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800"
                >
                  Change selection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
                {filteredSeats.map((seat) => (
                  <SeatTile
                    key={seat.seatId}
                    seat={seat}
                    selected={selectedSeat?.seatId === seat.seatId}
                    onClick={handleSeatSelect}
                  />
                ))}
              </div>
            )}

            <div className="mt-7 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => setShowConfirmation(true)}
                disabled={!selectedSeat || allocating}
                className="flex-1"
              >
                {allocating
                  ? "Allocating Seat..."
                  : selectedSeat
                    ? `Continue with Seat ${selectedSeat.seatId}`
                    : "Select a Seat to Continue"}
              </Button>
              <Button
                onClick={() => navigate("/")}
                variant="outline"
                disabled={allocating}
                className="sm:w-auto"
              >
                Cancel
              </Button>
            </div>
          </section>
        )}
      </main>

      {showConfirmation && selectedSeat && (
        <ConfirmationModal
          seat={selectedSeat}
          floor={floor}
          seatType={seatType}
          loading={allocating}
          onConfirm={handleAllocateSeat}
          onCancel={() => setShowConfirmation(false)}
        />
      )}
    </div>
  );
}