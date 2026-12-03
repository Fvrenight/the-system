# THE SYSTEM — v0.4.6 · 365 Days of Resolve

## What's changed

- **Exactly 365 unique quotes**: **20 short Sung Jinwoo dialogue excerpts**, **27 short Lelouch vi Britannia dialogue excerpts**, and **318 original, general motivational messages**.
- **Zero character-inspired impersonations**: All 80 original entries previously labeled "Inspired by Sung Jinwoo" or "Inspired by Lelouch" have been removed rather than misattributed to canon.
- Character dialogue has a reference URL per entry in `app.js` and is also listed in `character-quote-sources.csv`. The dialogue is grounded in episode-attributed transcript/quote databases; English subtitles and dubs may use different translations. These are secondary references, not a claim to have independently watched every licensed episode or inspected each manhwa panel.
- Automatic daily selection uses the **local calendar date** and runs through a **365-day cycle without repeating**; the two characters together appear about **once every 7–8 days**, with the rest written for THE SYSTEM.
- The quote card and NEXT button remain unchanged in the Home interface.
- All quest counters, progress records, streaks, levels, export/import backups and offline install configuration retain the v0.4.5 behavior and data format.

## Source traceability

`character-quote-sources.csv` lists the quote, character, title/episode label, and reference URL.

- *Solo Leveling*: Anime Characters Database episode-attributed character quotes and individual quote pages; Animechan's character quote compilation.
- *Code Geass*: episode transcript collection on Wikiquote and *Code Geass Episode Transcripts*.

These sources are fan-maintained transcriptions. Some wording differs across English subtitle releases, dubbed audio, and translated manhwa editions. If your preferred translation differs, use the included source manifest to review before relying on a line as verbatim in that edition.

## Updating the installed iPhone app

1. Export your progress via Profile / Settings → Export Progress and save the JSON backup.
2. Extract the ZIP and upload all files inside it to the root of your existing GitHub Pages repository. Commit the replacements.
3. Confirm the hosted site says v0.4.6 and verify the Daily Resolve card in Safari.
4. Close/reopen your installed app (or use Check for Updates); restart the iPhone if old offline assets remain.
5. **Do not uninstall the existing Home Screen app just to refresh its cache** — local progress could be erased.
