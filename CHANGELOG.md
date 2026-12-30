# Changelog

## 2.1.0

### Changed
- On phones the Lock button is in the bottom bar and the PIN pad sits at the bottom of the screen.

### Fixed
- Wrong 4 or 5 digit PINs were not counted, so guesses were unlimited.
- Reloading the app cleared the 30-second lockout.
- Auto-lock discarded unsaved text in an open form.
- Auto-lock cut off meditations longer than the auto-lock time.
- Undoing a goal's first update reset it to 0%.
- "at 6" was read as 6 AM; 1 to 6 without am/pm now means afternoon or evening.
- My Day stayed on the old date after midnight.

## 2.0.0

### Fixed
- A wrong 4 or 5 digit PIN showed no error.
- The PIN could be changed or turned off without entering the current one.
- An open dialog could stay visible on top of the lock screen, and the keyboard could reach the app behind it.
- Restoring any JSON file replaced all data; restoring an older backup could crash the Time Table.
- Searching redrew the whole page on every key press, which could disrupt Kannada typing.
- The task form could only create tasks for today.
- Goals had no target date field.
- Several delete buttons removed items without asking.
- New users received sample data, including skill hours they never did; sleep showed 7 hours without being logged.
- The overthinking "loop" warning appeared when only one word matched an earlier thought.
- "Offline ready" was claimed, but pages were not cached.
- Many screens stayed in English after switching to Kannada.
- The History update was in a separate folder and not part of the main app.

### Added
- Brain Dump, My Day, Mind, Focus, Insights, Decisions, Growth Centre, Learning, Health, Relationships, Money.
- Recurring tasks, subtasks, projects; habit calendars; SMART goals and vision board.
- Encrypted private journal entries; optional first-run setup.
- Fully offline: cache-first start, install button, connections to other sites blocked.
- History in the main menu: search, date and type filters, undo, restore of deleted completed tasks, CSV export.
- Backup and restore screen: plain or password-protected files, share, replace or merge, daily snapshots, reminder.

### Changed
- Tailwind CSS replaced with one plain stylesheet.
- PINs are now stored with PBKDF2 and a random salt; old PINs upgrade at the first unlock.
- Time Table is now part of My Day.

### Upgrading
Data saved by earlier versions is converted automatically when the app is served from the same address.
A copy of the old data is kept in the browser as `mylifeos_v2_data_before_v3`.
