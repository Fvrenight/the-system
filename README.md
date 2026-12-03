THE SYSTEM v0.5.5 — Touch Stability and Holographic Polish

Based on v0.5.4, which was based on the preferred v0.5.3 baseline. Existing state schema and IndexedDB keys are unchanged.

Improvements: no transform animation on native dialog hit-test boxes, expanded field-label hit regions with touchend handling, removed automatic focus/scroll jump in quest editor, stable click dismiss rules, more cyan System glow, text-wrap safeguards, and stable interactive-screen animations.

Export a JSON backup before updating; do not delete the installed home-screen app. Upload ALL project files to GitHub Pages, including system-hud.css. Check physical iOS for any remaining Safari-specific hit offsets.

# THE SYSTEM — v0.5.5 System HUD Design Review

This is a **visual redesign based directly on your preferred v0.5.3 ZIP**, not a rebuild of the underlying app.

## What's new

- Anime-System-inspired visual language: hairline icy-blue frames, dark translucent status sheets, minimal segmented readouts, clear boxed notification headings, and restrained light sweeps.
- Reworked Home **STATUS** window, **QUEST INFO** screen, **SYSTEM RECORD**, and **HUNTER STATUS** dossier.
- Unified primarily electric-blue palette instead of unrelated module hues.
- Daily/Weekly switch, quest editing, custom keyboard, XP, achievements, titles, and backups remain intact.
- CSS isolated in `system-hud.css` so the look can be revised without rewriting the progression system.

## Upgrade from v0.5.3

1. **Export a JSON progress backup** in the installed iPhone app (Profile / Settings).
2. Download and extract this ZIP.
3. Upload **all files inside this ZIP** to your existing GitHub repository root. In particular, don't forget the **new `system-hud.css`** file, alongside `index.html`, `style.css`, and `sw.js`.
4. Commit the changes. Wait for GitHub Pages to finish deploying.
5. Open the GitHub Pages website in Safari and check for `V.05.5`.
6. Quit and relaunch the Home Screen app while online. If iOS keeps showing an older cache, restart the phone. **Do not delete the installed app** just to update it.

## Persistence and compatibility

The IndexedDB database, primary storage key, quest schema, backup format, and all original JavaScript feature logic are unchanged from the supplied v0.5.3 baseline. Thus current saved progress should be retained when the existing home-screen installation updates; maintain a backup because device-local web app storage can still be lost independently of version updates.

## iPhone safe-area limitation

This update is focused on the visual System redesign. It does **not** claim to solve the persistent physical-device top/bottom WebKit viewport issue, which may be affected by iOS standalone PWA viewport behavior. Check header, navigation and loading screen on your actual device before treating those as solved. No new risky padding or viewport guesses were added.

## Files

- `index.html`: updated screen headings and stylesheet include.
- `system-hud.css`: all new visual design overrides.
- `style.css`: original v0.5.3 rules.
- `app.js`: original v0.5.3 logic — unchanged.
- `sw.js`: offline cache upgraded to `system-quests-v5-4-system`, includes new CSS.
- `manifest.webmanifest`: version description refreshed.
- `icon-192.png`, `icon-512.png`: original icons preserved.
- `quote-audit.csv`, `character-quote-sources.csv`: original source audit files preserved.

Visual references consulted: Solo Leveling status window screenshot from Crunchyroll's Episode 4 recap and Solo Leveling notification/quest screenshots; no anime screenshots, fonts, or proprietary artwork are bundled into the app.
