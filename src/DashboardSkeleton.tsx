export default function DashboardSkeleton() {
  return (
    <div
      className="dashboard-skeleton"
      role="status"
      aria-label="Cargando dashboard"
    >
      <span className="sr-only">Cargando datos del dashboard…</span>
      <div aria-hidden="true">
        <div className="skeleton-overview">
          <span className="skeleton-block" />
          <span className="skeleton-circle" />
        </div>
        <div className="metrics">
          {Array.from({ length: 4 }, (_, i) => (
            <div className="metric" key={i}>
              <span className="skeleton-line" />
              <span className="skeleton-number" />
              <span className="skeleton-line" />
            </div>
          ))}
        </div>
        <div className="skeleton-table">
          {Array.from({ length: 6 }, (_, i) => (
            <div className="skeleton-row" key={i}>
              <span className="skeleton-line" />
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
