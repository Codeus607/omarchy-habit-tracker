// Run with: node --test test/
const test = require("node:test")
const assert = require("node:assert/strict")
const M = require("../Model.js")

const today = new Date(2026, 8, 30) // 2026-09-30

test("new file lists the default habits and today's empty row", () => {
  const text = M.newFileText(today)
  const model = M.parse(text)
  assert.deepEqual(model.habits, ["Meditate", "Journaling", "Fitness", "Stretching"])
  assert.match(text, /## 2026-09\n\n\| Date {7}\| Meditate \| Journaling \| Fitness \| Stretching \|/)
  assert.match(text, /\| 2026-09-30 \|/)
})

test("toggle on, then off, round-trips through the file", () => {
  let text = M.newFileText(today)
  text = M.toggle(text, "2026-09-30", "Fitness", today)
  assert.ok(M.isDone(M.parse(text), "2026-09-30", "fitness"))
  text = M.toggle(text, "2026-09-30", "Fitness", today)
  assert.ok(!M.isDone(M.parse(text), "2026-09-30", "Fitness"))
  assert.equal(text, M.newFileText(today))
})

test("serialize is stable (parse -> serialize is a fixed point)", () => {
  let text = M.newFileText(today)
  for (const [k, h] of [["2026-08-30", "Meditate"], ["2026-09-02", "Fitness"], ["2026-09-30", "Journaling"]])
    text = M.toggle(text, k, h, today)
  assert.equal(M.serialize(M.parse(text), today), text)
})

test("rows run continuously from first tracked day, newest month first", () => {
  let text = M.newFileText(today)
  text = M.toggle(text, "2026-08-30", "Meditate", today)
  const sep = text.indexOf("## 2026-09"), aug = text.indexOf("## 2026-08")
  assert.ok(sep > 0 && aug > sep)
  assert.match(text, /\| 2026-08-31 \|/)       // gap day still gets a row
  assert.match(text, /\| 2026-09-01 \|/)
  assert.doesNotMatch(text, /2026-08-29/)       // nothing before first mark
})

test("hand edits: accepts x/X/✓, Obsidian links, extra notes kept", () => {
  const text = [
    "# Habits", "", "## Habits", "- Meditate", "- fitness", "",
    "## 2026-09", "",
    "| Date | Meditate | Fitness |",
    "|---|---|---|",
    "| [[2026-09-28]] | X | ✓ |",
    "| 2026-09-29 |  | x |",
    "",
    "Felt great this month.",
  ].join("\n")
  const model = M.parse(text)
  assert.ok(M.isDone(model, "2026-09-28", "Meditate"))
  assert.ok(M.isDone(model, "2026-09-28", "Fitness"))
  assert.ok(M.isDone(model, "2026-09-29", "Fitness"))
  assert.ok(!M.isDone(model, "2026-09-29", "Meditate"))
  const out = M.serialize(model, today)
  assert.match(out, /Felt great this month\./)
  assert.match(out, /\| Date {7}\| Meditate \| fitness \|/)
})

test("removed habit keeps its history; new habit only in current month", () => {
  let text = [
    "## Habits", "- Meditate", "- Read", "",
    "## 2026-08", "| Date | Meditate | Read |", "|-|-|-|", "| 2026-08-31 | x | x |",
  ].join("\n")
  text = text.replace("- Read", "- Fitness")        // user swaps Read -> Fitness
  const out = M.serialize(M.parse(text), today)
  const aug = out.slice(out.indexOf("## 2026-08"))
  const sep = out.slice(out.indexOf("## 2026-09"), out.indexOf("## 2026-08"))
  assert.match(aug, /\| Meditate \| Read \|/)       // old column + marks kept
  assert.doesNotMatch(aug, /Fitness/)               // no new column in old month
  assert.match(sep, /\| Meditate \| Fitness \|/)
  assert.doesNotMatch(sep, /Read/)                  // removed, no marks -> dropped
})

test("pipes in a habit name can't break the table", () => {
  const model = M.parse("## Habits\n- Read | Write\n")
  assert.deepEqual(model.habits, ["Read / Write"])
})

test("streak counts up to yesterday when today isn't done yet", () => {
  let text = M.newFileText(today)
  for (const k of ["2026-09-27", "2026-09-28", "2026-09-29"]) text = M.toggle(text, k, "Meditate", today)
  let model = M.parse(text)
  assert.equal(M.streak(model, "Meditate", today), 3)
  text = M.toggle(text, "2026-09-30", "Meditate", today)
  model = M.parse(text)
  assert.equal(M.streak(model, "Meditate", today), 4)
  assert.equal(M.countRecent(model, "Meditate", today, 30), 4)
  assert.equal(M.streak(model, "Fitness", today), 0)
})

test("lastDays spans month boundaries and DST", () => {
  const days = M.lastDays(new Date(2026, 2, 30), 30)   // across March DST
  assert.equal(days.length, 30)
  assert.equal(days[29], "2026-03-30")
  assert.equal(days[0], "2026-03-01")
  assert.equal(new Set(days).size, 30)
})

test("sections after the months are preserved", () => {
  const text = "## Habits\n- Meditate\n\n## 2026-09\n| Date | Meditate |\n|-|-|\n| 2026-09-30 | x |\n\n## Notes\nkeep me\n"
  const out = M.serialize(M.parse(text), today)
  assert.match(out, /## Notes\nkeep me\n$/)
  assert.equal(M.serialize(M.parse(out), today), out)
})
