# THE SYSTEM — v0.5.1 · Holographic Modules

Distinct screen identities, precise safe-area navigation, title progression polish, and immersive projection transitions.

## Changes

- **Home — System Dashboard:** airy cyan holographic identity panel, XP, mission shortcut and rotating sourced quotations.
- **Quests — Mission Console:** green-cyan segmented quest counters; amber tactical Boss Quest cards and a dedicated Daily/Weekly switch.
- **Record — Data Archive:** violet analytical module, history panels, ranking timeline, and XP charts.
- **Profile — Hunter Dossier:** amber/gold identity screen, title rarity badge, a rarity-coded achievement archive and equipable titles.
- **Header and dock:** iPhone-safe top spacing, compact branding, a bottom dock covering the safe area, and 44pt-class tap targets.
- **Animations:** glitch materialization on tab changes; phase scanning and panel reconstruction; reward-specific event colors and animated notifications.
- **Notifications:** quest, boss, XP, level, rank, streak milestone, achievement, title unlock and title equip events are sequenced. Fixed the v0.5.0 achievement-alert sequencing bug.
- **Title names:** cooler earned titles (IDs remain compatible with past saves). No invented free XP or resets.

## Install / update

Export a JSON backup in your installed app first, then replace the repository root files and commit. Confirm the deployed website is v0.5.1. Reopen the installed home-screen app while online; restart the phone if iOS retains a cached copy. Never delete the installed app unless you have safely exported progress.

## Compatibility and limits

The IndexedDB and backup schema are unchanged from v0.5.0. The offline cache is bumped to `system-quests-v5-1`.

Background iPhone notifications still need an external push service; the app only supports in-app reminders and a permission test while this static GitHub Pages architecture is used. The existing 59-source-linked-quote library is unchanged and **should not be described as a fully verified set of 365 canonical quotes**. Display and animation refinements should still be evaluated on the physical iPhone 16 device.
