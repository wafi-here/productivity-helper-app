# ADR: Historical Tracking for Focus Sessions and Protocol

## 1. Context
Currently, the "Time Machine" feature on the Dashboard only affects tasks/demands. Focus Sessions and Daily Protocol statistics only display current real-time data for "Today", causing inconsistencies when a user navigates to a past date.

## 2. Decision & Architecture
- **State Introduction (`store.js`)**: 
  - Add `focusHistory` dictionary mapping `YYYY-MM-DD` to `{ sessions, minutes }`.
  - Update `getProtocolProgress()` to accept an optional `dateStr` argument.
  - Implement `addFocusSession(minutes)` in `Store` to increment both the current timer state and the `focusHistory` for `today`.
- **Refactoring (`FocusMode.js`)**:
  - Replace raw `store.update('timer.sessionsToday', ...)` calls with the new unified `addFocusSession(minutes)` method to guarantee atomic updates across both `timer` and `focusHistory`.
- **Rendering Logic (`Dashboard.js`)**:
  - Call `store.getProtocolProgress(viewDateStr)` to fetch historical protocol completion percentages.
  - Query `focusHistory[viewDateStr]` to retrieve historical focus sessions.
  - Update the dashboard header to dynamically display these historical metrics instead of hardcoding `today`'s stats.

## 3. Execution Plan (No Yielding)
1. Add `focusHistory` and `getProtocolProgress(dateStr)` / `addFocusSession(minutes)` to `store.js`.
2. Update `FocusMode.js` to utilize `addFocusSession()`.
3. Update `Dashboard.js` to render historical values correctly based on `viewDateStr`.
4. Run static syntax check and refine the runbook.
