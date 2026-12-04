# THE SYSTEM — v0.5.10 | Balanced Quotes & Home Spectrum

This update starts from **THE SYSTEM v0.5.9**. It is intentionally limited to the user's two requested changes: a more balanced quote rotation and richer, consistent holographic typography/color **on Home only**.

## Changes

1. **Balanced quote shuffle**: The supplied library contains 47 anime-character quotes (Lelouch and Sung Jinwoo) and 12 real-world quotes. Version 0.5.9 randomized over all 59 individual records, giving anime quotes approximately 80% of positions despite correct shuffling. The new selection makes one randomized real-world quote the first quote on an upgrade/new day, then alternates source categories (character/real-world) while independently shuffling entries within each category. Quotes do not repeat until their source category exhausts a randomized cycle. The opening quote is still remembered for the day, now under `system-quote-day-v0510` so the old anime-heavy starting selection does not carry over. The existing quote glitch animation and source links remain.
2. **Home Spectrum**: A new additive `home-spectrum.css` adds translucent violet around the transmission, seafoam mint for the rank and mission directive, and subtle amber/gold on XP/readiness. It unifies Home's typography using the available system `Avenir Next`/fallback stack and adds consistent subtle holographic text lighting. No downloaded font files, no external requests, and no changes to the other modules.

## Preserved unchanged

The v0.5.9 `style.css`, `native-input.css`, `subtasks.css`, `home-focus.css`, app icons, quote-source evidence CSVs, progression design, other tabs, and previous animations are byte-for-byte untouched. The original local IndexedDB (`system-quests-data`) and object store key (`player-progress`) are unchanged. The existing native keyboard and custom dropdown behavior is preserved.

The quote library still has 59 entries, not 365, and the character sources have the same translation/source limitations as previous versions. No new source attributions were added.

## Update from iPhone or computer

1. **Export Progress** to JSON in the installed app and save it in Files or iCloud Drive.
2. Extract this ZIP and upload **all its root files** to your GitHub repository root. The new `home-spectrum.css` file **must be included**. Do not upload the containing folder or ZIP itself.
3. Commit and confirm GitHub Pages Actions deploys successfully.
4. Reopen the existing installed app; confirm the header reads **V.05.10**. Do **not** delete/reinstall the existing iPhone home-screen app, which could remove local data.
5. If your old visuals remain, reopen after GitHub Pages updates; the build has versioned asset URLs and a new service-worker cache name.

## Testing

- `node --check app.js` passed.
- Playwright simulated phone widths 320, 375, 393 and 402 CSS pixels passed: first real-world quote, strictly alternating group types, randomized nonrepeating within each category, no horizontal quote overflow, consistent Home font family, isolated other-tab typography, native quest creation, Settings close/focus behavior, no JavaScript page errors.
- Previous core CSS, animations, icon images and source CSV files compared byte-for-byte against the v0.5.9 ZIP.
- Real installed iPhone Safari/PWA layout and offline caching still require the user's on-device check.
