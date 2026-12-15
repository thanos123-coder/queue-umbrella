import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("earliest expiry", () => {
  const x = structuredClone(example);
  let y = analyze(x);
  assert.equal(y.outcomes[0].completed, 2);
  assert.equal(y.summary[0].missed, 8);
  assert.equal(y.summary[1].missed, 0);
});
test("no slots", () => {
  const x = structuredClone(example);
  x.capacity = [];
  assert.equal(analyze(x).summary[0].missed, 14);
});
test("late arrival", () => {
  const x = structuredClone(example);
  x.batches[0].arrival = 5;
  assert.throws(() => analyze(x));
});

test("A single-tick batch retains its window when capacity comes late", () => {
  const x = structuredClone(example);
  x.capacity[0].tick = 5;
  const y = analyze(x).outcomes.filter((r) => r.id === "notify");
  assert.deepEqual(
    y.map((r) => [r.arrival, r.deadline, r.missed]),
    [
      [3, 3, 2],
      [3, 3, 2],
    ],
  );
});

test("the proposed capacity completes both batches", () => {
  const x = structuredClone(example);
  const y = analyze(x);
  assert.deepEqual(
    y.capacityPlan.map((r) => r.extra),
    [0, 8, 0, 0],
  );
  x.capacity[1].normal = y.capacityPlan[1].revised;
  assert.equal(analyze(x).summary[0].missed, 0);
});
test("jobs outside the supplied calendar need a new tick", () => {
  const x = structuredClone(example);
  x.batches.push({ id: "early", arrival: 1, deadline: 1, units: 3 });
  const y = analyze(x);
  assert.deepEqual(
    y.newSlots.map((r) => [r.mode, r.suggestedTick, r.units]),
    [
      ["normal", 1, 3],
      ["surge", 1, 3],
    ],
  );
});
test("repairs conserve every missed unit and survive earliest deadline replay", () => {
  for (let k = 0; k < 23; k++) {
    const x = {
      batches: Array.from({ length: 7 }, (_, i) => ({
        id: String(i),
        arrival: (i + k) % 3,
        deadline: 3 + (i % 2),
        units: (k * i) % 7,
      })),
      capacity: [
        { tick: 3, normal: k % 6, surge: 4 },
        { tick: 2, normal: 2, surge: 1 },
        { tick: 4, normal: 1, surge: 3 },
      ],
    };
    const y = analyze(x);
    for (const r of y.capacityPlan) x.capacity.find((c) => c.tick === r.tick)[r.mode] = r.revised;
    assert.equal(
      y.summary[0].missed,
      y.capacityPlan.filter((r) => r.mode === "normal").reduce((s, r) => s + r.extra, 0),
    );
    assert.ok(analyze(x).summary.every((r) => !r.missed));
  }
});

test("coincident proposals merge alongside the existing ticks and replay cleanly", () => {
  const x = {
    batches: [
      { id: "A", arrival: 2, deadline: 3, units: 8 },
      { id: "B", arrival: 3, deadline: 3, units: 5 },
    ],
    capacity: [{ tick: 4, normal: 10, surge: 15 }],
  };
  const r = analyze(x);
  assert.deepEqual(r.revisedCalendar[0], {
    tick: 3,
    normal: 13,
    surge: 13,
    normalWithinRange: true,
    surgeWithinRange: true,
  });
  assert.equal(r.revisedCalendar[1].surge, 15);
  assert.deepEqual(
    analyze({ ...x, capacity: r.revisedCalendar }).summary.map((row) => row.missed),
    [0, 0],
  );
  x.batches[0].units = 1e7;
  assert.equal(analyze(x).revisedCalendar[0].normalWithinRange, false);
});

test("disjoint windows replay beyond three million possible batch and tick pairs", () => {
  const batches = Array.from({ length: 1733 }, (_, i) => ({
    id: String(i),
    arrival: i,
    deadline: i,
    units: 1,
  }));
  const r = analyze({ batches, capacity: [] });
  assert.ok(r.replayCheck[0].withinCalendarLimits);
  const capacity = r.revisedCalendar.map(({ tick, normal, surge }) => ({ tick, normal, surge }));
  assert.deepEqual(
    analyze({ batches, capacity }).summary.map((row) => row.missed),
    [0, 0],
  );
});
test("earlier input wins an equal deadline even if it arrives later", () => {
  const batches = [
    { id: "A", arrival: 3, deadline: 4, units: 2 },
    { id: "B", arrival: 1, deadline: 4, units: 3 },
  ];
  const r = analyze({
    batches,
    capacity: [
      { tick: 1, normal: 0, surge: 1 },
      { tick: 3, normal: 1, surge: 2 },
    ],
  });
  assert.deepEqual(
    r.outcomes.map((v) => v.completed),
    [1, 0, 2, 1],
  );
});
test("a calendar exceeding the number of input rows is flagged as a whole", () => {
  const x = {
    batches: [{ id: "late", arrival: 20000, deadline: 20000, units: 1 }],
    capacity: Array.from({ length: 20000 }, (_, tick) => ({ tick, normal: 0, surge: 0 })),
  };
  assert.equal(analyze(x).replayCheck[0].withinCalendarLimits, false);
});
