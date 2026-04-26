export default function Skeleton({ width = "w-full", height = "h-4", count = 1, className = "" }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`${width} ${height} bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 rounded animate-pulse mb-2 last:mb-0 ${className}`.trim()}
          style={{
            backgroundSize: "200% 100%",
            animation: "shimmer 2s infinite",
          }}
        />
      ))}
    </>
  );
}
