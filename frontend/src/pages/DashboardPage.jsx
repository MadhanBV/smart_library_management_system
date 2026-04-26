import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { seatApi } from "../api/client";
import Alert from "../components/Alert";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Skeleton from "../components/Skeleton";

const REFRESH_INTERVAL_MS = 3000;

const EMPTY_SUMMARY = {
  totalSeats: 0,
  availableCount: 0,
  reservedCount: 0,
  occupiedCount: 0,
};

const STATUS_META = {
  available: {
    label: "Available",
    tone: "text-emerald-700",
    dotClass: "bg-emerald-500",
    cardClass: "border-emerald-200 bg-emerald-50/80",
    progressClass: "bg-emerald-500",
  },
  reserved: {
    label: "Reserved",
    tone: "text-amber-700",
    dotClass: "bg-amber-500",
    cardClass: "border-amber-200 bg-amber-50/80",
    progressClass: "bg-amber-500",
  },
  occupied: {
    label: "Occupied",
    tone: "text-sky-700",
    dotClass: "bg-sky-500",
    cardClass: "border-sky-200 bg-sky-50/80",
    progressClass: "bg-sky-500",
  },
};

const FLOOR_SECTIONS = [
  {
    key: "ground",
    title: "Ground Floor",
    description: "Main study area near entry and service zones.",
    groups: [
      {
        key: "groundCharging",
        title: "Charging Study Seats",
        description: "Study desks with charging access.",
      },
      {
        key: "groundNonCharging",
        title: "General Study Seats",
        description: "General desks for regular study use.",
      },
    ],
  },
  {
    key: "first",
    title: "First Floor",
    description: "Quiet study area for longer sessions.",
    groups: [
      {
        key: "firstCharging",
        title: "Charging Study Seats",
        description: "Charging desks for extended study.",
      },
      {
        key: "firstNonCharging",
        title: "General Study Seats",
        description: "General seating for quiet study.",
      },
    ],
  },
];

