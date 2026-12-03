# THE SYSTEM — v0.4.7 · Holographic UX refinement

Updates existing v0.4.6. No storage migrations or backend changes.

- Home scrolls within its own view; app shell, iPhone header and bottom navigation stay fixed.
- Quote switching uses glitch-out and holographic reconstruction, with consistent sans-serif interface typography.
- iPhone 16 / Plus / Pro layout refined using `viewport-fit=cover`, `100dvh`, and safe-area insets.
- Every app launch displays a `WELCOME, [PLAYER NAME]` initialization sequence that deforms into the app. A SKIP INTRO button is provided; reduced motion/disabled effects use a minimal reveal.
- Former emoji symbols (timer, Strength, settings) and quest category/edit controls now use consistent SVG outline icons.
- Each tab materializes in staggered holographic panels, then settles into a stable interface.
- Cache version is `system-quests-v4-7` so the installed PWA can fetch updates.

Keep the progress and quest history stored on your iPhone: export a JSON backup before deploying. Upload the folder *contents* to your existing GitHub Pages repository; do **not** delete your installed app to update it. The 365 quotes, source CSV and existing quest progression are unchanged.
