# ADR: Rule of 3 Date Isolation & Routine Copy/Paste

## 1. Context
- **Bug**: Rule of 3 limits check the entire global `tasks` array, meaning 3 R3 tasks today prevent creating R3 tasks tomorrow.
- **Feature**: Users want to copy daily task routines and paste them onto different dates, supporting full replacement or missing-item merging.

## 2. Decision & Architecture
- **Rule of 3 Fix**:
  - In `Dashboard.js` -> `addDemandTask()`, filter `store.state.tasks` using the same date-resolution logic used for rendering `rawTasks`. Check R3 limits strictly against tasks assigned to `viewDateStr` (or active roll-over tasks if viewing today).
- **Copy/Paste Logic**:
  - Create `store.copyRoutine(tasks)`: Maps active tasks into template objects (stripping IDs, stripping completion states) and saves them to `localStorage` under a dedicated clipboard key or within `store.state.clipboard`.
  - Create `store.pasteRoutine(targetDate, mode)`: 
    - `mode: 'replace'`: Deletes all active tasks assigned to `targetDate` and inserts the clipboard templates.
    - `mode: 'merge'`: Inserts only clipboard templates whose `title` does not already exist on `targetDate`.
- **UI Integration**:
  - Add `[ Copy Routine ]` and `[ Paste Routine ]` ghost buttons next to the "Life Demands" module header.
  - When `Paste` is clicked, display a custom overlay modal asking the user to choose "Replace Entire Day" or "Merge (Add missing tasks only)".

## 3. Execution Plan (No Yielding)
1. Add state methods `copyRoutine` and `pasteRoutine` in `store.js`.
2. Update `Dashboard.js` to fix the R3 validation.
3. Update `Dashboard.js` UI to include the Copy/Paste buttons.
4. Add the overlay UI and event delegation for the Paste flow.
5. Observe terminal `node --check`.
6. Refine documentation and yield.
