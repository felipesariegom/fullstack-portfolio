import type { Commitment, Event, Project } from "./types";

export function calendarKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function eventMetrics(
  events: Event[],
  days: number,
  endpoint = "all",
  now = new Date(),
) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const selected = events.filter((event) => {
    const stamp = new Date(event.received_at).getTime();
    return (
      (endpoint === "all" || event.endpoint === endpoint) &&
      stamp >= start.getTime() &&
      stamp <= now.getTime()
    );
  });
  const daily = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = calendarKey(date);
    const records = selected.filter(
      (event) => calendarKey(new Date(event.received_at)) === key,
    );
    return {
      key,
      label: date.toLocaleDateString("es-CL", {
        day: "numeric",
        month: "short",
      }),
      received: records.length,
      delivered: records.filter((event) => event.status === "delivered").length,
    };
  });
  return {
    selected,
    daily,
    delivered: selected.filter((event) => event.status === "delivered").length,
  };
}

export function projectMetrics(
  projects: Project[],
  commitments: Commitment[],
  project = "all",
) {
  return projects
    .filter((item) => project === "all" || String(item.id) === project)
    .map((item) => {
      const records = commitments.filter(
        (commitment) => commitment.project === item.id,
      );
      return {
        id: item.id,
        name: item.name,
        total: records.length,
        completed: records.filter((record) => record.status === "completed")
          .length,
        inProgress: records.filter((record) => record.status === "in_progress")
          .length,
        pending: records.filter((record) => record.status === "pending").length,
      };
    });
}

export function eventJourney(event: Event) {
  return [
    {
      key: "received",
      title: "Recibido",
      detail: new Date(event.received_at).toLocaleString("es-CL"),
      tone: "neutral",
    },
    ...[...event.attempts]
      .sort((a, b) => a.number - b.number)
      .map((attempt) => ({
        key: `attempt-${attempt.number}`,
        title: `Intento ${attempt.number}`,
        detail: `HTTP ${attempt.status_code}`,
        tone:
          attempt.status_code >= 200 && attempt.status_code < 300
            ? "success"
            : "failure",
      })),
    {
      key: "current",
      title: {
        pending: "Pendiente",
        retrying: "En reintento",
        delivered: "Procesado",
        failed: "Fallido",
      }[event.status],
      detail: "Estado actual",
      tone:
        event.status === "delivered"
          ? "success"
          : event.status === "failed"
            ? "failure"
            : "neutral",
    },
  ];
}

export function eventTypeLabel(type: string): string {
  return (
    {
      "shipment.updated": "Envío actualizado",
      "invoice.created": "Factura creada",
      "demo.recovery": "Recuperación de evento",
    }[type] ??
    type.replace(/[._-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
}
