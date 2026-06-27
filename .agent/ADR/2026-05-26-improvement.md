# Architectural Proposal: Zenith System Optimization & UX Hardening

This Architectural Decision Record (ADR) details the systematic analysis, bug identification, and optimization pipeline for **Zenith**. The goal is to maximize code resilience, eliminate timezone shift regressions in rollover reset logic, refine SPA input persistence, and elevate the thought conversion UX to deliver a state-of-the-art product.

---

## 1. Deep Context & Problem Diagnosis

Based on a thorough, exhaustive scan of the codebase (`src/store.js`, `src/utils.js`, `src/pages/Dashboard.js`, `src/pages/SecondBrain.js`, `src/pages/FocusMode.js`), several critical bugs and UX friction points have been identified:

### A. The Local Timezone Rollover Bug (Resets & History Migrations)
- **Problem**: `checkDailyResets()` uses `new Date().toISOString().split('T')[0]` to determine "today". Since `toISOString()` outputs the UTC date, the system triggers resets or date evaluations on UTC boundaries. For users in timezones like `UTC+7`, the reset occurs at **7:00 AM local time** instead of **12:00 AM midnight**.
- **Impact**: Completed tasks from yesterday are migrated late or early. Daily focus minutes and session counts reset in the middle of the user's morning productivity peak, leading to data loss and immense frustration.
- **Solution**: Implement a timezone-aware, localized date string builder that calculates the current date using the system's timezone offset, e.g., `new Date(Date.now() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0]`.

### B. Draft State Persistence & Input Clearing Desync
- **Problem**: The dashboard "Add Demand" form successfully synchronizes inputs to `store.state.drafts` on typing. However, when the user clicks **+ Add Demand**, the DOM elements are cleared, but `store.state.drafts.demandTitle` and `store.state.drafts.demandDesc` are *not* cleared in the store.
- **Impact**: When navigating away or refreshing, the form re-hydrates with the old, already-created task data!
- **Solution**: Surgically clear the respective draft keys in the store upon successful task submission.

### C. Inefficient Double-Save Event Loops (Notepad Autosave)
- **Problem 1**: In `db-note-text`, typing triggers a 500ms debounced write. If the user blurs the field *before* the 500ms timeout, the `blur` listener immediately calls the write, and then the timeout fires again, executing a second, identical write.
- **Problem 2**: In `db-note-title`, listeners are bound to both `change` and `blur`. In standard text inputs, `change` is fired on blur. This leads to double-saving and double-render cycles on every edit.
- **Solution**: Cancel the active debounced timeout on blur for `db-note-text`, and remove the duplicate `change` event listener on `db-note-title` (relying solely on `blur`).

### D. Thought Conversion UX Limitation (Pillar & Details Selection)
- **Problem**: Converting a captured thought into an Eisenhower matrix task via the Second Brain converts it using hardcoded values: default pillar (`creative`), default quadrant (`q2`), no subtask/details translation, and no title editing capability.
- **Impact**: Disrupted user workflows. The user has to manually edit the created task afterwards.
- **Solution**: Refactor the Second Brain conversion modal to allow custom editing of the title (pre-filled with the thought text), selecting the exact target Pillar (Creative, Experiential, Attitudinal), checking a "Rule of Three" flag, and translating any elaborate research details directly into the task description.

---

## 2. Proposed Architecture & System Flow

```
+-----------------------------------------------------------------------------------+
|                                  ZENITH STORE                                     |
|  - Manages reactive state via localStorage                                       |
|  - Emits events on change (change:tasks, change:timer, etc.)                      |
|                                                                                   |
|  +---------------------------+       +-----------------------------------------+  |
|  |   Timezone-Aware Dates    |       |         Daily Reset Controller          |  |
|  |  getLocalDateString()     |<======| - Computes local midnight resets        |  |
|  |  Prevents UTC shift bug   |       | - Handles rollover & 3-day history purge|  |
|  +---------------------------+       +-----------------------------------------+  |
+-----------------------------------------------------------------------------------+
        ^                                               || (Triggers re-render)
        |                                               \/
+-------------------------------+             +-------------------------------------+
|        SECOND BRAIN           |             |            DASHBOARD                |
|  - Capture mental overflows   |             |  - Notebook-Style All-in-One Page   |
|  - Enhanced Thought Converter |             |  - Persisted Ephemeral Drafts       |
|    - Title edit               |             |  - Debounced Notepad Saves          |
|    - Pillar picker            |             |  - Background focus sync            |
|    - Rule of 3, Quadrant maps |             |                                     |
+-------------------------------+             +-------------------------------------+
```

---

## 3. Implementation Plan (Why, What, & How)

### Phase 1: Date & Rollover Safety (Core State)
- Implement `getLocalDateString()` internally in `store.js` and export it in `utils.js`.
- Patch `checkDailyResets()` to use local time dates for checking `sessionDate` and historical task rollover.
- Update `pasteRoutine()` and task creation logic to resolve dates relative to local system timezone.

### Phase 2: Input Resilience & Draft Sync (Dashboard & Notes)
- Modify `addDemandTask()` in `Dashboard.js` to clear `demandTitle` and `demandDesc` in the store's drafts upon addition.
- Optimize notepad blur event listeners:
  - Cancel `debounceTimer` on `db-note-text` blur.
  - Retain only `blur` and `keypress` events on `db-note-title`.
- Hook a `change:timer` store listener to refresh the dashboard, ensuring background focus sessions sync seamlessly.

### Phase 3: Premium Second Brain Conversion Flow (Second Brain Page)
- Redesign the convert thought modal to prompt for:
  - Editable Task Title (pre-filled)
  - Target Pillar (Creative, Experiential, Attitudinal)
  - Target Quadrant (Q1, Q2, Q3, Q4)
  - Rule of 3 flag (optional)
  - Task Description (pre-filled with elaboration details)
- Utilize the reactive `store.addTask()` to commit the new task, and cleanly archive the offloaded thought.

---

## 4. Verification Plan

### Automated Tests
- Run `node tests/store.test.js` and `node tests/utils.test.js` to ensure baseline correctness.
- Update `tests/store.test.js` to cover the new timezone-aware date comparisons and robust conversion mappings.

### Manual Scenarios (Brute-Force QA)
- Verify date boundaries by time-traveling (using date offset navigators).
- Test rapid-succession quadrant changes on active tasks.
- Verify draft persistence by typing in inputs, navigating between pages, and checking that values are preserved.
- Verify thought conversion maps pillars, quadrants, titles, and descriptions correctly.
