# Zenith Productivity - Runbook & Architecture Sync

## 1. Focus Mode Persistence Architecture
The Focus Mode timer now correctly survives page reloads, network interruptions, and browser crashes by utilizing a "target finish time" differential approach synced natively with the reactive `store.js`.

### How It Works:
1. When a user clicks **Start Focus**, we calculate `targetEndTime = Date.now() + (duration * 1000)`.
2. This `targetEndTime`, along with `isRunning` and `isBreak`, is actively written to `store.state.timer` and persisted in `localStorage`.
3. When the browser tab is refreshed or the user navigates away and back, `FocusMode.js` reinitializes via `initFocusMode()`.
4. The initializer reads the persisted `targetEndTime` and computes `remaining = (targetEndTime - Date.now()) / 1000`.
5. If the time has already expired while the user was away, the system gracefully processes `handleTimerComplete()` immediately, triggering notifications and state shifts (e.g., from Work to Break).
6. If time remains, the UI is restored seamlessly and the `timerWorker` (Web Worker) is instructed to resume ticking, preventing any loss of Pomodoro progression.

## 2. Global State Persistence
The system employs `store.js` using a Proxy pattern to detect deep property mutations and flush them to `localStorage` using a 500ms debouncer. 
- All edits to `store.state.timer` must use `store.update('path.to.key', value)` to bypass edge-case proxy traps on nested primitives.

## 3. QA Testing & Future Improvements
During the comprehensive QA sweep, it was verified that `Dashboard.js` tasks, subtasks, and `SecondBrain.js` items successfully persist.
- **Potential Edge Case:** The text in the "Cognitive Offloader" input box in `SecondBrain.js` is not persisted to `localStorage` while typing. If the user refreshes before clicking "Offload", the unsubmitted text is lost. Future sprints should implement an auto-save drafts mechanism for these text inputs.
