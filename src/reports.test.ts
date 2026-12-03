import { describe, expect, it } from "vitest";
import { buildReport, toCsv } from "./reports";
import { demoCommitments, demoEvents } from "./demo";

describe("CSV reports", () => {
  it("preserves Unicode, commas, quotes and multiline text", () => {
    expect(toCsv([["María", 'Un "título", útil', "línea 1\nlínea 2", 3]])).toBe(
      '\uFEFF"María","Un ""título"", útil","línea 1\nlínea 2","3"\r\n',
    );
  });
  it("neutralizes formula prefixes including leading whitespace", () => {
    for (const value of [
      "=1+1",
      "+SUM(A1)",
      "-1+1",
      "@SUM(A1)",
      "  =1+1",
      "\tvalue",
      "\rvalue",
      "\nvalue",
    ])
      expect(toCsv([[value]])).toContain(`"'${value}"`);
    expect(toCsv([[-12]])).toBe('\uFEFF"-12"\r\n');
  });
  it("exports only supplied records and describes scope and origin", () => {
    const context = {
      commitments: [demoCommitments[0]],
      events: [demoEvents[0]],
      project: "Proyecto seleccionado",
      endpoint: "Endpoint seleccionado",
      days: 30,
      live: false,
      now: new Date("2026-12-03T12:00:00Z"),
    };
    const report = buildReport("events", context);
    expect(report.filename).toBe("eventos-2026-12-03.csv");
    expect(report.content).toContain("evt_demo_2048");
    expect(report.content).not.toContain("evt_demo_2049");
    expect(report.content).toContain("Últimos 30 días");
    expect(report.content).toContain("Demo ficticia");
    expect(report.content).not.toContain("simulate_failures");
    expect(
      buildReport("summary", { ...context, live: true }).content,
    ).toContain("API autenticada");
  });
  it("does not invent percentages for empty datasets", () => {
    const context = {
      commitments: [],
      events: [],
      project: "Todos",
      endpoint: "Todos",
      days: 7,
      live: false,
    };
    expect(buildReport("summary", context).content).toContain("Sin datos");
    expect(
      buildReport("events", context).content.trim().split("\r\n"),
    ).toHaveLength(1);
  });
});
