# Changes

## 0.2.0 · 15 December 2026

Added an itemized capacity repair for each mode and isolated batches that need a new calendar tick.

Normal capacity needs 8 additional units at tick 4 to finish the sample. Surge needs no change.

Created a combined normal and surge calendar that merges all extra slots at each tick and checks the cap after aggregation. A deadline priority queue lets sparse calendars replay without visiting every batch at every tick.

Two batches without a tick share a single 13-unit slot. Replaying the combined calendar meets both deadlines. A combined 10,000,005 units raises the range warning.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Rehearse a pause in a background processing queue and compare ways to spend catch-up capacity. Includes offline editing, example inputs, CLI, result exports and automated checks.
