# THE SYSTEM — v0.5.5 (iPhone layout diagnostic)

This temporary diagnostic release measures the installed iPhone viewport to isolate the persistent top-bar, bottom-bar, and boot-screen placement issue. **No saved progress schema is changed.** See `DIAGNOSTIC-INSTRUCTIONS.txt`.

# THE SYSTEM — v0.5.4 · Native-Feel Refinement

A focused upgrade to the existing four-tab, offline-capable iPhone PWA. It does **not** reset quests, XP, weekly Bosses, streaks, achievements, unlocked titles, or quote selections.

## What's new

1. **iPhone 16 viewport and safe areas:** removed conflicting `100svh` sizing; standalone PWA uses the full large viewport with safe-area allowances. Header clearance and bottom navigation are anchored consistently rather than floating above the phone's lower edge.
2. **Centered welcome screen:** fixed decorative markup that was occupying a separate layout row and pushing the boot panel down. The panel is centered, with Skip below.
3. **Clearer quest states:** unfinished daily quests glow strong cyan-blue; completed quests dim to cool steel-blue and remain at the bottom; weekly Bosses retain amber styling.
4. **System-owned QWERTY editor:** tapping quest names, details, units, or the hunter name opens a holographic editing panel with an in-app keyboard. For non-Latin text, copying/pasting, dictation, or accessibility, an *optional* device-keyboard mode is available.
5. **System numeric keypad:** direct progress correction, goal values, tap increments and XP rewards open a dedicated numeric editor rather than the iPhone number sheet. Existing plus/minus controls still work.
6. **Custom category/title picker:** selections appear in holographic choice panels instead of native iPhone select sheets.
7. **Custom confirmation dialogs:** delete, reset and backup replacement now ask for confirmation in the app's visual language; open and close animations are preserved.

## Updating an installed app

1. **Export a JSON backup** from the current installed app before updating.
2. Extract this ZIP, then upload the **files inside the folder** to the root of your existing GitHub `the-system` repository, replacing matching files.
3. Commit the changes. Check the deployment succeeds and the Safari website shows `V.05.4`.
4. Fully close and reopen the installed iPhone app. If iOS retains an older service worker cache, a phone restart may help. **Do not delete the installed app to force an update:** local progress could be lost.

## Compatibility, testing and limitations

- Existing IndexedDB/localStorage data schema and JSON backup format are unchanged.
- Service-worker cache is bumped to `system-quests-v5-2` for updates and offline operation.
- Tested in Chromium browser emulation at **393×852**, **402×874**, **430×932** and **375×667** phone-sized viewports, including boot centering, tab dock, custom editors, title/category picker, quest create/complete/reopen, Boss create and delete confirmation. These are **not physical iOS WebKit tests**. Check positioning and focus behavior on the actual iPhone before calling the design fully finished.
- The manual System keyboard is deliberately simple; it has an optional native keyboard fallback for complex text. The actual device's OS file chooser for restoring a backup cannot be visually replaced by ordinary web-app CSS.
- Closed-app background push reminders still require push server infrastructure. The existing source-linked quote library remains unchanged; it is **not** a fully verified 365-day canonical quotation library.
