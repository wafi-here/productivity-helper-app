# Architecture Decision Record: Zenith Final Polish & Desktop Readiness

## 1. Context & Why
Zenith is currently a fully-functional, web-based productivity app that uses localStorage for state. The UI has been implemented across all 8 modules (Dashboard, Matrix, Rule of 3, Time Blocking, Focus Mode, Protocol, Review, Settings). 
However, there are three primary gaps preventing it from being considered a production-ready application that users can actually depend on:
1. **No Notifications:** The Pomodoro/Ultradian timer currently plays a Web Audio API beep, but if the user has Zenith in a background tab, they have no visual cue that their timer has completed.
2. **Lack of Power-User Accessibility:** A command-center application requires keyboard shortcuts to minimize mouse-dependency. Monk Mode lacks an escape hatch (other than the button) and the timer lacks a quick pause.
3. **Mobile Polish:** The layout works generally well on mobile, but there are specific edge cases (e.g. sidebar navigation overlap, touch targets, matrix drag-and-drop constraints on touch devices) that need addressing.

## 2. What (The Proposal)
We will implement the following architectural enhancements:
- **Web Notification API Integration:** We will request notification permissions on application start (or when the timer is first used). When a focus or break session completes, we will fire a system-level notification.
- **Global Keyboard Shortcut Manager:** We will implement a centralized event listener in `main.js` or `utils.js` that intercepts keydowns. 
  - `Space`: Toggle play/pause for the timer (if on the Focus page).
  - `Escape`: Exit Monk Mode.
- **Mobile CSS Refinements:** Adjust media queries to ensure the matrix layout stacks correctly on mobile, and ensure touch-events are handled smoothly for draggable task cards.

## 3. How (Technical Implementation)
### A. Notifications
In `src/utils.js`, we will add a `sendNotification(title, body)` function.
```javascript
export function sendNotification(title, body) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: '/zenith-icon.svg' });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then(permission => {
      if (permission === "granted") new Notification(title, { body, icon: '/zenith-icon.svg' });
    });
  }
}
```
In `src/pages/FocusMode.js`, inside `handleTimerComplete()`, we will invoke `sendNotification()`. We also need to request permission when the user clicks "Start Focus" for the first time.

### B. Keyboard Shortcuts
In `src/pages/FocusMode.js`, we will add a global keydown listener during initialization that checks for `e.code === 'Space'`. We will ensure it doesn't trigger if the user is typing in an input field.
The Escape key listener is already partially implemented in the Monk Mode overlay, but we need to ensure it's robust.

### C. Mobile Enhancements
We will review `src/styles/pages.css` and `components.css`. Specifically, the matrix grid (`.matrix-grid`) needs to drop to a 1-column layout on screens smaller than 768px. Drag and drop on mobile browsers doesn't use the HTML5 Drag and Drop API by default, so we might need a polyfill or fallback (like tap to move) if drag and drop fails on mobile, but for now we will ensure the CSS layout is responsive.

## 4. PlantUML Architecture Diagram
```plantuml
@startuml
package "Zenith Application" {
  [FocusMode.js] --> [Utils.js] : requests notification
  [Utils.js] --> [Browser Notification API] : fires system alert
  [FocusMode.js] --> [Keyboard Events] : listens for Space/Esc
}
@enduml
```
