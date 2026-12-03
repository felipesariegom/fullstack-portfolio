import type { Commitment, Project, Endpoint, Event } from "./types";
export function relativeDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function isOverdue(c: Pick<Commitment, "due_date" | "status">) {
  return c.status !== "completed" && c.due_date < relativeDate(0);
}
export const demoProjects: Project[] = [
  {
    id: 1,
    name: "Parque solar Los Aromos",
    location: "Región de Coquimbo",
    description: "Seguimiento ambiental de operación y mantenimiento.",
    owner: 1,
  },
  {
    id: 2,
    name: "Planta de tratamiento Río Claro",
    location: "Región del Maule",
    description: "Control de agua, residuos y compromisos de operación.",
    owner: 1,
  },
  {
    id: 3,
    name: "Centro logístico El Arrayán",
    location: "Región Metropolitana",
    description: "Monitoreo y gestión ambiental del centro logístico.",
    owner: 1,
  },
];
const titles = [
  "Monitoreo de calidad de agua",
  "Informe de gestión de residuos",
  "Inspección de barreras acústicas",
  "Registro de consumo energético",
  "Plan de restauración vegetal",
  "Actualización de matriz ambiental",
  "Muestreo de material particulado",
  "Capacitación de manejo de residuos",
];
export const demoCommitments: Commitment[] = titles.map((title, i) => ({
  id: i + 1,
  project: (i % 3) + 1,
  project_name: demoProjects[i % 3].name,
  title,
  description:
    "Registrar el cumplimiento del compromiso y adjuntar los antecedentes de respaldo para su revisión.",
  assignee: (i % 2) + 1,
  assignee_name: i % 2 ? "María Torres" : "Felipe",
  due_date: relativeDate([-2, 2, 5, 8, -5, 14, 3, 20][i]),
  status: (
    [
      "pending",
      "in_progress",
      "pending",
      "completed",
      "completed",
      "pending",
      "in_progress",
      "completed",
    ] as const
  )[i],
  priority: (
    [
      "high",
      "high",
      "medium",
      "low",
      "medium",
      "medium",
      "high",
      "low",
    ] as const
  )[i],
  evidence: [],
  history: [
    {
      id: i + 1,
      actor_name: "Felipe",
      message: "Compromiso creado.",
      created_at: new Date().toISOString(),
    },
  ],
}));
export const demoEndpoints: Endpoint[] = [
  { id: "demo-logistics", name: "Proveedor logístico" },
  { id: "demo-billing", name: "Facturación de pruebas" },
];
export const demoEvents: Event[] = Array.from({ length: 7 }, (_, i) => {
  const ok = i !== 2 && i !== 4;
  const received = new Date();
  received.setDate(received.getDate() - [0, 1, 1, 2, 3, 5, 6][i]);
  const stamp = received.toISOString();
  return {
    id: i + 1,
    endpoint: demoEndpoints[i % 2].id,
    endpoint_name: demoEndpoints[i % 2].name,
    external_id: "evt_demo_" + String(2048 + i),
    event_type: i % 2 ? "invoice.created" : "shipment.updated",
    payload: {
      type: i % 2 ? "invoice.created" : "shipment.updated",
      data: { reference: "DEMO-" + (2048 + i) },
      simulate_failures: i === 4 ? 5 : i === 2 ? 1 : 0,
    },
    status: i === 4 ? "failed" : i === 2 ? "retrying" : "delivered",
    attempt_count: i === 4 ? 5 : 1,
    next_attempt_at: stamp,
    received_at: stamp,
    attempts: Array.from({ length: i === 4 ? 5 : 1 }, (_, j) => ({
      number: j + 1,
      status_code: ok ? 200 : 503,
      message: ok
        ? "Evento procesado por el proveedor simulado."
        : "Proveedor simulado no disponible.",
      created_at: stamp,
    })),
  };
});
export function advanceEvent(event: Event): Event {
  if (
    event.status === "delivered" ||
    event.status === "failed" ||
    event.attempt_count >= 5
  )
    return event;
  const number = event.attempt_count + 1;
  const fail = number <= Number(event.payload.simulate_failures || 0);
  return {
    ...event,
    attempt_count: number,
    status: fail ? (number >= 5 ? "failed" : "retrying") : "delivered",
    attempts: [
      ...event.attempts,
      {
        number,
        status_code: fail ? 503 : 200,
        message: fail
          ? "Proveedor simulado no disponible."
          : "Evento procesado por el proveedor simulado.",
        created_at: new Date().toISOString(),
      },
    ],
  };
}
