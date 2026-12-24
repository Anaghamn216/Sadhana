# ಸಾಧನಾ · Sadhana

**ಪ್ರತಿದಿನ ಒಂದು ಹೆಜ್ಜೆ (One step every day)**

A bilingual (English and Kannada) planner and self-improvement app. It needs no account and no API key.

## Features

- **Time Table:** fixed daily or Monday–Saturday routines, one-off tasks, daily score and 7-day view
- **Planner:** tasks sorted by category and priority
- **Goals, habits, skills and hobbies:** track your progress
- **Journal and Thoughts:** daily reflection and help with overthinking
- **Offline coach:** rule-based help in English and Kannada
- **Library, Progress and backup:** save notes, review progress, export and restore your data
- **PIN lock, dark mode and mobile layout**

## Coach commands

```
add Read tomorrow at 6pm
add Walk daily at 07:00
add goal Save money
add habit Meditate
done Read
drank water
my goal
weekly review
help me focus
ನನ್ನ ಗುರಿ
```

## Run it

Download or clone the repository and open `index.html` in a browser.

To host it with GitHub Pages, go to **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.

## Reminders

- **While the app is open:** tap **Reminders** in Time Table. Support varies by phone and browser.
- **While the app is closed:** tap **Alarms when app is closed**, then import the `.ics` file into your calendar. Check that your calendar has notifications turned on.

## Your data

Data is stored in your browser on your device and is not uploaded to this repository. Clearing browser data deletes it, so download a backup from **Settings** regularly.

The PIN is a screen lock. It does not encrypt your data.

## Project structure

```
index.html       App page
styles.css       Custom and mobile styles
tailwind.css     Prebuilt Tailwind styles
manifest.json    Install details
sw.js            Notification support
icons/           App icons
js/              App logic
```

`tailwind.css` is prebuilt. If you add new Tailwind classes, rebuild it.

## Note

The coach follows built-in rules and is not a general chatbot, a therapist or a medical service. Fonts load from Google Fonts, and the app has no offline page caching.
