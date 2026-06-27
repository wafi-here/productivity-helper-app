# Architectural Decision Record & Implementation Plan

## 1. Problem Statement
The application exhibits three primary issues:
1. **Target session time reset failure:** The target session time (Focus Mode) doesn't reset to the next day when the day changes, causing today's sessions to appear already completed.
2. **Missing task history:** Completed tasks remain on the dashboard the next day. There's no way to view the past days' task history. We need a new page for Historical Data, auto-deleting data older than 3 days, and supporting manual deletion.
3. **Notification banner bug:** The notification alert disappears when clicked but reappears after refresh on desktop (.exe) and android (.apk) because it synchronously checks the web `Notification.permission` instead of the Tauri API's permission state.

## 2. Architecture & Design

### State Management (`src/store.js`)
- Add `taskHistory` array to store tasks that were completed on previous days.
- Add `notificationsEnabled` to `settings` so we can track the notification permission synchronously on app reload without needing to await Tauri's native checks immediately.
- Implement `checkDailyResets()`: A method that checks if the current date differs from `timer.sessionDate`. If so, it resets `timer.sessionsToday` and `timer.totalFocusMinutes`, sets `timer.sessionDate = today`. It will also migrate completed tasks older than `today` into `taskHistory` and cull any history older than 3 days.

### Main Execution (`src/main.js`)
- Execute `store.checkDailyResets()` on app init and set up a minute interval to ensure changes happen seamlessly across midnight.
- Register the new `History.js` route.

### Frontend UI Updates
- **`Sidebar.js`**: Add an navigation item pointing to `/history`.
- **`History.js`**: A brand new page module that reads `store.state.taskHistory`, lists tasks by completion date, and provides actions to delete individual historical records or clear all.
- **`FocusMode.js`**: Change the display logic for the notification banner to check `!store.state.settings.notificationsEnabled` rather than the web API. When granted, store the state via `store.update('settings.notificationsEnabled', true)`.

## 3. Implementation Steps
1. Modify `src/store.js` to include the daily reset function and new state arrays.
2. Create `src/pages/History.js`.
3. Modify `src/components/Sidebar.js` to add the History link.
4. Modify `src/pages/FocusMode.js` to use the settings state for notifications.
5. Modify `src/main.js` to inject the daily reset interval and register the History route.

```plantuml
@startuml
participant Main as "main.js"
participant Store as "store.js"
participant FocusMode as "FocusMode.js"
participant History as "History.js"

Main -> Store : checkDailyResets()
Store -> Store : Reset timer if day changed
Store -> Store : Move old completed tasks to taskHistory
Store -> Store : Cull taskHistory > 3 days
Main -> History : render / route
History -> Store : Read taskHistory
FocusMode -> Store : Read settings.notificationsEnabled
FocusMode -> Tauri : requestNotificationPermission
Tauri -> FocusMode : 'granted'
FocusMode -> Store : update('settings.notificationsEnabled', true)
@enduml
```
