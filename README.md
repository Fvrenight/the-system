# THE SYSTEM — Holographic Edition (v0.2)

Your personal daily-quest PWA, built in HTML/CSS/JavaScript. No Apple Developer subscription, App Store listing, server, tracking or external libraries required.

## What's new

- Animated luminous holographic panel edges, screen scanlines, moving background particles, animated ascension ring and electric-blue progression meters.
- Cinematic SYSTEM NOTIFICATION overlay on quest completion, level-up, rank promotion and clearing all daily quests.
- Visual +XP pop-up and flash effect on completed quests.
- Player status screen with an editable hunter name and four **earned** attributes: Strength (Fitness), Intelligence (Focus), Craft (Creation), Willpower (Mind). Each increases by 1 for every 75 XP earned in that category, beginning at 10.
- Rank progress path: E at level 1, D at 5, C at 10, B at 20, A at 30, S at 45.
- Visual effects on/off toggle for battery and accessibility, and support for operating-system Reduced Motion.
- Retains existing custom quests, earned XP, streaks and backup format.

## Replace your existing local version WITHOUT losing progress

1. **First, export a backup** from your original running app using **Backup & Settings → Export Progress**. Keep that JSON file somewhere safe. Do not reset your browser data.
2. Stop your existing Terminal server with **Control + C**.
3. Unzip this download. Open Terminal, type `cd ` (with a space), drag the new `system-quests-holographic` folder into Terminal, and press Return.
4. Run `python3 -m http.server 8000` and visit **http://localhost:8000**.
5. Because the old and new local apps use the **same origin (localhost:8000)** and the same IndexedDB database, your quests should appear automatically. If they don't, restore from your saved JSON backup using Profile / Settings → Restore from Backup.
6. Refresh once if your browser is using old service-worker assets; wait a moment after the initial load before refreshing.

### Test checklist

- Check existing XP/custom quests, create and edit a quest, and complete one to see the animated popup.
- Close the popup using **ACCEPT**. Undo the quest and confirm XP is removed.
- Edit your hunter name in Settings and refresh to confirm it persists.
- Export and restore a backup. Check effects toggle.
- To test a real level-up/rank promotion faster, make a test quest with a large XP award (5–500), earn it, and undo it afterward. Note that all progress is real: no fake points are added.
- Check mobile size in your browser and on your iPhone.

## Install on iPhone (after your design is finalized)

Publish the extracted files to an HTTPS host such as GitHub Pages (not the ZIP). In iPhone Safari, open your hosted URL → Share → Add to Home Screen → **Open as Web App** → Add.

The web app does **not** have Apple's seven-day free Xcode signing expiration. It can work offline after its service worker caches the files, but your data is local to each browser/app installation. Export/import backups for a new phone, another browser, or an installed PWA; those environments may have separate storage. Don't delete the app or clear site data without a backup. Updates require keeping the hosting available; your current app still needs one initial successful online load.

## Files

- `index.html` — interface structure
- `style.css` — responsive holographic style and animation
- `app.js` — quests, saving, player attributes, progression, visual effects
- `sw.js` — offline PWA caching (v2)
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` — install details

Everything is local and editable. There are no remote JavaScript dependencies or stock graphics.
