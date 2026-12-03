# THE SYSTEM — v0.5.7 Clean Restore

**Source:** The user-uploaded v0.5.3 ZIP. All visual effects and base styling are preserved from v0.5.3.

## Changed
- Removed the custom QWERTY/number-keypad overlay and its tap interception entirely.
- Quest name, quest description, unit, goal, XP, Boss fields, Hunter name, and manual progress now use direct native iPhone text/numeric entry.
- Original v0.5.3 custom System dropdowns (categories, equipped titles) and confirmation popups retained.
- Independent boot dismissal: Skip works before async IndexedDB initialization, plus a standalone inline-page Skip handler if app.js cannot load; a 5-second JS recovery, 6.5-second inline timeout, and 8-second CSS fallback prevent an indefinite welcome-screen overlay.
- Version-tagged CSS/JS and a newly named offline cache reduce the chance that a cached old script is mixed with a new page after GitHub Pages deployment.

## Preserved
- v0.5.3 animations, projection glitches, quote-switch glitches, title/unlock notifications, all 4 screens, weekly Boss quests, and local data schema.
- IndexedDB database `system-quests-data`, localStorage key `player-progress`, quests, XP and titles.
- Existing icon and package filenames; no storage clearing or migration.

## Update
1. On your **currently installed** THE SYSTEM app, export a JSON backup to Files.
2. Upload all extracted files to the repository root, including `native-input.css`, `sw.js` and `index.html`.
3. Wait for GitHub Pages to publish. Reopen the existing installed app; never delete it to force refresh.
4. Verify that `V.05.7` is shown before testing.

## Limitations
- Browser tests do not guarantee iPhone WebKit layout or keyboard behavior; test on your actual iPhone.
- iOS may hold previously cached home-screen files until fully closing and relaunching the app.
- If the script fails altogether, the CSS failsafe hides the intro, but does not repair the underlying initialization error; user progress is not automatically cleared.
