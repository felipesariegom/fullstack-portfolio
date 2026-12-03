import type { CSSProperties } from "react";
import { ArrowUpRight, CheckCheck, Radar } from "lucide-react";

export type Segment = {
  label: string;
  value: number;
  color: string;
  filter: string;
};

export function DashboardOverview({
  kind,
  segments,
  attention,
  onFilter,
}: {
  kind: "ekotrack" | "webhooklab";
  segments: Segment[];
  attention: number;
  onFilter: (filter: string) => void;
}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  const done = segments[0].value;
  const percentage = total ? Math.round((done / total) * 100) : 0;
  let offset = 0;
  const stops = segments
    .map((item) => {
      const start = offset;
      offset += total ? (item.value / total) * 100 : 0;
      return `${item.color} ${start}% ${offset}%`;
    })
    .join(", ");
  return (
    <section
      className="overview"
      aria-label={
        kind === "ekotrack"
          ? "Resumen de cumplimiento"
          : "Resumen de procesamiento"
      }
    >
      <div className="overview-copy">
        <span className="overview-icon" aria-hidden="true">
          {kind === "ekotrack" ? <CheckCheck /> : <Radar />}
        </span>
        <div>
          <h2>
            {kind === "ekotrack"
              ? "El avance, a la vista."
              : "Del ingreso a la confirmación."}
          </h2>
          <p>
            {kind === "ekotrack"
              ? "Cada tarea completada acerca el proyecto a su objetivo."
              : "El estado de cada evento, sin perder de vista los reintentos."}
          </p>
          <button
            className="overview-action"
            onClick={() => onFilter(kind === "ekotrack" ? "overdue" : "failed")}
          >
            {attention
              ? `${attention} ${kind === "ekotrack" ? (attention === 1 ? "compromiso vencido" : "compromisos vencidos") : attention === 1 ? "evento fallido" : "eventos fallidos"}`
              : "Sin pendientes críticos"}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="overview-chart">
        <div
          className="status-ring"
          style={
            {
              "--ring": total ? `conic-gradient(${stops})` : "#365363",
            } as CSSProperties
          }
          aria-hidden="true"
        >
          <div>
            <strong>{total ? `${percentage}%` : "—"}</strong>
            <span>{kind === "ekotrack" ? "completado" : "procesado"}</span>
          </div>
        </div>
        <ul className="chart-legend">
          {segments.map((item) => (
            <li key={item.filter}>
              <button onClick={() => onFilter(item.filter)}>
                <i style={{ background: item.color }} aria-hidden="true" />
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
