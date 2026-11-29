# Habit Tracker for Omarchy

A bar plugin for [Omarchy](https://omarchy.org): one small square per habit
in the center of the bar, lit in your theme's accent color once that habit
is done today. Click it to open a 30-day panel where you check habits off
and see counts and streaks.

The whole history lives in **a plain markdown file you own**. The plugin
itself keeps no state, so removing it or breaking it never touches
your history.

![The habit squares in the bar, with the 30-day panel open](preview.png)

## Install

```
omarchy plugin add https://github.com/Codeus607/omarchy-habit-tracker --enable
```

Update later with `omarchy plugin update local.habit-tracker`.

**Requirements:** Omarchy with the Quickshell-based shell. No other
dependencies. [Obsidian](https://obsidian.md) is optional: the panel's file
button uses it to open `Habits.md`, and the plugin works fine without it.

**License:** MIT, see [LICENSE](LICENSE).

## Using it

**Bar** (display only)
- The squares show today's status. **Click anywhere** on them to open the panel.
- **Hover** over a square to see the habit name, today's status and the current streak.

**Panel**
- One row per habit, showing a strip of the last 30 days (oldest on the
  left, today on the right, outlined brighter), a `done/30` count, and the current streak (󰈸).
- **Only today and yesterday can be checked off.** They're the two brighter
  outlined squares on the right. Older days are read-only. To fix one of
  those, edit `Habits.md` by hand.
- Keyboard: arrows (or `hjkl`) move a cursor between today and yesterday,
  then Enter/Space toggles that square. Enter does nothing until you've
  moved the cursor, so a stray keypress while the panel has focus can't
  change anything.
- Top right: the file icon opens `Habits.md` in Obsidian
  (via an `obsidian://open` link), and **✕** closes the panel (Escape works too).

Streaks count consecutive done days ending today. If today isn't done yet,
the streak counts up to yesterday, so it doesn't drop to 0 every morning.

## The history file

By default: `~/Documents/Habits.md` (put it in an Obsidian vault to sync it;
see below to change the path).

```markdown
# Habits

## Habits

- Meditate
- Journaling
- Fitness
- Stretching

## 2026-09

| Date       | Meditate | Journaling | Fitness | Stretching |
|------------|----------|------------|---------|------------|
| 2026-09-29 | x        |            | x       |            |
| 2026-09-30 | x        | x          |         |            |
```

- **The `## Habits` list defines your habits.** Edit it by hand to add,
  remove or reorder them. The bar updates within about a second.
- **Months are newest first.** There's one row per day, starting from the first day you
  tracked anything, so missed days show up as empty rows.
- **Editing by hand is fine.** `x`, `X`, `✓`, `yes` and `done` all count as done, and
  `[[2026-09-30]]` Obsidian-style dates work in the Date column.
- **Removing a habit** hides it from the bar, but its past `x` marks stay in
  the tables. **Adding a habit** adds a column from the current month on, not to
  older months.
- **Renaming** counts as a new habit, unless you also rename that column in the
  older tables.
- **Your notes are kept.** Anything above the first `## YYYY-MM` heading is never
  touched. Notes written under a month (outside its table) are kept below that
  month's table. Other `##` sections placed after the months are kept too.
- **Writes are atomic.** The plugin writes a temp file, then renames it, so a crash mid-save
  can't leave a half-written file. It always rereads the file before
  changing it, so your hand edits are never overwritten. If the file can't
  be read, it refuses to write and shows `⚠ Habits` in the bar instead.
- **First run:** if the file doesn't exist, it's created with the four default habits.

To use a different file, set it on the widget's entry in
`~/.config/omarchy/shell.json`:

```json
{ "id": "local.habit-tracker", "file": "~/Documents/somewhere/Habits.md" }
```

## Installing from a local copy

If you're editing the code yourself, the installed copy is
`~/.config/omarchy/plugins/local.habit-tracker/` (symlinks aren't allowed,
so it's a real copy):

```
cp manifest.json LICENSE Model.js BarWidget.qml Panel.qml ~/.config/omarchy/plugins/local.habit-tracker/
omarchy plugin validate ~/.config/omarchy/plugins/local.habit-tracker
omarchy plugin enable local.habit-tracker center
omarchy-restart-shell
```

**Important:** the shell caches a plugin's QML files, so after editing,
run `omarchy-restart-shell`. Neither the hot reload nor `rescanPlugins`
picks up changes to `Panel.qml`/`Model.js`.

Optional keybinding for the panel: `omarchy-shell local.habit-tracker toggle`.

Every write is logged, which helps trace an unexpected change:
`journalctl --user | grep local.habit-tracker`.

## Uninstall

```
omarchy plugin remove local.habit-tracker
```

`Habits.md` is not touched.

## Files

- `Model.js`: all the date and markdown logic (parse, toggle, write,
  streaks). Plain JS with no Qt, tested with `node --test test/*.test.js`.
- `BarWidget.qml`: the bar squares. It owns the file (reads it, watches it, writes it).
- `Panel.qml`: the 30-day view. It reads and writes through the bar widget.
- `test/model.test.js`: unit tests for `Model.js`.
