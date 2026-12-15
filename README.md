# Queue Umbrella

Rehearse a pause in a background processing queue and compare ways to spend catch-up capacity.

A paused worker receives 12 jobs due by tick 4. Restoring three slots for two ticks still leaves six overdue. The team must choose when to add workers.

## Size the missing queue capacity

Added an itemized capacity repair for each mode and isolated batches that need a new calendar tick. Normal capacity needs 8 additional units at tick 4 to finish the sample. Surge needs no change.

Created a combined normal and surge calendar that merges all extra slots at each tick and checks the cap after aggregation. A deadline priority queue lets sparse calendars replay without visiting every batch at every tick.

![Queue Umbrella offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `capacityPlan` in Results. Use revised for the chosen mode and check newSlots for batches with no eligible tick. Add those separate units at their suggested tick, combining coincident requests, then replay the amended schedule.

Check withinCalendarLimits in replayCheck for the 20,000-tick cap and both capacity ranges. If it passes, copy tick, normal and surge from revisedCalendar into capacity and replay to check the revised schedule.

This assumes interchangeable service units and no setup overhead. Revised values above ten million require a smaller modeling unit or a split case. The calendar repairs missed units using the current allocation order. It does not minimize the number of added ticks or staff cost. The overall workspace file size limit still applies.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Workers arrive after both deadlines** — Move tick 3 capacity to tick 5. Only tick 4 can still serve jobs, so normal capacity misses 11 and surge misses 7, including both notifications in each case.

Choose **Compare examples** to load the second case and inspect `summary`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Compare idle ticks with the batch window. Capacity at the deadline can still help, while capacity one tick later cannot.

## Input reference

- **`batches`** · id is unique, arrival and deadline are integer ticks, units is the number of jobs.
  
  Headers — `id`, `arrival`, `deadline`, `units`
- **`capacity`** · tick is unique, normal and surge are alternative worker capacities for this tick.
  
  Headers — `tick`, `normal`, `surge`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 2 sample rows
- `outcomes` · 4 sample rows
- `utilization` · 4 sample rows
- `capacityPlan` · 4 sample rows
- `newSlots` · 0 sample rows
- `revisedCalendar` · 2 sample rows
- `replayCheck` · 1 sample rows

First row of `capacityPlan` from the included example

```json
{
  "mode": "normal",
  "tick": 3,
  "current": 3,
  "extra": 0,
  "revised": 3,
  "withinInputRange": true
}
```

Compare per-batch completions, misses and capacity use. Shift the temporary capacity to an earlier tick and check which deadlines benefit.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv capacityPlan
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace batches=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `queue-umbrella --demo`. Remove it with `npm uninstall --global queue-umbrella`.

## Method and limits

At each supplied tick admit pending work and serve earliest deadlines first with stable ties. Work arriving at the deadline can still run. Expire unserved units after the last eligible slot. Compare the same batches under both calendars.

Each unit uses a single slot. Missing ticks provide no capacity. The simulation assumes all arrivals are known.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
