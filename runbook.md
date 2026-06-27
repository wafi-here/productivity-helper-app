# NexusLoyalty / Zenith Productivity Helper Runbook

## Daily Reset and Timer Lifecycle
The system now enforces a strict 24-hour cycle boundary via `checkDailyResets()` inside the `Store`.
- Interval logic executes every 60000ms. 
- It validates `timer.sessionDate` against `today`.
- If a mismatch is detected, daily counters (`sessionsToday` and `totalFocusMinutes`) are nullified cleanly.

## Task History, Compaction, and Date Travel
Task history is managed automatically by the internal State module.
- All completed tasks (`progress >= 100`) from previous days are surgically migrated into `taskHistory` upon the daily boundary.
- An automatic compaction routine filters out and permanently deletes historical data older than 3 days.
- **Date Travel Dashboard**: The dashboard allows time-traveling by adjusting the date navigator at the top left. Selecting yesterday pulls completed tasks dynamically from `taskHistory` into a read-only view. It also retrieves historical Focus Sessions and Daily Protocol statistics for the viewed date.
- **Future Scheduling**: Users can navigate to "Tomorrow" (or further into the future) on the dashboard and create tasks. These are injected with a `targetDate` property into active tasks, keeping the "Today" list clutter-free until the date arrives.
- **Routine Copy/Paste**: Users can copy an entire day's routine from any date (past, present, or future) using the "Copy Routine" button. The copied structure (titles, descriptions, categories) can be pasted onto any active date (today or future) with two modes: "Merge" (skip duplicates) or "Replace Entire Day".

## Desktop Notification Architecture
The notification module handles OS-level alerts across desktop and Android, orchestrated via Tauri.
- It is decoupled from the web `Notification.permission` check, which was causing race conditions and UI flickering.
- Authorization acts autonomously; state is persisted synchronously inside `store.settings.notificationsEnabled`, while the asynchronous Tauri permission request executes underneath.

## UI Drafts & Input Resilience
The application persists unsaved ephemeral inputs across the system to prevent data loss on browser refresh or accidental navigation.
- Managed via the `store.state.drafts` object, which synchronizes heavily active textareas continuously.
- Implemented in `Dashboard.js` for the "New Demand" (title and description) and "Brain Dump" inputs.
- Implemented in `SecondBrain.js` for the "Cognitive Offloader".
- UI elements auto-hydrate from `drafts` upon DOM render and clear the respective draft keys upon explicit submission.

## Second Brain & Thought Conversion
The system enables immediate cognitive offloading via the "Second Brain" to capture distracting thoughts, questions, or ideas.
- Capture and process distraction points dynamically via the Cognitive Offloader.
- Conversion of thoughts to active Eisenhower matrix tasks uses proper quadrant mapping:
  - `first` ➔ `q1` (Important & Urgent)
  - `second` ➔ `q2` (Important & Not Urgent)
  - `third` ➔ `q3` (Not Important & Urgent)
  - `fourth` ➔ `q4` (Not Important & Not Urgent)
- These tasks are instantiated cleanly using the standard `store.addTask()` reactive API rather than direct state array pushes, avoiding reactive dropout and data mismatch issues.

## Testing and Quality Gates
Robust validation scripts are available to enforce domain stability:
- `tests/utils.test.js`: Validates date formatting, chronotype-based greeting, and notification permissions.
- `tests/store.test.js`: Validates tasks insertions, deep reactive property updates, subtasks progress calculations, and quadrant mappings.

## Vanilla JS Focus Restoration & Re-render UX
When working with a single-page application built purely on template literals (`innerHTML = render()`), full DOM replacement normally destroys focus and cursor position on active inputs, causing typing glitches during autosave or background events.
- To solve this, `refreshDashboard()` aggressively captures `document.activeElement.id` (or dataset) and `selectionStart`/`selectionEnd` BEFORE triggering the `innerHTML` swap.
- Post-render, the focus is programmatically restored to the identical element, and the cursor position is snapped back, rendering the full-page refresh completely invisible to the user.

## Breaktime Music & Automation System
The application now supports fully customizable, automated audio playback during break periods to maximize cognitive recovery and deep focus transition.
- **Enabled Setting (`settings.breaktimeMusicEnabled`)**: Automatically plays music or opens media streams on transition into break mode (`isBreak = true`), triggered both from active user sessions (`handleTimerComplete` inside `FocusMode.js`) and background timer checks (`checkBackgroundTimer` inside `store.js`).
- **YouTube Music Integration**:
  - Automatically queries system-wide and user-specific Local AppData paths to find Google Chrome, opening it directly to the designated YouTube Music URL.
  - Using Chrome utilizes the user's active login session to bypass standard embedded webview auth/login security blocks.
  - Curated presets (Lofi Chill, Hip Hop, Alpha Waves, Ambient Spa) are available for one-click setup.
- **Detected Local Media Player Integration**:
  - Native Rust command `get_detected_players` scans Windows registry/directories for **VLC Media Player** and **Windows Media Player**.
  - Toggles between **General Mode** (automatically queries system Music folder via `USERPROFILE` path, shuffle-playing tracks with VLC shuffler flags) and **Playlist Mode** (invokes the player specifically targeting a custom local `.m3u` or media file).
