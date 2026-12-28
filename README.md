# ಸಾಧನಾ · Sadhana

**ಪ್ರತಿದಿನ ಒಂದು ಹೆಜ್ಜೆ · One step every day**

A bilingual (English and Kannada) app for planning your day, building habits and looking after your mind.
Plain HTML, CSS and JavaScript: no framework, no build step, no account. It works offline after the first visit.

## Features

| Area | What you get |
|---|---|
| **Brain Dump** | Type or speak what is on your mind; get feelings, tasks, deadlines, goals, habits and a suggested schedule. You approve before anything is saved. |
| **My Day** | Time blocks, routines, calendar, energy, Recovery / Balanced / Focus modes, calendar (`.ics`) export |
| **Tasks** | Priorities, dates, repeats, subtasks, projects, notes, search, linked goals |
| **Habits** | Good and reduce habits, streaks, calendars, challenges, reminders |
| **Goals** | SMART fields, milestones, progress, vision board |
| **Mind** | Emotion wheel, mood trends, breathing, grounding, meditation, thought check, overwhelm help |
| **Journal** | Eight entry types, tags, search, reviews, export, encrypted private entries |
| **Focus** | Pomodoro and deep-work timers, distraction count, daily goal |
| **Coach** | Offline guide using your own data |
| **History** | Search, date filters, undo, CSV export |
| **Insights** | Charts, XP, levels, badges |
| **Backup** | Plain or encrypted files, merge or replace, daily snapshots |
| **More** | Decisions, growth lessons, learning and flashcards, health, relationships, money, hobbies, library |

## Run

Open `index.html`, or serve the folder (needed for offline mode and installing):

```bash
python3 -m http.server 8000    # then open http://localhost:8000
```

**GitHub Pages:** Settings → Pages → *Deploy from a branch* → `main`, `/ (root)`.

## Project structure

```
index.html         App shell
css/styles.css     All styling (light and dark)
js/store.js        Data, migration from older versions, shared queries
js/security.js     PIN lock and private journal encryption
js/brain.js        Brain Dump analysis
js/coach.js        Offline guide
js/backup.js       Backup files, snapshots, merge and restore
js/ui.js, util.js  Reusable components and helpers
js/pages/          One file per screen
js/i18n-kn.js      Kannada text
sw.js              Offline cache
tests/smoke.js     Browser test
```

## Test

```bash
npm install
npx playwright install chromium
npm test
```

When you change a file, raise the version in `sw.js` (`CACHE`).

## Add a language

Copy `js/i18n-kn.js`, change `LANGS.kn` to your code, translate the values, add the name to `LANG_NAMES` in `js/i18n.js`, then add the script to `index.html` and `sw.js`.
Lessons and offline guide replies written with `L('English', 'ಕನ್ನಡ')` fall back to English.

## Offline

The app has no server, no external fonts or libraries, and its security policy blocks connections to other sites.

- **As files:** unzip and open `index.html`. It runs with no internet at all.
- **As an installed app:** host it over HTTPS (GitHub Pages), open it once, then choose *Install* or *Add to Home screen*. After that it opens offline.

Voice typing is the one exception: it uses the browser's speech service, which may need internet and may send audio to the browser maker. Your keyboard's own microphone is an alternative.

## Backup and history

- **Backup file:** plain or password-protected; share to another app where the phone supports it.
- **Restore:** replace everything, or merge only what is missing. A safety snapshot is taken first.
- **Automatic snapshots:** the last 7 are kept on the device. They do not survive clearing browser data.
- **History:** search, filter by date and type, undo, restore deleted completed tasks, export CSV.

Data opened as files and data on the hosted site are stored separately. Move between them with a backup file.

## Privacy and limits

- Data stays in this browser. There is **no cloud sync**; download backups from Settings.
- The PIN is a screen lock and **does not encrypt** your data. Only private journal entries are encrypted (AES-GCM). A forgotten passphrase cannot be recovered.
- Plain backup and CSV files are readable by anyone who has them (private journal entries stay encrypted).
- Brain Dump and the offline guide follow built-in rules. English works best.
- Notifications work only while the app is open. Use the calendar export for alarms.
- Not a medical, therapy or financial service. In India, Tele-MANAS: **14416**. Emergency: **112**.
