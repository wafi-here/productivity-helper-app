# Architecture Decision Record: Absolute Time Blocks

## 1. Context & Why
The Time Blocking feature previously rendered tasks statically inside the hour slot they started in. Their height was dictated purely by content padding, not duration. This caused a 6-hour time block to look identically sized to a 30-minute block, breaking the visual mental model of a calendar.

## 2. What (The Proposal)
We will switch `.tb-block` to use absolute positioning relative to `.timeline-container`.
Since we have 18 hours (6 AM to 11 PM), and each hour slot is strictly 60px tall, we can map 1 minute = 1 pixel.

## 3. How (Technical Implementation)
1. **pages.css**:
   - Update `.timeline-hour` to have a strict `height: 60px; box-sizing: border-box;` instead of `min-height`.
   - Update `.timeline-blocks` or just remove it, as blocks will be absolutely positioned inside `.timeline-container`.
   - Update `.tb-block` to `position: absolute; width: calc(100% - 20px); z-index: 1;`. Add `overflow: hidden;`.

2. **TimeBlocking.js**:
   - Separate the hour grid rendering from block rendering.
   - For each block, calculate:
     - `topOffset = ((startHour - 6) * 60 + startMinute) + 'px'`
     - `duration = ((endHour * 60 + endMinute) - (startHour * 60 + startMinute))`
     - `height = duration + 'px'`
   - Render the blocks as direct children of `.timeline-container`.

## 4. Edge Cases
- **Overlaps:** If two blocks overlap, one will visually render on top. For this simple MVP, absolute overlapping without horizontal shifting is acceptable, as the user is meant to strictly time block sequentially.
- **Short blocks:** A 15-minute block is 15px high. We need a minimum height or hidden overflow so the text doesn't break the container. We'll add `min-height: 24px` and `overflow: hidden`.
