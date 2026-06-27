# Architecture Decision Record: Systematic UI/UX Optimization and QA Bug Fixing

## 1. Deep Context & State Assessment
The Zenith Productivity application operates primarily on a unified frontend `localStorage` store using a Proxy/EventEmitter architecture. 

During the context load of `store.js`, `Dashboard.js`, and `SecondBrain.js`, I've identified several areas for potential instability:
- **Persistence Bugs in Rollover:** When checking `checkDailyResets` in `store.js`, the date math for moving tasks to `taskHistory` and deleting history older than 3 days relies heavily on strict ISO string operations, which is brittle to timezone shifts. 
- **Clipboard & Task Paste UI Bugs:** The clipboard copy/paste logic relies on DOM classes `.db-task-chk` and strict array maps. 
- **Second Brain Quadrant Mapping:** The `convert-thought-btn` conversion in `SecondBrain.js` does not pass `estimatedMinutes` or track conversion accurately.
- **UI/UX Re-render Jitter:** The `refreshDashboard()` function is called repeatedly on every tiny interaction without debounce, which can cause focus loss in active input fields if state updates aren't controlled.

## 2. Plan (What & Why)
To address the directive for brute-force scenario detection, UI/UX optimization, and bug fixing:
1. **Act (Surgical Patches):** 
   - Optimize `store.js` to ensure the daily reset logic doesn't crash on null `completedAt` strings or uninitialized states.
   - Fix the `SecondBrain.js` task converter to better integrate with `Dashboard.js` logic.
   - Fix `Dashboard.js` debouncing on UI inputs (e.g., Quick Notes titles have a race condition on blur + keypress).
2. **Observe (Brute Force):**
   - Utilize a programmatic `browser_subagent` task to systematically open the dashboard, try to rapidly spam clicks on the quadrant shifts, offload thoughts to the Second Brain, and time-travel dates (triggering `checkDailyResets`).
   - Collect error traces and visual anomalies.
3. **Refine:**
   - Update `runbook.md` with the observed stability rules.
   - Clean up orchestration ledger.

## 3. How (Implementation Steps)
1. Patch `store.js` and `Dashboard.js` to tighten null checks on strings and debounce DOM events.
2. Trigger `browser_subagent` for "Brute Force QA".
3. Evaluate the subagent's returned exceptions and write secondary patches if the subagent uncovers new race conditions.
4. YIELD the report.
