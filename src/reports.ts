import type { Commitment, Event } from "./types";
import { isOverdue } from "./demo";

export type ReportKind = "summary" | "commitments" | "events";
export type ReportContext = {
  commitments: Commitment[];
  events: Event[];
  project: string;
  endpoint: string;
  days: number;
  live: boolean;
  now?: Date;
};
const labels: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En curso",
  completed: "Completado",
  retrying: "Reintentando",
  delivered: "Procesado",
  failed: "Fallido",
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

// Quote every field and neutralize spreadsheet formulas even after whitespace.
export function toCsv(rows: (string | number)[][]): string {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => {
            let text = String(value);
            if (
              typeof value === "string" &&
              (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))
            )
              text = "'" + text;
            return `"${text.replaceAll('"', '""')}"`;
          })
          .join(","),
      )
      .join("\r\n") +
    "\r\n"
  );
}

export function buildReport(kind: ReportKind, context: ReportContext) {
  const { commitments, events, project, endpoint, days, live } = context;
  const stamp = (context.now ?? new Date()).toISOString();
  const source = live
    ? "API autenticada"
    : "Demo ficticia (incluye escenarios activos)";
  const metadata = [
    stamp,
    source,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ];
  const metaHeaders = [
    "Generado en (UTC)",
    "Origen",
    "Zona horaria del calendario",
  ];
  let rows: (string | number)[][];
  if (kind === "commitments") {
    rows = [
      [
        "ID",
        "Proyecto",
        "Compromiso",
        "Responsable",
        "Vencimiento",
        "Estado",
        "Prioridad",
        "Filtro de proyecto",
        ...metaHeaders,
      ],
      ...commitments.map((item) => [
        item.id,
        item.project_name,
        item.title,
        item.assignee_name,
        item.due_date,
        labels[item.status],
        labels[item.priority],
        project,
        ...metadata,
      ]),
    ];
  } else if (kind === "events") {
    rows = [
      [
        "ID",
        "Identificador",
        "Tipo",
        "Endpoint",
        "Recibido en (UTC)",
        "Estado",
        "Intentos",
        "Filtro de endpoint",
        "Periodo de recepción",
        ...metaHeaders,
      ],
      ...events.map((item) => [
        item.id,
        item.external_id,
        item.event_type,
        item.endpoint_name,
        item.received_at,
        labels[item.status],
        item.attempt_count,
        endpoint,
        `Últimos ${days} días, calendario local`,
        ...metadata,
      ]),
    ];
  } else {
    const completed = commitments.filter(
      (item) => item.status === "completed",
    ).length;
    const delivered = events.filter(
      (item) => item.status === "delivered",
    ).length;
    const percent = (count: number, total: number) =>
      total ? `${Math.round((count / total) * 100)}%` : "Sin datos";
    const projectScope = `${project}; estado actual, sin filtro de fechas`;
    const eventScope = `${endpoint}; recepción en los últimos ${days} días, calendario local`;
    rows = [
      ["Aplicación", "Métrica", "Valor", "Alcance", ...metaHeaders],
      [
        "EkoTrack",
        "Compromisos",
        commitments.length,
        projectScope,
        ...metadata,
      ],
      ["EkoTrack", "Completados", completed, projectScope, ...metadata],
      [
        "EkoTrack",
        "Cumplimiento",
        percent(completed, commitments.length),
        projectScope,
        ...metadata,
      ],
      [
        "EkoTrack",
        "Vencidos",
        commitments.filter(isOverdue).length,
        projectScope,
        ...metadata,
      ],
      [
        "WebhookLab",
        "Eventos recibidos",
        events.length,
        eventScope,
        ...metadata,
      ],
      [
        "WebhookLab",
        "Actualmente procesados",
        delivered,
        eventScope,
        ...metadata,
      ],
      [
        "WebhookLab",
        "Procesamiento",
        percent(delivered, events.length),
        eventScope,
        ...metadata,
      ],
    ];
  }
  return {
    filename: `${{ summary: "resumen", commitments: "compromisos", events: "eventos" }[kind]}-${stamp.slice(0, 10)}.csv`,
    content: toCsv(rows),
  };
}

export function downloadReport(report: ReturnType<typeof buildReport>) {
  const url = URL.createObjectURL(
    new Blob([report.content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = report.filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
