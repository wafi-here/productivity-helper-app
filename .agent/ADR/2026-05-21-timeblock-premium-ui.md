# Architecture Decision Record: Premium Calendar UI & Cutoff Fix

## 1. Context & Why
The Time Blocking feature has two minor polish issues:
1. **Dropdown Cutoff:** The minute selection dropdown wrapper has a fixed width of `70px` but the inner select padding-right cuts off `:30` into `:3`.
2. **Static/Slide-Sideways Hover:** The hover animation of `.tb-block` shifted it horizontally which felt clunky. We need a modern, elegant "Google Calendar" floating lift effect and smooth entry animation when blocks are placed.

## 2. What (The Proposal)
- Widen the minute dropdown wrappers from `70px` to `90px` to guarantee standard text fitting.
- Apply a floating lift scale and drop shadow on `.tb-block` hover instead of a horizontal slide.
- Add a beautiful `popIn` scale entry animation to make block creation feel dynamic and rewarding.

## 3. How (Technical Implementation)
1. **pages.css**:
   - Change `.tb-block:hover` transition from `translateX` to `translateY(-2px)` with shadow expansion and brightness filter enhancement.
   - Define a custom `@keyframes popIn` scale-up entry animation and apply it to `.tb-block`.
2. **TimeBlocking.js**:
   - Locate select wrappers style and update `width: 70px` to `width: 90px`.

## 4. PlantUML Diagram
```plantuml
@startuml
[*] --> TimeBlockCreated
TimeBlockCreated --> popInAnimation : Entry Triggered
popInAnimation --> FloatingState : Animation Completes
FloatingState --> LiftedState : Hover Event (translateY & Shadow)
LiftedState --> FloatingState : Hover Exit
@enduml
```
