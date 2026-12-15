function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function sum(a, f) {
  return a.reduce((s, x) => s + f(x), 0);
}
export const example = {
  batches: [
    { id: "sync", arrival: 0, deadline: 4, units: 12 },
    { id: "notify", arrival: 3, deadline: 3, units: 2 },
  ],
  capacity: [
    { tick: 3, normal: 3, surge: 7 },
    { tick: 4, normal: 3, surge: 7 },
  ],
};
export function analyze({ batches, capacity }) {
  unique(batches, "id");
  unique(capacity, "tick");
  check(
    batches.length <= 20000 && capacity.length <= 20000,
    "At most 20,000 batches and 20,000 capacity ticks.",
  );
  for (let b of batches) {
    nat(b.deadline, nat(b.arrival));
    nat(b.units);
  }
  const ticks = capacity.slice().sort((a, b) => a.tick - b.tick),
    capacityPlan = [],
    newSlots = [];
  let utilization = [],
    outcomes = [],
    summary = [];
  for (let mode of ["normal", "surge"]) {
    // Each batch enters the heap once. A partially served batch stays at the root.
    // The input ordinal breaks equal deadlines, even when arrival order differs.
    const work = batches
      .map((b, ordinal) => ({ ...b, ordinal, left: b.units }))
      .sort((a, b) => a.deadline - b.deadline || a.ordinal - b.ordinal);
    const arrivals = work.slice().sort((a, b) => a.arrival - b.arrival);
    const earlier = (a, b) => a.deadline < b.deadline || (a.deadline === b.deadline && a.ordinal < b.ordinal);
    const pending = [];
    function enqueue(v) {
      let i = pending.length;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (!earlier(v, pending[parent])) break;
        pending[i] = pending[parent];
        i = parent;
      }
      pending[i] = v;
    }
    function remove() {
      const last = pending.pop();
      if (!pending.length) return;
      let i = 0;
      while (i * 2 + 1 < pending.length) {
        let j = i * 2 + 1;
        if (j + 1 < pending.length && earlier(pending[j + 1], pending[j])) j++;
        if (!earlier(pending[j], last)) break;
        pending[i] = pending[j];
        i = j;
      }
      pending[i] = last;
    }
    let arrival = 0;
    for (const r of ticks) {
      nat(r.tick);
      let free = nat(r[mode]);
      while (arrival < arrivals.length && arrivals[arrival].arrival <= r.tick) enqueue(arrivals[arrival++]);
      while (pending.length && free) {
        const b = pending[0];
        if (b.deadline < r.tick || b.left === 0) {
          remove();
          continue;
        }
        const done = Math.min(free, b.left);
        b.left -= done;
        free -= done;
        if (b.left === 0) remove();
      }
      utilization.push({
        mode,
        tick: r.tick,
        used: r[mode] - free,
        idle: free,
      });
    }
    const additions = new Map();
    for (const b of work)
      if (b.left) {
        let lo = 0,
          hi = ticks.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (ticks[mid].tick <= b.deadline) lo = mid + 1;
          else hi = mid;
        }
        const tick = ticks[lo - 1]?.tick;
        if (tick === undefined || tick < b.arrival)
          newSlots.push({
            mode,
            id: b.id,
            arrival: b.arrival,
            deadline: b.deadline,
            suggestedTick: b.deadline,
            units: b.left,
          });
        else additions.set(tick, (additions.get(tick) || 0) + b.left);
      }
    for (const r of ticks) {
      const extra = additions.get(r.tick) || 0;
      capacityPlan.push({
        mode,
        tick: r.tick,
        current: r[mode],
        extra,
        revised: r[mode] + extra,
        withinInputRange: r[mode] + extra <= 10000000,
      });
    }
    for (let b of work)
      outcomes.push({
        mode,
        id: b.id,
        arrival: b.arrival,
        deadline: b.deadline,
        completed: b.units - b.left,
        missed: b.left,
      });
    summary.push({
      mode,
      completed: sum(work, (b) => b.units - b.left),
      missed: sum(work, (b) => b.left),
    });
  }
  // Include every tick from either plan so a user can directly export a revised input.
  const calendar = new Map();
  function add(tick, mode, units) {
    if (!calendar.has(tick)) calendar.set(tick, { tick, normal: 0, surge: 0 });
    calendar.get(tick)[mode] += units;
  }
  for (const r of capacityPlan) add(r.tick, r.mode, r.revised);
  for (const r of newSlots) add(r.suggestedTick, r.mode, r.units);
  const revisedCalendar = Array.from(calendar.values())
    .sort((a, b) => a.tick - b.tick)
    .map((row) => ({ ...row, normalWithinRange: row.normal <= 1e7, surgeWithinRange: row.surge <= 1e7 }));
  const invalidTicks = revisedCalendar.filter((r) => !r.normalWithinRange || !r.surgeWithinRange).length;
  const replayCheck = [
    {
      ticks: revisedCalendar.length,
      invalidTicks,
      withinRowLimit: revisedCalendar.length <= 20000,
      withinCalendarLimits: revisedCalendar.length <= 20000 && !invalidTicks,
    },
  ];
  return { summary, outcomes, utilization, capacityPlan, newSlots, revisedCalendar, replayCheck };
}
