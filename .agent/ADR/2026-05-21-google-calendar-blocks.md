# Architecture Decision Record: Google Calendar Style Time Blocks

## 1. Context & Why
The user requested a cleaner, more solid UI for the time blocks, specifically referencing the design of Google Calendar. The previous design featured a semi-transparent background with a thick left-accent border. Google Calendar uses solid, vibrant blocks with minimal padding and white text for high contrast.

## 2. What (The Proposal)
We will redesign the `.tb-block` UI:
- **Background**: Solid color based on user selection (no opacity).
- **Border**: Remove the thick left border.
- **Radius**: Reduce the border-radius for a slightly sharper, classic calendar look.
- **Typography**: Make text white (`#fff`) with tighter padding and smaller fonts. Title will be bolded.
- **Tasks**: Any nested task lists will also use semi-transparent white text for contrast against the solid background.

## 3. How (Technical Implementation)
1. **TimeBlocking.js**:
   - Update block inline style: `style="top:${topOffset}px; height:${height}px; background-color:${block.color};"`
   - Update tasks list color from `var(--text-tertiary)` to `rgba(255, 255, 255, 0.85)`.
2. **pages.css**:
   - Update `.tb-block` padding to `4px 8px`.
   - Update `.tb-block` border-radius to `var(--radius-sm)` or `4px`.
   - Remove `border-left`.
   - Set base text color to `#fff`.
   - Update `.tb-block-title` to `color: #fff` and `font-weight: 600`.
   - Update `.tb-block-time` to `color: rgba(255, 255, 255, 0.9)` and `font-size: 10px`.

## 4. Edge Cases
- **Contrast**: If a user selects a very light color, white text might be hard to read. However, our predefined palette (`var(--accent-primary)`, `var(--accent-success)`, etc.) are vibrant/dark enough to support white text beautifully.
