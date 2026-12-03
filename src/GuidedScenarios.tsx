import { useState } from "react";
import { ArrowRight, Check, Route, RotateCcw } from "lucide-react";
import type { Commitment, Event } from "./types";
import type { ScenarioKind } from "./scenarios";

export default function GuidedScenarios({
  live,
  commitment,
  event,
  canCreateCommitment,
  canCreateEvent,
  onAction,
}: {
  live: boolean;
  commitment?: Commitment;
  event?: Event;
  canCreateCommitment: boolean;
  canCreateEvent: boolean;
  onAction: (kind: ScenarioKind, action: "next" | "reset") => void;
}) {
  const [kind, setKind] = useState<ScenarioKind>("event");
  const step =
    kind === "event"
      ? !event
        ? -1
        : event.status === "pending"
          ? 0
          : event.status === "retrying"
            ? 1
            : 2
      : !commitment
        ? -1
        : commitment.status === "pending"
          ? 0
          : commitment.status === "in_progress"
            ? 1
            : 2;
  const labels =
    kind === "event"
      ? ["Evento recibido", "Primer intento: HTTP 503", "Reintento: HTTP 200"]
      : ["Compromiso vencido", "Trabajo en curso", "Cumplimiento registrado"];
  const descriptions =
    kind === "event"
      ? [
          "El evento está pendiente. Aumentó el total de eventos recibidos.",
          "El proveedor simulado falló. El evento espera un reintento.",
          "El segundo intento se procesó. La tasa de procesamiento ya refleja el resultado.",
        ]
      : [
          "El compromiso está pendiente y vencido. Aumentó el contador de vencidos.",
          "El trabajo está en curso. Sigue vencido hasta registrar su cumplimiento.",
          "El compromiso está completado. Mejoró el cumplimiento y disminuyeron los vencidos.",
        ];
  const actions =
    kind === "event"
      ? [
          "Crear evento de prueba",
          "Simular primer intento",
          "Procesar reintento",
        ]
      : [
          "Crear compromiso de prueba",
          "Iniciar trabajo",
          "Completar compromiso",
        ];
  const available = kind === "event" ? canCreateEvent : canCreateCommitment;
  return (
    <details className="guided-scenarios">
      <summary>
        <Route size={20} aria-hidden="true" />
        <span>Escenarios guiados</span>
        <small>Aprende explorando</small>
      </summary>
      <div className="guide-body">
        {live ? (
          <p className="metrics-note">
            Estos recorridos funcionan en la demo ficticia. Cierra la sesión API
            para explorarlos.
          </p>
        ) : (
          <>
            <p className="metrics-note">
              Cada recorrido añade un registro ficticio y actualiza las
              métricas. Puedes retirarlo al terminar; tus otros registros se
              conservan.
            </p>
            <div className="guide-options" aria-label="Elegir escenario">
              <button
                aria-pressed={kind === "event"}
                onClick={() => setKind("event")}
              >
                <strong>Recuperar un evento</strong>
                <span>Del error al procesamiento correcto</span>
              </button>
              <button
                aria-pressed={kind === "commitment"}
                onClick={() => setKind("commitment")}
              >
                <strong>Completar un compromiso</strong>
                <span>Del vencimiento al cumplimiento</span>
              </button>
            </div>
            <ol className="guide-steps" aria-label="Pasos del escenario">
              {labels.map((label, index) => (
                <li
                  key={label}
                  aria-current={index === step ? "step" : undefined}
                  className={index <= step ? "guide-step-done" : ""}
                >
                  <span aria-hidden="true">
                    {index <= step ? <Check size={16} /> : index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
            <p className="guide-explanation" role="status">
              {step < 0
                ? "Listo para comenzar. Los filtros se mostrarán en su vista general al avanzar."
                : descriptions[step]}
            </p>
            {!available && (
              <p className="metrics-note">
                Crea primero{" "}
                {kind === "event"
                  ? "un endpoint en WebhookLab"
                  : "un proyecto en EkoTrack"}{" "}
                para comenzar.
              </p>
            )}
            <div className="guide-actions">
              {step < 2 && (
                <button
                  className="button primary"
                  disabled={!available}
                  onClick={() => onAction(kind, "next")}
                >
                  {actions[step + 1]}
                  <ArrowRight size={17} />
                </button>
              )}
              {step >= 0 && (
                <button
                  className="button outline"
                  onClick={() => onAction(kind, "reset")}
                >
                  <RotateCcw size={16} />
                  Retirar datos del escenario
                </button>
              )}
              {step === 2 && (
                <span className="guide-complete">
                  <Check size={17} />
                  Recorrido completado
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </details>
  );
}
