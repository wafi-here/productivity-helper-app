# UI Resilience & Drafts Pattern
- **Date**: 2026-05-25
- **Context**: Resolving ephemeral UI state loss during browser refreshes or internal app navigation.
- **Problem**: Text entered into `<textarea>` or `<input>` components (e.g. Second Brain offloader, Dashboard new demands) would be lost on re-render.
- **Pattern Implemented**: `store.state.drafts` object serves as a volatile persistence layer backed by `localStorage` (via existing debounced save).
- **Execution**: DOM events (`input`) dynamically mutate the corresponding `draft` key in the Store. Elements explicitly set `value="${store.state.drafts[key]}"` during innerHTML template interpolation. Upon submission, the associated draft key is cleared.
- **Takeaway**: When implementing high-friction inputs in vanilla JS / template literal apps, always bind a draft state to `input` events and read it back on render to ensure data loss prevention without full frameworks like React.

# Vanilla JS Full Re-render Focus Restoration Pattern
- **Date**: 2026-05-25
- **Context**: Preventing input typing interruption during automatic UI re-renders (like ticking timers or background data syncs).
- **Problem**: Calling `innerHTML = template` destroys the DOM node that the user is actively typing in, resulting in lost focus and a frustrating UI/UX bug where the keyboard disappears or keystrokes are dropped.
- **Pattern Implemented**: Cache `document.activeElement` data (`id`, `dataset.id`, `selectionStart`, `selectionEnd`) before `innerHTML` update. Immediately after the update, re-query the newly created DOM node matching the ID and call `.focus()` and `.setSelectionRange()`.
- **Takeaway**: In vanilla JS apps, you can achieve React-like "re-render without focus loss" by manually tracking and restoring the focus state wrapping the main UI refresh function.

# Localized Timezone Date Extraction Pattern
- **Date**: 2026-05-26
- **Context**: Resolving date rollover offsets and timezone desynchronization.
- **Problem**: UTC-based `new Date().toISOString().split('T')[0]` rolled over at UTC midnight, breaking history logging, streaks, and resetting morning protocols early for users in non-GMT timezones.
- **Pattern Implemented**: Implement localized date string generation matching `YYYY-MM-DD` utilizing local primitives (`getFullYear`, `getMonth` + 1, `getDate`). Avoid standard ISO conversions unless timezone shifts are explicitly added.
- **Takeaway**: Calendar dates targeting task boards, streak progress, and daily onboarding setups must always be determined using local date boundaries rather than raw UTC timestamps.

# Headless Background Catch-Up Pomodoro Engine Pattern
- **Date**: 2026-05-26
- **Context**: Keeping Pomodoro/focus timers functioning seamlessly across page refreshes and route changes without UI freezes.
- **Problem**: Storing work ticking exclusively in UI-bound workers stops state transitions if the user is on the Dashboard or refreshes the window.
- **Pattern Implemented**: Persist a target epoch timestamp (`targetEndTime = now + duration`). Expose a global background ticker running every 10s. If the timer has completed while away, perform an automated catch-up algorithm checking whether the work segment (and subsequent break segment) has expired, then update stats and trigger system notifications dynamically.
- **Takeaway**: Timers must rely on stateless clock calculations backed by background heartbeat catching, rather than active UI threads or memory-bound interval loops.
