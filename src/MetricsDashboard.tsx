import { useEffect, useId, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  CheckCheck,
  Layers,
  Play,
  Timer,
  Workflow,
} from "lucide-react";
import type { Commitment, Endpoint, Event, Project } from "./types";
import { isOverdue } from "./demo";
import DashboardSkeleton from "./DashboardSkeleton";
import {
  eventJourney,
  eventMetrics,
  eventTypeLabel,
  projectMetrics,
} from "./metrics";
import "./metrics.css";
import GuidedScenarios from "./GuidedScenarios";
import ReportDownloads from "./ReportDownloads";
import {
  SCENARIO_COMMITMENT_ID,
  SCENARIO_EVENT_ID,
  type ScenarioKind,
} from "./scenarios";

function EventChart({
  daily,
}: {
  daily: ReturnType<typeof eventMetrics>["daily"];
}) {
  const title = useId();
  const max = Math.max(1, ...daily.map((day) => day.received));
  const top = Math.max(2, Math.ceil(max / 2) * 2);
  const step = 600 / daily.length;
  return (
    <svg
      className="event-chart"
      viewBox="0 0 680 260"
      role="img"
      aria-labelledby={title}
    >
      <title id={title}>
        Eventos recibidos y actualmente procesados por fecha de recepción. Los
        valores exactos están en la tabla «Ver datos de eventos».
      </title>
      {[0, top / 2, top].map((value) => (
        <g key={value}>
          <line
            x1="42"
            x2="650"
            y1={210 - (value / top) * 180}
            y2={210 - (value / top) * 180}
            className="chart-gridline"
          />
          <text x="30" y={215 - (value / top) * 180} textAnchor="end">
            {value}
          </text>
        </g>
      ))}
      {daily.map((day, index) => (
        <g key={day.key}>
          <rect
            className="chart-received"
            x={48 + index * step}
            y={210 - (day.received / top) * 180}
            width={Math.max(2, step * 0.31)}
            height={(day.received / top) * 180}
            rx="3"
          >
            <title>
              {day.label}: {day.received} recibidos
            </title>
          </rect>
          <rect
            className="chart-delivered"
            x={48 + index * step + step * 0.35}
            y={210 - (day.delivered / top) * 180}
            width={Math.max(2, step * 0.31)}
            height={(day.delivered / top) * 180}
            rx="3"
          >
            <title>
              {day.label}: {day.delivered} procesados
            </title>
          </rect>
          {(daily.length <= 7 ||
            index % 5 === 0 ||
            index === Math.floor(daily.length / 2) ||
            index === daily.length - 1) && (
            <text
              className={
                index === 0 ||
                index === Math.floor(daily.length / 2) ||
                index === daily.length - 1
                  ? "chart-date-major"
                  : "chart-date-minor"
              }
              x={48 + index * step + step * 0.3}
              y="240"
              textAnchor="middle"
            >
              {day.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function EventJourney({ event }: { event: Event }) {
  const steps = eventJourney(event);
  const [frame, setFrame] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || (frame !== null && frame >= steps.length - 1)) {
      setPlaying(false);
      setFrame(null);
      setAnnouncement(
        `Recorrido completo. Estado actual: ${steps.at(-1)?.title}.`,
      );
      return;
    }
    const timer = window.setTimeout(
      () => setFrame((value) => (value ?? -1) + 1),
      650,
    );
    return () => window.clearTimeout(timer);
  }, [playing, frame, steps.length, event.status]);
  return (
    <>
      <div className="journey-toolbar">
        <p>
          Intentos registrados de <code>{event.external_id}</code>
        </p>
        <button
          className="button outline"
          disabled={playing}
          onClick={() => {
            setAnnouncement("");
            setFrame(0);
            setPlaying(true);
          }}
        >
          <Play size={16} />
          {playing ? "Reproduciendo…" : "Reproducir recorrido"}
        </button>
      </div>
      <ol className="event-journey" aria-label="Recorrido del evento">
        {steps.map((step, index) => (
          <li
            key={step.key}
            className={`${step.tone} ${frame !== null && index > frame ? "journey-waiting" : "journey-visible"} ${frame === index ? "journey-current" : ""}`}
          >
            <span className="journey-node" aria-hidden="true">
              {step.tone === "success" ? (
                <CheckCheck size={18} />
              ) : step.tone === "failure" ? (
                <span>!</span>
              ) : (
                <Workflow size={18} />
              )}
            </span>
            <strong>{step.title}</strong>
            <small>{step.detail}</small>
          </li>
        ))}
      </ol>
      <p className="metrics-note">
        Reproducción visual del historial disponible. No ejecuta peticiones ni
        nuevos intentos.
      </p>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  );
}

export default function MetricsDashboard({
  projects,
  commitments,
  endpoints,
  events,
  live,
  onScenarioAction,
}: {
  projects: Project[];
  commitments: Commitment[];
  endpoints: Endpoint[];
  events: Event[];
  live: boolean;
  onScenarioAction: (kind: ScenarioKind, action: "next" | "reset") => void;
}) {
  const [days, setDays] = useState(7);
  const [project, setProject] = useState("all");
  const [endpoint, setEndpoint] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [preview, setPreview] = useState(false);
  const rows = projectMetrics(projects, commitments, project);
  const selectedCommitments = commitments.filter(
    (item) => project === "all" || String(item.project) === project,
  );
  const completed = selectedCommitments.filter(
    (item) => item.status === "completed",
  ).length;
  const { selected, daily, delivered } = eventMetrics(events, days, endpoint);
  const event =
    selected.find((item) => String(item.id) === selectedEvent) ?? selected[0];
  const percent = (part: number, total: number) =>
    total ? `${Math.round((part / total) * 100)}%` : "—";
  return (
    <section
      id="records"
      tabIndex={-1}
      className="analytics"
      aria-label="Dashboard de métricas"
    >
      <div className="analytics-toolbar">
        <div className="analytics-heading">
          <BarChart3 size={20} />
          <span>Dos proyectos, una vista completa</span>
        </div>
        <button
          className="button outline"
          aria-pressed={preview}
          onClick={() => setPreview((value) => !value)}
        >
          <Layers size={17} />
          {preview ? "Volver a las métricas" : "Previsualizar skeleton"}
        </button>
      </div>
      {preview ? (
        <div className="skeleton-preview">
          <p className="preview-label">
            Vista de ejemplo del estado de carga. No hay una consulta en curso.
          </p>
          <DashboardSkeleton />
        </div>
      ) : (
        <>
          <GuidedScenarios
            live={live}
            commitment={commitments.find(
              (item) => item.id === SCENARIO_COMMITMENT_ID,
            )}
            event={events.find((item) => item.id === SCENARIO_EVENT_ID)}
            canCreateCommitment={projects.length > 0}
            canCreateEvent={endpoints.length > 0}
            onAction={(kind, action) => {
              setProject("all");
              setEndpoint("all");
              setDays(7);
              if (kind === "event")
                setSelectedEvent(
                  action === "reset" ? "" : String(SCENARIO_EVENT_ID),
                );
              onScenarioAction(kind, action);
            }}
          />
          <div className="analytics-filters">
            <label>
              Proyecto de EkoTrack
              <select
                value={project}
                onChange={(event) => setProject(event.target.value)}
              >
                <option value="all">Todos los proyectos</option>
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Endpoint de WebhookLab
              <select
                value={endpoint}
                onChange={(event) => setEndpoint(event.target.value)}
              >
                <option value="all">Todos los endpoints</option>
                {endpoints.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Periodo de eventos
              <select
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
              >
                <option value={7}>Últimos 7 días</option>
                <option value={30}>Últimos 30 días</option>
              </select>
            </label>
          </div>
          <ReportDownloads
            context={{
              commitments: selectedCommitments,
              events: selected,
              project:
                projects.find((item) => String(item.id) === project)?.name ??
                "Todos los proyectos",
              endpoint:
                endpoints.find((item) => item.id === endpoint)?.name ??
                "Todos los endpoints",
              days,
              live,
            }}
          />
          <div
            className="metrics analytics-metrics"
            aria-live="polite"
            aria-atomic="true"
          >
            <article
              className="metric metric-accent"
              aria-label="Cumplimiento de EkoTrack"
            >
              <span>
                <CheckCheck size={16} /> Cumplimiento
              </span>
              <strong>{percent(completed, selectedCommitments.length)}</strong>
              <small>
                {completed} de {selectedCommitments.length} compromisos
              </small>
            </article>
            <article className="metric" aria-label="Compromisos vencidos">
              <span>
                <Timer size={16} /> Vencidos
              </span>
              <strong>{selectedCommitments.filter(isOverdue).length}</strong>
              <small>Estado actual de EkoTrack</small>
            </article>
            <article className="metric" aria-label="Eventos del periodo">
              <span>
                <Workflow size={16} /> Eventos recibidos
              </span>
              <strong>{selected.length}</strong>
              <small>Recepción en los últimos {days} días</small>
            </article>
            <article className="metric" aria-label="Tasa de procesamiento">
              <span>
                <CheckCheck size={16} /> Procesamiento
              </span>
              <strong>{percent(delivered, selected.length)}</strong>
              <small>
                {delivered} de {selected.length} eventos procesados
              </small>
            </article>
          </div>
          <div className="analytics-grid">
            <section
              className="analytics-panel"
              aria-label="Cumplimiento por proyecto"
            >
              <div className="analytics-panel-head">
                <div>
                  <p>EkoTrack</p>
                  <h2>Cumplimiento por proyecto</h2>
                </div>
                <a href="#ekotrack" aria-label="Gestionar compromisos">
                  <ArrowUpRight />
                </a>
              </div>
              <p className="metrics-note">
                Distribución actual de compromisos. Sin filtro de fechas.
              </p>
              <div className="data-legend">
                <span>
                  <i className="dot-completed" />
                  Completados
                </span>
                <span>
                  <i className="dot-progress" />
                  En curso
                </span>
                <span>
                  <i className="dot-pending" />
                  Pendientes
                </span>
              </div>
              <div className="project-bars">
                {rows.map((row) => (
                  <div className="project-bar" key={row.id}>
                    <div>
                      <strong>{row.name}</strong>
                      <span>{percent(row.completed, row.total)}</span>
                    </div>
                    <div
                      className="stacked-track"
                      role="img"
                      aria-label={`${row.name}: ${row.completed} completados, ${row.inProgress} en curso, ${row.pending} pendientes`}
                    >
                      <span
                        className="segment-completed"
                        style={{
                          width: `${row.total ? (row.completed / row.total) * 100 : 0}%`,
                        }}
                      />
                      <span
                        className="segment-progress"
                        style={{
                          width: `${row.total ? (row.inProgress / row.total) * 100 : 0}%`,
                        }}
                      />
                      <span
                        className="segment-pending"
                        style={{
                          width: `${row.total ? (row.pending / row.total) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <small>{row.total} compromisos</small>
                  </div>
                ))}
              </div>
              {!rows.length && (
                <p className="metrics-empty">
                  No hay proyectos disponibles. Crea uno en EkoTrack para
                  comenzar.
                </p>
              )}
              <details className="chart-data">
                <summary>Ver datos de proyectos</summary>
                <div className="table-scroll" tabIndex={0}>
                  <table>
                    <caption>Distribución de compromisos por proyecto</caption>
                    <thead>
                      <tr>
                        <th>Proyecto</th>
                        <th>Completados</th>
                        <th>En curso</th>
                        <th>Pendientes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.name}</td>
                          <td>{row.completed}</td>
                          <td>{row.inProgress}</td>
                          <td>{row.pending}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>
            <section
              className="analytics-panel"
              aria-label="Volumen de eventos"
            >
              <div className="analytics-panel-head">
                <div>
                  <p>WebhookLab</p>
                  <h2>Volumen de eventos</h2>
                </div>
                <a href="#webhooklab" aria-label="Gestionar eventos">
                  <ArrowUpRight />
                </a>
              </div>
              <p className="metrics-note">
                Agrupados por fecha de recepción, en tu hora local.
              </p>
              <div className="data-legend">
                <span>
                  <i className="dot-progress" />
                  Recibidos
                </span>
                <span>
                  <i className="dot-completed" />
                  Actualmente procesados
                </span>
              </div>
              <EventChart daily={daily} />
              {!selected.length && (
                <p className="metrics-empty">
                  Sin eventos en este periodo. Cambia los filtros o simula un
                  evento en WebhookLab.
                </p>
              )}
              <details className="chart-data">
                <summary>Ver datos de eventos</summary>
                <div className="table-scroll" tabIndex={0}>
                  <table>
                    <caption>Eventos por fecha de recepción</caption>
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Recibidos</th>
                        <th>Actualmente procesados</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daily.map((day) => (
                        <tr key={day.key}>
                          <td>{day.key}</td>
                          <td>{day.received}</td>
                          <td>{day.delivered}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>
          </div>
          <section
            className="analytics-panel transition-panel"
            aria-label="Transiciones de eventos"
          >
            <div className="analytics-panel-head">
              <div>
                <p>Del ingreso al resultado</p>
                <h2>El recorrido de un evento</h2>
              </div>
            </div>
            <label className="event-picker">
              Selecciona un evento
              <select
                disabled={!selected.length}
                value={event?.id ?? ""}
                onChange={(event) => setSelectedEvent(event.target.value)}
              >
                {!selected.length && (
                  <option value="">Sin eventos disponibles</option>
                )}
                {selected.map((item) => (
                  <option key={item.id} value={item.id}>
                    {eventTypeLabel(item.event_type)} · {item.endpoint_name} —
                    ID {item.external_id}
                  </option>
                ))}
              </select>
            </label>
            {event ? (
              <EventJourney
                key={`${event.id}-${event.attempt_count}-${event.status}`}
                event={event}
              />
            ) : (
              <p className="metrics-empty">
                Elige otro periodo o endpoint para explorar sus intentos.
              </p>
            )}
          </section>
        </>
      )}
    </section>
  );
}
