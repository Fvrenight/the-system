# THE SYSTEM — v0.5.0 · RPG Systems Update

This version adds five subsystems while preserving the existing IndexedDB database and progression format:

1. Source-aware quote browser. The previous 318 AI-written/general quote entries are removed. This release starts with a **59-entry source-linked library** of source-linked dialogue and real-world quotations. Character dialogue references include community transcript links; exact wording is not independently authenticated against licensed footage. The 365-day no-repeat promise is **temporarily suspended** rather than mislabeling fabricated quotes as real. Each quote has a SOURCE button.
2. Achievements and equipable hunter titles, computed from actual lifetime history. No free XP is granted by achievement unlocks.
3. Weekly Boss Quests with custom targets, corrections, weekly Monday reset, and XP bonuses. Daily quests keep their existing behavior.
4. Record analytics from historical XP, category activity, active days, completions and best streak.
5. Opt-in synthesised sound and in-app time warnings; a **test notification permission** button. GitHub Pages cannot deliver reliable timed background alerts without an external push service.

**Updating:** export a JSON backup first. Replace the website files at your GitHub Pages repo root; keep the existing installed PWA (do not delete). Reload while online, restart the phone if caching persists. The service-worker cache is bumped to system-quests-v5-0.

**Privacy:** No server, accounts, tracking or push subscription. All data stays local. Sound is off by default.

**Quote limitation:** Authorship and wording of anime dub/subtitles vary. Real historical quotes link to specific source or reference pages, some secondary; existing character quotations have community-transcript references and should not be represented as independently authenticated. This is a conservative first curation, not a claim of 365 independently authenticated quotes. Add only new source-backed entries after auditing provenance.
