import { describe, it, expect } from "vitest";
import { advanceEvent, demoEvents, isOverdue, relativeDate } from "./demo";
describe("Portfolio simulations", () => {
  it("never marks completed commitments as overdue", () => {
    expect(isOverdue({ status: "completed", due_date: "2000-01-01" })).toBe(
      false,
    );
    expect(isOverdue({ status: "pending", due_date: "2000-01-01" })).toBe(true);
    expect(isOverdue({ status: "pending", due_date: relativeDate(0) })).toBe(
      false,
    );
  });
  it("recovers a transient provider failure", () => {
    const event = demoEvents.find((e) => e.status === "retrying")!;
    const next = advanceEvent(event);
    expect(next.status).toBe("delivered");
    expect(next.attempt_count).toBe(2);
    expect(event.attempt_count).toBe(1);
  });
  it("does not retry terminal events", () => {
    const failed = demoEvents.find((e) => e.status === "failed")!;
    expect(advanceEvent(failed)).toBe(failed);
    const delivered = demoEvents[0];
    expect(advanceEvent(delivered)).toBe(delivered);
  });
});
