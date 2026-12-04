# THE SYSTEM — v0.5.9 Home Focus / Quotes / Dialog Reliability

This is a focused, additive update from the user's deployed **v0.5.8** with full grouped/sub-objective support.

## Changes requested

- Home only: existing quote card is integrated near the top of the status widget. Home's other data are compacted without removing XP, rank, level, quick-quest access, countdown, or metrics. `home-focus.css` is an additive Home-scoped style layer. The existing main stylesheets, quote glitch effects, and other screen designs are unchanged.
- Quotes now use a Fisher–Yates shuffled deck across **all authors** (Jinwoo, Lelouch, real people) rather than walking through the source array; each quote appears once in a deck before repeating. The first quote is random and stable for the current day across reloads. **SHUFFLE** retains the original glitch and scan effect.
- Quest and Profile/Settings dialogs close immediately rather than delaying close for the old 280 ms exit animation. All other dialog animations are unchanged, and opening animations remain.
- Quest and Profile/Settings open with their non-text heading focused, not the text box, preventing the iPhone keyboard from popping up automatically. Tapping a field still opens the native keyboard.

## Data safety

Unchanged IndexedDB name, object-store key, quest IDs, progress, weekly Bosses, `subtaskProgress`, achievements, titles, and XP logic. Only an independent localStorage key is added for remembering the current day's quote selection. Do NOT delete or reinstall the installed app during an update. Export Progress JSON before updating.

## Update

Extract ZIP and upload the **contents** into your existing GitHub Pages repository root. Include `home-focus.css`, `subtasks.css`, `native-input.css`, `style.css`, app files and icons. Commit, check Actions, reopen installed app, confirm `V.05.9` in header. 

## Tests

`node --check` passed; regression tests for quote fairness, UI navigation and dialogs, grouped quests, and layout are included in the validation executed for this build. Actual installed iPhone safe-area and keyboard interactions still require on-device verification.
