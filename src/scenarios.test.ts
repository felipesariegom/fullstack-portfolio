import { expect, it } from "vitest";
import { demoEndpoints, demoProjects, isOverdue } from "./demo";
import {
  nextScenarioCommitment,
  nextScenarioEvent,
  SCENARIO_COMMITMENT_ID,
  SCENARIO_EVENT_ID,
} from "./scenarios";

it("moves the guided event from pending through failure to recovery without mutating history", () => {
  const pending = nextScenarioEvent(undefined, demoEndpoints[0]);
  const failedAttempt = nextScenarioEvent(pending, demoEndpoints[0]);
  const delivered = nextScenarioEvent(failedAttempt, demoEndpoints[0]);
  expect(pending).toMatchObject({
    id: SCENARIO_EVENT_ID,
    status: "pending",
    attempt_count: 0,
  });
  expect(failedAttempt).toMatchObject({ status: "retrying", attempt_count: 1 });
  expect(delivered).toMatchObject({ status: "delivered", attempt_count: 2 });
  expect(delivered.attempts.map((item) => item.status_code)).toEqual([
    503, 200,
  ]);
  expect(pending.attempts).toHaveLength(0);
  expect(nextScenarioEvent(delivered, demoEndpoints[0])).toBe(delivered);
});

it("keeps a commitment overdue until completed and records each transition", () => {
  const pending = nextScenarioCommitment(undefined, demoProjects[0]);
  const working = nextScenarioCommitment(pending, demoProjects[0]);
  const done = nextScenarioCommitment(working, demoProjects[0]);
  expect(pending.id).toBe(SCENARIO_COMMITMENT_ID);
  expect(isOverdue(pending)).toBe(true);
  expect(isOverdue(working)).toBe(true);
  expect(isOverdue(done)).toBe(false);
  expect(done.history).toHaveLength(3);
  expect(pending.history).toHaveLength(1);
  expect(nextScenarioCommitment(done, demoProjects[0])).toBe(done);
});
