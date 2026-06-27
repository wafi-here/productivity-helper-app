# ADR: Date Travel & Future Scheduling

## 1. Context
Users need to schedule tasks for tomorrow during night-time preparation. Additionally, the dashboard should act as a time machine, allowing users to scroll back to yesterday to view historical completions directly from the main view instead of navigating exclusively to the History page.

## 2. Decision & Architecture
- **State Introduction (`Dashboard.js`)**: Introduce `currentDateOffset` (integer) where `0` is today, `1` is tomorrow, and `-1` is yesterday.
- **Data Model Update (`store.js`)**: Add `targetDate` to the task schema.
- **Rendering Logic**:
  - **Past (`offset < 0`)**: Fetch from `store.state.taskHistory` where completion date matches the viewed date. Render in Read-Only mode (hide Add Task UI).
  - **Today (`offset === 0`)**: Fetch from `store.state.tasks` where `targetDate <= today` or undefined. This maintains the "roll-over" mechanic for incomplete tasks.
  - **Future (`offset > 0`)**: Fetch from `store.state.tasks` where `targetDate === viewDate`.
- **Task Creation**: When adding a task, inject `targetDate: viewDate`.

## 3. Execution Plan (No Yielding)
1. Update `store.js` to accept `targetDate` in `addTask`.
2. Update `Dashboard.js` with `currentDateOffset` logic, date navigation buttons, and filtered rendering.
3. Test locally without breaking the build command constraint.
4. Document and refine.