function getPercentage(value, total) {
  if (!total) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

function formatTime(date) {
  if (!date) {
    return "Waiting for first sync";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function countStatuses(seats = []) {
  return seats.reduce(
    (totals, seat) => {
      const status = STATUS_META[seat.status] ? seat.status : "available";

      totals.total += 1;
      totals[status] += 1;

      return totals;
    },
    {
      total: 0,
      available: 0,
      reserved: 0,
      occupied: 0,
    }
  );
}

function getSeatDescription(seat) {
  if (seat.status === "reserved") {
    return seat.reservedBy ? `Held for ${seat.reservedBy}` : "Temporarily held pending confirmation";
  }

  if (seat.status === "occupied") {
    if (seat.occupiedBy && seat.occupiedAt) {
      return `${seat.occupiedBy} checked in at ${formatTime(new Date(seat.occupiedAt))}`;
    }

    return seat.occupiedBy ? `Currently assigned to ${seat.occupiedBy}` : "Currently assigned";
  }

  return seat.type === "charging"
    ? "Available with charging access"
    : "Available for immediate allocation";
}

function HeaderActionIcon({ type }) {
  if (type === "refresh") {
    return (
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 4v5h5M20 20v-5h-5M5.8 18.2A9 9 0 003.2 12a9 9 0 0115.3-6.4L20 9M4 15l1.5 3.2A9 9 0 0020.8 12"
        />
      </svg>
    );
  }

  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 19l-7-7 7-7"
      />
    </svg>
  );
}

function StatCard({ label, value, helper, valueClassName = "text-slate-900" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-subtle">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className={`mt-4 text-[2.25rem] font-bold tracking-tight ${valueClassName}`}>{value}</p>
      <p className="mt-3 text-[13px] leading-5 text-slate-600">{helper}</p>
    </div>
  );
}

function ProgressRow({ label, count, total, progressClass }) {
  const percent = getPercentage(count, total);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${progressClass}`} />
          <span className="text-sm font-medium text-slate-700">{label}</span>
        </div>
        <span className="text-sm text-slate-500">
          {count} / {total} ({percent}%)
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div
          className={`h-2 rounded-full ${progressClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function SeatCell({ seat }) {
  const meta = STATUS_META[seat.status] || STATUS_META.available;
  const seatTypeLabel = seat.type === "charging" ? "Charging" : "Standard";

  return (
    <article
      className={`flex aspect-[4/3] min-h-[112px] flex-col justify-between rounded-2xl border p-4 shadow-sm ${meta.cardClass}`}
      title={`${seat.seatId} - ${meta.label}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{seat.seatId}</p>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {seatTypeLabel}
          </p>
        </div>
        <span className={`mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full ${meta.dotClass}`} />
      </div>

      <div className="space-y-1">
        <p className={`text-sm font-semibold ${meta.tone}`}>{meta.label}</p>
        <p className="min-h-[2.5rem] text-xs leading-5 text-slate-600">
          {getSeatDescription(seat)}
        </p>
      </div>
    </article>
  );
}

function SeatGroup({ title, description, seats }) {
  const counts = countStatuses(seats);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">
            Capacity {counts.total}
          </span>
          <span className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700">
            {getPercentage(counts.available, counts.total)}% available
          </span>
          <Badge status="available" label={`${counts.available} available`} />
          <Badge status="reserved" label={`${counts.reserved} reserved`} />
          <Badge status="occupied" label={`${counts.occupied} occupied`} />
        </div>
      </div>

      {counts.total > 0 ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
          {seats.map((seat) => (
            <SeatCell key={seat.seatId} seat={seat} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          No seats are configured for this section.
        </div>
      )}
    </section>
  );
}

function FloorPanel({ title, description, groups }) {
  const floorSeats = groups.flatMap((group) => group.seats);
  const counts = countStatuses(floorSeats);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">
      <div className="border-b border-slate-200 px-6 py-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Floor overview
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{description}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{counts.total}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                Available
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">{counts.available}</p>
            </div>
            <div className="rounded-xl bg-amber-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
                Reserved
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-700">{counts.reserved}</p>
            </div>
            <div className="rounded-xl bg-sky-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-sky-700">
                Occupied
              </p>
              <p className="mt-2 text-2xl font-bold text-sky-700">{counts.occupied}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8 px-6 py-6">
        {groups.map((group) => (
          <SeatGroup
            key={group.key}
            title={group.title}
            description={group.description}
            seats={group.seats}
          />
        ))}
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
        <Skeleton width="w-48" height="h-4" />
        <Skeleton width="w-80" height="h-9" className="mt-4" />
        <Skeleton width="w-full" height="h-5" className="mt-4 max-w-3xl" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-subtle"
          >
            <Skeleton width="w-28" height="h-4" />
            <Skeleton width="w-16" height="h-10" className="mt-4" />
            <Skeleton width="w-32" height="h-4" className="mt-3" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
        <Skeleton width="w-40" height="h-5" />
        <Skeleton width="w-72" height="h-4" className="mt-3" />
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, index) => (
            <Skeleton key={index} width="w-full" height="h-28" className="rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ error, onRetry, onBack }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
      <div className="mx-auto max-w-xl">
        <h2 className="text-2xl font-bold text-slate-900">Dashboard currently unavailable</h2>
        <p className="mt-3 text-slate-500">
          The latest seat availability data could not be retrieved. Please refresh the
          dashboard or return to the home page.
        </p>
        {error ? <Alert message={error} type="error" className="mt-6 text-left" /> : null}
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={onRetry}
            size="sm"
            icon={<HeaderActionIcon type="refresh" />}
            className="sm:min-w-[140px]"
          >
            Refresh data
          </Button>
          <Button type="button" onClick={onBack} size="sm" variant="outline" className="sm:min-w-[140px]">
            Return home
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const mountedRef = useRef(false);
  const dashboardRef = useRef(null);
  const requestInFlightRef = useRef(false);

  const loadDashboard = useCallback(async ({ initial = false } = {}) => {
    if (requestInFlightRef.current) {
      return;
    }

    requestInFlightRef.current = true;

    if (initial && !dashboardRef.current) {
      setLoading(true);
    }

    setIsRefreshing(true);

    try {
      const response = await seatApi.getDashboard();
      const data = response.data;

      if (!data?.success) {
        throw new Error(data?.message || "Failed to load dashboard");
      }

      if (!mountedRef.current) {
        return;
      }

      dashboardRef.current = data;
      setDashboard(data);
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      if (!mountedRef.current) {
        return;
      }

      const hasExistingData = Boolean(dashboardRef.current);
      setError(
        hasExistingData
          ? "Live updates are delayed right now. Showing the most recent synced dashboard."
          : "Unable to load the live dashboard. Please try again."
      );
      console.error("Dashboard error:", err);
    } finally {
      requestInFlightRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadDashboard({ initial: true });

    const intervalId = window.setInterval(() => {
      loadDashboard();
    }, REFRESH_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      window.clearInterval(intervalId);
    };
  }, [loadDashboard]);

  const summary = dashboard?.summary || EMPTY_SUMMARY;
  const activeUsageCount = summary.reservedCount + summary.occupiedCount;
  const availabilityRate = getPercentage(summary.availableCount, summary.totalSeats);
  const occupancyRate = getPercentage(summary.occupiedCount, summary.totalSeats);
  const activeUsageRate = getPercentage(activeUsageCount, summary.totalSeats);

  const floorData = useMemo(
    () =>
      FLOOR_SECTIONS.map((floor) => ({
        ...floor,
        groups: floor.groups.map((group) => ({
          ...group,
          seats: dashboard?.seatsGrouped?.[group.key] || [],
        })),
      })),
    [dashboard]
  );

  const operationalHighlights = useMemo(() => {
    const floorSummaries = floorData.map((floor) => {
      const seats = floor.groups.flatMap((group) => group.seats);
      const counts = countStatuses(seats);

      return {
        key: floor.key,
        title: floor.title,
        counts,
        availabilityRate: getPercentage(counts.available, counts.total),
        activeRate: getPercentage(counts.reserved + counts.occupied, counts.total),
      };
    });

    const allSeats = dashboard?.seats || [];
    const chargingSeats = allSeats.filter((seat) => seat.type === "charging");
    const standardSeats = allSeats.filter((seat) => seat.type === "non-charging");

    const chargingOpen = chargingSeats.filter((seat) => seat.status === "available").length;
    const standardOpen = standardSeats.filter((seat) => seat.status === "available").length;

    const mostAvailableFloor = floorSummaries.reduce(
      (best, floor) => (!best || floor.availabilityRate > best.availabilityRate ? floor : best),
      null
    );

    const highestActivityFloor = floorSummaries.reduce(
      (best, floor) => (!best || floor.activeRate > best.activeRate ? floor : best),
      null
    );

    return {
      chargingOpen,
      chargingTotal: chargingSeats.length,
      standardOpen,
      standardTotal: standardSeats.length,
      mostAvailableFloor,
      highestActivityFloor,
      quietFloor: floorSummaries.find((floor) => floor.key === "first") || null,
    };
  }, [dashboard, floorData]);

  const liveBadge = useMemo(() => {
    if (error && dashboard) {
      return {
        label: "Sync delayed",
        variant: "warning",
      };
    }

    if (isRefreshing) {
      return {
        label: "Refreshing data",
        variant: "info",
      };
    }

    return {
      label: "Live monitoring",
      variant: "success",
    };
  }, [dashboard, error, isRefreshing]);

  if (loading && !dashboard) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-600">
                Library dashboard
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Library Seat Dashboard
              </h1>
              <p className="mt-2 text-[15px] text-slate-600">
                Live seat status across all floors.
              </p>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <LoadingState />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-primary-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-600">
              Library dashboard
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Library Seat Dashboard
            </h1>
            <p className="mt-2 max-w-3xl text-[15px] leading-6 text-slate-600">
              Live seat status, availability, and occupancy by floor.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Badge variant={liveBadge.variant} label={liveBadge.label} />
              <span className="text-sm text-slate-500">
                Last sync: {formatTime(lastUpdated)}
              </span>
              <span className="text-sm text-slate-500">
                Auto refresh every {REFRESH_INTERVAL_MS / 1000} seconds
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={<HeaderActionIcon type="refresh" />}
              loading={isRefreshing}
              onClick={() => loadDashboard()}
              className="whitespace-nowrap"
            >
              Refresh data
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<HeaderActionIcon type="back" />}
              onClick={() => navigate("/")}
              className="whitespace-nowrap"
            >
              Return home
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {error ? (
          <Alert
            message={error}
            type={dashboard ? "warning" : "error"}
            className="shadow-subtle"
          />
        ) : null}

        {!dashboard ? (
          <EmptyState
            error={error}
            onRetry={() => loadDashboard({ initial: true })}
            onBack={() => navigate("/")}
          />
        ) : (
          <>
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
              <div className="grid gap-0 xl:grid-cols-[1.35fr_0.65fr]">
                <div className="border-b border-slate-200 px-6 py-7 xl:border-b-0 xl:border-r xl:px-8">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600">
                    Overview
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    Live seat summary
                  </h2>
                  <p className="mt-4 max-w-3xl text-[15px] leading-6 text-slate-600">
                    Track seat availability, active usage, and floor capacity in one place.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                      Monitored seats: {summary.totalSeats}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700">
                      Immediate availability: {availabilityRate}%
                    </span>
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                      Refresh cadence: {REFRESH_INTERVAL_MS / 1000} seconds
                    </span>
                  </div>

                  <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Highlights
                        </p>
                        <h3 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                          At a glance
                        </h3>
                      </div>
                      <p className="text-[13px] text-slate-500">
                        Live floor and seat mix.
                      </p>
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <div className="rounded-2xl border border-white bg-white p-4 shadow-sm">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Charging access
                        </p>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {operationalHighlights.chargingOpen}
                        </p>
                        <p className="mt-2 text-[13px] leading-5 text-slate-600">
                          {operationalHighlights.chargingOpen} of {operationalHighlights.chargingTotal} charging seats are open.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white bg-white p-4 shadow-sm">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Quiet floor readiness
                        </p>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {operationalHighlights.quietFloor?.availabilityRate || 0}%
                        </p>
                        <p className="mt-2 text-[13px] leading-5 text-slate-600">
                          {operationalHighlights.quietFloor?.title || "First Floor"} availability for quiet study.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white bg-white p-4 shadow-sm md:col-span-2 2xl:col-span-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Highest activity zone
                        </p>
                        <p className="mt-3 text-2xl font-bold text-slate-900">
                          {operationalHighlights.highestActivityFloor?.title || "Ground Floor"}
                        </p>
                        <p className="mt-2 text-[13px] leading-5 text-slate-600">
                          {operationalHighlights.highestActivityFloor?.activeRate || 0}% of seats are active here.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 rounded-2xl bg-primary-900 px-5 py-4 text-white">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-100">
                            Best availability
                          </p>
                          <p className="mt-2 text-[13px] leading-5 text-primary-50">
                            {operationalHighlights.mostAvailableFloor?.title || "Ground Floor"} is the best option right now.{" "}
                            {operationalHighlights.standardOpen} of {operationalHighlights.standardTotal} general seats are open.
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/10 px-4 py-3">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-100">
                            Open now
                          </p>
                          <p className="mt-2 text-xl font-bold">
                            {operationalHighlights.mostAvailableFloor?.availabilityRate || 0}%
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 px-6 py-7 sm:grid-cols-3 xl:grid-cols-1 xl:px-8">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Live status
                    </p>
                    <p className="mt-3 text-2xl font-bold text-slate-900">{liveBadge.label}</p>
                    <p className="mt-2 text-[13px] leading-5 text-slate-600">
                      {error && dashboard
                        ? "Showing the latest successful sync."
                        : "Updates every 3 seconds."}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Active usage
                    </p>
                    <p className="mt-3 text-2xl font-bold text-slate-900">{activeUsageCount}</p>
                    <p className="mt-2 text-[13px] leading-5 text-slate-600">
                      {activeUsageRate}% of seats are reserved or occupied.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Occupancy rate
                    </p>
                    <p className="mt-3 text-2xl font-bold text-slate-900">{occupancyRate}%</p>
                    <p className="mt-2 text-[13px] leading-5 text-slate-600">
                      Seats currently in use.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Seats"
                value={summary.totalSeats}
                helper="Library-wide seat capacity."
              />
              <StatCard
                label="Available Seats"
                value={summary.availableCount}
                helper={`${availabilityRate}% open for immediate use.`}
                valueClassName="text-emerald-700"
              />
              <StatCard
                label="Reserved Seats"
                value={summary.reservedCount}
                helper={`${getPercentage(summary.reservedCount, summary.totalSeats)}% held for confirmation.`}
                valueClassName="text-amber-700"
              />
              <StatCard
                label="Occupied Seats"
                value={summary.occupiedCount}
                helper={`${occupancyRate}% currently in use.`}
                valueClassName="text-sky-700"
              />
            </section>

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
                <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                      Utilization Snapshot
                    </h2>
                    <p className="mt-2 text-[13px] text-slate-600">
                      Live distribution of available, reserved, and occupied seats.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Active usage
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {activeUsageCount}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-5">
                  <ProgressRow
                    label="Available"
                    count={summary.availableCount}
                    total={summary.totalSeats}
                    progressClass={STATUS_META.available.progressClass}
                  />
                  <ProgressRow
                    label="Reserved"
                    count={summary.reservedCount}
                    total={summary.totalSeats}
                    progressClass={STATUS_META.reserved.progressClass}
                  />
                  <ProgressRow
                    label="Occupied"
                    count={summary.occupiedCount}
                    total={summary.totalSeats}
                    progressClass={STATUS_META.occupied.progressClass}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Status Legend
                </h2>
                <p className="mt-2 text-[13px] text-slate-600">
                  Seat colors and current status.
                </p>

                <div className="mt-6 space-y-4">
                  {Object.entries(STATUS_META).map(([status, meta]) => (
                    <div key={status} className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                      <span className={`mt-1 h-3 w-3 rounded-full ${meta.dotClass}`} />
                      <div>
                        <p className={`text-sm font-semibold ${meta.tone}`}>{meta.label}</p>
                        <p className="mt-1 text-[13px] text-slate-600">
                          {status === "available"
                            ? "Open for immediate assignment."
                            : status === "reserved"
                              ? "Held temporarily for confirmation."
                              : "Assigned and currently in use."}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="space-y-8">
              {floorData.map((floor) => (
                <FloorPanel
                  key={floor.key}
                  title={floor.title}
                  description={floor.description}
                  groups={floor.groups}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
