# Architecture Decision Record: Hours & Minutes Estimator

## 1. Context & Why
The Eisenhower Matrix task creation modal only supported estimating time in minutes. For tasks taking several hours (e.g., a 6-hour task = 360 minutes), this forced the user to do mental math, adding cognitive friction, which goes against Zenith's design principles.

## 2. What (The Proposal)
We will update the "Add Task" and "Edit Task" modals in `EisenhowerMatrix.js` to include two distinct number inputs:
- **Hours:** 0 to 24 (Default 0)
- **Minutes:** 0 to 59 (Default 30)

The task model in the backend (`store.js`) will still save the absolute duration in `estimatedMinutes`. The modal will handle the conversion: `(hours * 60) + minutes`.
Additionally, the task card display will be updated to conditionally show `Xh Ym` instead of just `Zm` if the time exceeds 60 minutes.

## 3. How (Technical Implementation)
1. **`renderTaskCard`**: Add logic to convert `task.estimatedMinutes` to an `h m` format. 
   - Example: 135m -> `2h 15m`. 
   - 45m -> `45m`.
2. **`showAddTaskModal`**: Replace the single input with a flex-row containing two inputs (Hours and Minutes). Calculate total minutes in `onConfirm`.
3. **`showEditTaskModal`**: Deconstruct `task.estimatedMinutes` into `hours` and `mins` for the initial values of the two inputs. Calculate total minutes on save.

## 4. PlantUML Architecture Diagram
```plantuml
@startuml
[EisenhowerMatrix UI] -> [Modal UI] : User clicks "Add Task"
[Modal UI] -> [Modal UI] : User enters 2 Hours, 15 Mins
[Modal UI] -> [Store] : Saves estimatedMinutes: 135
[Store] -> [EisenhowerMatrix UI] : Triggers re-render
[EisenhowerMatrix UI] -> [EisenhowerMatrix UI] : Formats 135 -> "2h 15m"
@enduml
```
