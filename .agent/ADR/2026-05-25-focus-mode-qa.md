# Autonomous Plan: Focus Mode & System QA
**Date**: 2026-05-25

## 1. Deep Context Load & Exhaustive Analysis
**What:** The user reported a critical bug in the Focus Mode timer: refreshing the page resets the remaining time (or restarts it), losing the user's progress in their current Pomodoro/Ultradian sprint. Additionally, a system-wide QA sweep was requested.
**Why:** Timer data in `FocusMode.js` uses module-scoped local variables (`isRunning`, `targetEndTime`, `currentSeconds`, `isBreak`). While some data exists in `store.state.timer`, `targetEndTime` and `isBreak` were not persisted. Furthermore, `initFocusMode` overrides `isRunning` with a local `false` on every reload, failing to check `store.state.timer.isRunning`.
**How:**
1. **Focus Mode Persistence:** We will surgically patch `FocusMode.js` and `store.js` to continuously persist `isRunning`, `isBreak`, `currentSeconds`, and `targetEndTime` in the reactive `store.state.timer`.
2. **Page Refresh Recovery:** Update `initFocusMode()` to strictly load the state from the store on mount, checking `targetEndTime` against the OS clock `Date.now()`. If time remains, resume `startTick()` silently. If time expired while offline/refreshed, trigger `handleTimerComplete()`.
3. **QA Sweeps:** We will also look at `Dashboard.js` and `SecondBrain.js` to ensure tasks and notes do not lose critical state unexpectedly.

## 2. Proposed Architecture & PlantUML
```plantuml
@startuml
participant Browser
participant FocusMode as "FocusMode.js"
participant Store as "store.js"
participant Worker as "timerWorker"

Browser -> FocusMode : page load / refresh
FocusMode -> Store : store.state.timer (load targetEndTime, isRunning, isBreak)
alt isRunning == true && targetEndTime > Date.now()
    FocusMode -> FocusMode : currentSeconds = (targetEndTime - Date.now()) / 1000
    FocusMode -> Worker : startTick()
else isRunning == true && targetEndTime <= Date.now()
    FocusMode -> FocusMode : handleTimerComplete()
end

Worker -> FocusMode : tick
FocusMode -> FocusMode : update currentSeconds
FocusMode -> Store : _debounceSave() (implicit or explicit)
@enduml
```

## 3. Surgical Execution Steps (State 2: ACT)
1. Edit `store.js`: Add `targetEndTime: 0`, `isBreak: false` to the default `timer` state.
2. Edit `FocusMode.js`:
   - Replace module-level re-declarations with direct bindings to the store, or sync them during `initFocusMode()`.
   - In `initFocusMode()`, inject the recovery logic.
   - In `startTimer()`, save `targetEndTime`, `isBreak`, and `isRunning` to the store.
   - In `pauseTimer()`, save `currentSeconds`, clear `targetEndTime`, and save to the store.
   - Ensure the worker `onmessage` strictly uses the stored `targetEndTime` or accurately calculates remaining time.
3. Add a unit test or comprehensive test scenario using Playwright / browser tools to verify. (Since we lack Playwright files, we will verify by creating a test runner or running console assertions).

## 4. Constraint Validation
We will use surgical edits exclusively using `multi_replace_file_content` or `replace_file_content` tools to avoid token limit crashes.
