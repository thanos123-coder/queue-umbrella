# Queue Umbrella

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Rehearse a pause in a background processing queue and compare ways to spend catch-up capacity.**

## Who would open it

A paused worker receives 12 jobs due by tick 4. Restoring three slots for two ticks still leaves six overdue. The team must choose when to add workers.

## Size the missing queue capacity

Two capacity plans both miss deadlines. A team needs the smallest practical addition to each published schedule, including when those extra units would have to be available. The final number of missed units alone cannot tell whether a batch has any eligible work slot at all.

Added an itemized capacity repair for each mode and isolated batches that need a new calendar tick.

Select `capacityPlan` in **Results**. Use revised for the chosen mode and check newSlots for batches with no eligible tick. Add those separate units at their suggested tick, combining coincident requests, then replay the amended schedule.

**Worked example** — Normal capacity needs 8 additional units at tick 4 to finish the sample. Surge needs no change.

## Research and comparison

* [AWS Builders’ Library · Queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) — A processing pause while arrivals continue can leave work too late to be useful. Completion time and available recovery capacity both matter.

* [Linux scheduler · Deadline scheduling](https://docs.kernel.org/scheduler/sched-deadline.html) — Earliest deadline first prioritizes the job with the closest deadline. The kernel pairs it with additional bandwidth controls, which are outside this discrete capacity model.

The original replay is a discrete earliest-deadline queue under normal and surge plans. It shows what happened. A repair needs to assign the missed units to a legitimate tick, then replay to confirm that the revised schedule works.

## Design and verification for version 0.2

Provide a capacity purchase schedule per mode. Attach each missed quantity to the last listed slot in its inclusive service window. Flag cases requiring an entirely new tick separately and expose each revised capacity.

Sort capacity ticks, find the last eligible slot for every remainder by binary search and aggregate requested units by tick. The baseline uses all possible eligible units under earliest-deadline service for divisible integer batches. Each missed unit needs one extra service unit somewhere. A batch with no eligible tick cannot be rescued by increasing an existing one.

**Check this case** — The sample normal plan serves six of fourteen units. Add eight at tick 4 for sync and the rerun completes all fourteen. Surge needs no change. A one-tick batch outside the supplied calendar must be listed as needing a new slot.

Units are interchangeable and can be split without overhead. The recommendation minimizes added units under this model. It does not choose the least expensive staffing pattern or schedule non-preemptible jobs.

**Implementation limits** — This assumes interchangeable service units and no setup overhead. Revised values above ten million require a smaller modeling unit or a split case.

## Follow-up review

Created a combined normal and surge calendar that merges all extra slots at each tick and checks the cap after aggregation. A deadline priority queue lets sparse calendars replay without visiting every batch at every tick.

Check withinCalendarLimits in replayCheck for the 20,000-tick cap and both capacity ranges. If it passes, copy tick, normal and surge from revisedCalendar into capacity and replay to check the revised schedule.

**Regression case** — Two batches without a tick share a single 13-unit slot. Replaying the combined calendar meets both deadlines. A combined 10,000,005 units raises the range warning.

The calendar repairs missed units using the current allocation order. It does not minimize the number of added ticks or staff cost. The overall workspace file size limit still applies.

## Alternate example · Workers arrive after both deadlines

Move tick 3 capacity to tick 5. Only tick 4 can still serve jobs, so normal capacity misses 11 and surge misses 7, including both notifications in each case.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `summary` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Compare idle ticks with the batch window. Capacity at the deadline can still help, while capacity one tick later cannot.

## Why build a separate tool

Identify which batches will miss their deadlines under each proposed worker calendar.

Try that task with [temporalio/temporal](https://github.com/temporalio/temporal) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`queue simulation stars:>=1000`](https://github.com/search?type=repositories&q=queue+simulation+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`backlog simulator stars:1..999`](https://github.com/search?type=repositories&q=backlog+simulator+stars%3A1..999) returned 3 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`batches`** — id is unique, arrival and deadline are integer ticks, units is the number of jobs.

* **`capacity`** — tick is unique, normal and surge are alternative worker capacities for this tick.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

At each supplied tick admit pending work and serve earliest deadlines first with stable ties. Work arriving at the deadline can still run. Expire unserved units after the last eligible slot. Compare the same batches under both calendars.

## What to do with the result

Compare per-batch completions, misses and capacity use. Shift the temporary capacity to an earlier tick and check which deadlines benefit.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`batches`** — `id` (string), `arrival` (number), `deadline` (number), `units` (number)

* **`capacity`** — `tick` (number), `normal` (number), `surge` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 2 → 2 rows. `mode`, `completed`, `missed`.

* **`outcomes`** · 4 → 4 rows. `mode`, `id`, `arrival`, `deadline`, `completed`, `missed`.

* **`utilization`** · 4 → 4 rows. `mode`, `tick`, `used`, `idle`.

* **`capacityPlan`** · 4 → 4 rows. `mode`, `tick`, `current`, `extra`, `revised`, `withinInputRange`.

* **`newSlots`** · 0 → 2 rows. `mode`, `id`, `arrival`, `deadline`, `suggestedTick`, `units`.

* **`revisedCalendar`** · 2 → 3 rows. `tick`, `normal`, `surge`, `normalWithinRange`, `surgeWithinRange`.

* **`replayCheck`** · 1 → 1 rows. `ticks`, `invalidTicks`, `withinRowLimit`, `withinCalendarLimits`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Each unit uses a single slot. Missing ticks provide no capacity. The simulation assumes all arrivals are known.

## Acceptance cases

A job at its deadline can complete. Zero available capacity misses everything. Completed plus missed equals supplied work.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Earliest expiry
* No slots
* Late arrival
* A single-tick batch retains its window when capacity comes late
* The proposed capacity completes both batches
* Jobs outside the supplied calendar need a new tick
* Repairs conserve every missed unit and survive earliest deadline replay
* Coincident proposals merge alongside the existing ticks and replay cleanly
* Disjoint windows replay beyond three million possible batch and tick pairs
* Earlier input wins an equal deadline even if it arrives later
* A calendar exceeding the number of input rows is flagged as a whole

## Pilot before broader release

Replay one actual pause and compare missed units predicted by each calendar with a manual reconstruction.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
