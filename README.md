# THE SYSTEM — v0.5.6

**Native Input + Hologram Restoration** · December 3, 2026

This is a focused update built from the v0.5.5 Solo Leveling-style HUD, itself based on the user's preferred v0.5.3. The underlying IndexedDB/localStorage progress schema and progression logic are unchanged.

## Key changes

- **Native iPhone editing:** The entire synthetic System keyboard and numeric keypad and their nested selection dialogs are removed. Quest names, descriptions, unit fields, XP, goals, Boss fields, progress counters, and hunter names are normal editable HTML inputs. Selecting a category or title uses the device's native dropdown picker.
- **Touch-target reliability:** No document-level `touchend` hijack, forced read-only inputs, `inputmode=none`, or competing keyboard dialog. Modals are stationary and focus the dialog itself upon opening, leaving the OS keyboard to open only when the user taps a field. Animated scan layers ignore pointer events.
- **Restored animation:** Reinstated tab transmission/glitch, panel illumination, window materialization, active-nav ignition, and Daily/Weekly mode reconstruction. These effects animate opacity, light, and noninteractive overlays rather than changing control coordinates.
- **Stronger visual identity:** Blue holographic bloom, scanning highlights, and condensed, higher-contrast System typography using fonts already provided by the operating system (no remote font downloads).
- **Compatibility:** Existing quests, XP, level, achievements, equipped titles, Boss Quests, quote rotation, and local backups are preserved.

## Deployment

1. Open your currently installed THE SYSTEM and go to Profile → Settings → Export Progress. Save the JSON to Files/iCloud Drive.
2. Extract this ZIP in Files. Upload **all files inside**, including `system-hud.css` and the new `system-effects.css`, to the root of your GitHub Pages repository.
3. Commit the uploaded files and wait for GitHub Pages to deploy.
4. Reopen THE SYSTEM. A service-worker cache version bump refreshes the new assets; iOS may require closing/reopening or restarting the phone to update an installed PWA. **Do not delete your installed home-screen app**, which could also delete the local database.

## Validation and limitations

Tested with Chromium mobile viewport emulation at 320, 375, and 393 CSS-pixel widths: real tap coordinates, native input focus, category picker, quest creation, reward updates, Boss creation, Daily/Weekly transitions, and Profile editing. The effects and static layouts were visually inspected. Physical iOS WebKit testing has not been performed, so confirm field focusing on your iPhone before considering the bug fully fixed. Existing iOS viewport/safe-area limitations remain a separate issue.
