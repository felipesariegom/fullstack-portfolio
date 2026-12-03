import type { Commitment, Endpoint, Event, Project } from "./types";
import { advanceEvent, relativeDate } from "./demo";

export const SCENARIO_COMMITMENT_ID = -9001;
export const SCENARIO_EVENT_ID = -9002;
export type ScenarioKind = "commitment" | "event";

export function nextScenarioCommitment(
  current: Commitment | undefined,
  project: Project,
): Commitment {
  const stamp = new Date().toISOString();
  if (!current)
    return {
      id: SCENARIO_COMMITMENT_ID,
      project: project.id,
      project_name: project.name,
      title: "Escenario guiado: recuperar un compromiso vencido",
      description:
        "Registro ficticio del recorrido guiado. Puedes retirarlo desde Métricas.",
      assignee: 1,
      assignee_name: "Felipe",
      due_date: relativeDate(-2),
      status: "pending",
      priority: "high",
      evidence: [],
      history: [
        {
          id: 1,
          actor_name: "Demo guiada",
          message: "Compromiso de ejemplo creado con vencimiento pasado.",
          created_at: stamp,
        },
      ],
    };
  if (current.status === "completed") return current;
  const status = current.status === "pending" ? "in_progress" : "completed";
  return {
    ...current,
    status,
    history: [
      ...current.history,
      {
        id: current.history.length + 1,
        actor_name: "Demo guiada",
        message:
          status === "completed"
            ? "Estado actualizado a Completado."
            : "Estado actualizado a En curso.",
        created_at: stamp,
      },
    ],
  };
}

export function nextScenarioEvent(
  current: Event | undefined,
  endpoint: Endpoint,
): Event {
  if (current) return advanceEvent(current);
  const stamp = new Date().toISOString();
  return {
    id: SCENARIO_EVENT_ID,
    endpoint: endpoint.id,
    endpoint_name: endpoint.name,
    external_id: "guided-recovery",
    event_type: "demo.recovery",
    payload: { simulate_failures: 1, source: "guided-demo" },
    status: "pending",
    attempt_count: 0,
    next_attempt_at: stamp,
    received_at: stamp,
    attempts: [],
  };
}
