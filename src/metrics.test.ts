import { describe, expect, it } from "vitest";
import { demoCommitments, demoEvents, demoProjects } from "./demo";
import {
  calendarKey,
  eventJourney,
  eventMetrics,
  eventTypeLabel,
  projectMetrics,
} from "./metrics";

describe("metrics aggregation", () => {
  it("includes local calendar boundaries, filters endpoints and excludes future/invalid timestamps", () => {
    const now = new Date(2026, 11, 3, 12);
    const event = demoEvents[0];
    const records = [
      { ...event, received_at: new Date(2026, 10, 27, 0).toISOString() },
      { ...event, received_at: new Date(2026, 10, 26, 23, 59).toISOString() },
      { ...event, received_at: new Date(2026, 11, 3, 13).toISOString() },
      { ...event, received_at: "invalid" },
      { ...event, received_at: now.toISOString(), endpoint: "other" },
    ];
    const result = eventMetrics(records, 7, event.endpoint, now);
    expect(result.selected).toHaveLength(1);
    expect(result.daily).toHaveLength(7);
    expect(result.daily[0]).toMatchObject({
      key: "2026-11-27",
      received: 1,
      delivered: 1,
    });
    expect(result.daily.at(-1)?.key).toBe(calendarKey(now));
    expect(result.daily.reduce((sum, day) => sum + day.received, 0)).toBe(1);
  });
  it("counts every commitment once and supports projects with no commitments", () => {
    const rows = projectMetrics(demoProjects, demoCommitments);
    expect(rows.reduce((sum, row) => sum + row.total, 0)).toBe(8);
    rows.forEach((row) =>
      expect(row.completed + row.inProgress + row.pending).toBe(row.total),
    );
    expect(projectMetrics(demoProjects, [], "1")[0]).toMatchObject({
      id: 1,
      total: 0,
      completed: 0,
    });
    expect(eventMetrics([], 30).daily.every((day) => day.received === 0)).toBe(
      true,
    );
  });
  it("orders only recorded attempts without changing their history", () => {
    const event = {
      ...demoEvents[4],
      attempts: [...demoEvents[4].attempts].reverse(),
    };
    const journey = eventJourney(event);
    expect(journey.map((step) => step.title)).toEqual([
      "Recibido",
      "Intento 1",
      "Intento 2",
      "Intento 3",
      "Intento 4",
      "Intento 5",
      "Fallido",
    ]);
    expect(event.attempts[0].number).toBe(5);
    expect(journey.filter((step) => step.tone === "failure")).toHaveLength(6);
  });
  it("translates event types into readable Spanish labels", () => {
    expect(eventTypeLabel("shipment.updated")).toBe("Envío actualizado");
    expect(eventTypeLabel("invoice.created")).toBe("Factura creada");
    expect(eventTypeLabel("unknown.event")).toBe("Unknown Event");
  });
});
