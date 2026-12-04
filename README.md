# THE SYSTEM — v0.5.8 Sub-Objectives

This is an incremental update from the **v0.5.7 Clean Restore**, which was rebuilt directly from the user's preferred v0.5.3 ZIP.

## Visual lock

The original `style.css`, `native-input.css`, app icons, quote library, colors, typography, glitch effects, transitions, and existing layouts are **byte-for-byte unchanged**. A new, isolated `subtasks.css` adds only the requested expandable-sub-objective controls and scan/glitch opening effects specifically for the **Create/Edit Quest** and **Profile & Settings** dialogs. The actual dialog touch targets stay stationary.

## What's new

- **Optional sub-objectives for DAILY quests.** In **Quests → Add Quest** (or edit an existing daily quest), tap **+ ADD** in the new SUB-OBJECTIVES section. Each objective has its own name, goal, unit, and increment per tap, using the normal iPhone keyboard.
- Grouped quest cards initially appear **collapsed** with a `0 / N` progress label. Tap the row to expand and track each child separately with +/- or manual number entry.
- The **parent quest awards XP once** when **all sub-objectives** are finished. Correcting a completed sub-objective below its goal reopens the quest and reverses that day's XP, exactly like normal daily-quest corrections. Completion events, ranks, achievements and streaks continue using parent-level completion.
- Child progress is stored per local calendar day in the optional `subtaskProgress` field. Progress resets naturally at local midnight just like normal daily quests.
- Existing daily quests **remain unchanged** until manually edited. Weekly Boss quests continue unchanged.
- Two requested additions: an animated holographic glitch sweep over the **Quest Editor** and **Profile/Settings** on opening. These overlays have `pointer-events: none` and do not move the form controls.

## Example: replace four exercise quests with one grouped quest

Parent: **PHYSICAL TRAINING**, category FITNESS, XP 100 (or the XP reward you prefer)

1. Push-ups — target 100, increment 10, unit `reps`
2. Crunches — target 100, increment 10, unit `reps`
3. Go to gym — target 1, increment 1, unit `visit`
4. Cardio exercises — target 2, increment 1, unit `exercises`

Keep Bible Reading as a separate daily quest, if desired. **Do not delete or edit your five existing daily quests until you are happy with the new group.** XP already earned on previous dates is retained. Editing a quest's objectives can recalculate that quest's *current-day* completion status.

## Saves and safety

- Unchanged IndexedDB database: `system-quests-data`
- Unchanged object-store key: `player-progress`
- Existing quest IDs, past completion history, XP, titles, achievements, weekly Bosses, and settings load as before. Old backups without `subtaskProgress` are supported.
- Export your JSON backup before updating. Updating hosted files does not require uninstalling the iPhone app.
- Service worker cache renamed to `system-quests-v5-8-subquests` with versioned URLs for `app.js`, both existing CSS files, and the new stylesheet.

## Updating from iPhone or computer

1. Export a progress backup from **Profile → Settings** and save it to Files/iCloud Drive.
2. Extract the ZIP.
3. Upload **all extracted files to the root** of your GitHub Pages repository, **including `subtasks.css`**. Do not upload only the ZIP or the containing folder.
4. Commit, wait for GitHub Pages to deploy, and reopen the *existing* home-screen app; do not remove it.
5. Check for `V.05.8` in the header.

## Validation

- `node --check app.js` passes.
- Isolated JavaScript logic tests passed: legacy backup migration, sub-objective progress, parent XP awarded once, correction/reversal, save/restore round-trip, quest creation/editing with stable child IDs, and collapse markup.
- Original visual files were compared byte-for-byte to the v0.5.7 ZIP.
- This container's browser is managed with local and file URLs blocked, so **physical iPhone tap/scroll/animation behavior has not been verified**. Test the updated editor and dropdowns on the device before treating it as final.
