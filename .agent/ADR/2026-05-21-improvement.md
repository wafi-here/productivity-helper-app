# Architectural Decision Record (ADR): Viktor Frankl inspired "Life Demands" Integration

## Context & Background

Modern productivity tools often reduce execution to a mindless list of atomic, detached tasks, leading to "productivity theater" and burnout. Viktor E. Frankl’s work in Logotherapy teaches us that human beings are motivated by a "will to meaning." We discover meaning in life through three distinct pathways:
1. **Creative Demands (Work & Deeds):** Creating a work, doing a deed, contributing value.
2. **Experiential Demands (Love & Encounters):** Cherishing connections, art, nature, or helping others.
3. **Attitudinal Demands (Stance toward inevitable suffering):** The stance we choose when facing unavoidable challenges.

By integrating "Life Demands" directly into the Zenith Productivity System, we ground daily action items (tasks) in a larger framework of meaning. Tasks are no longer just chore-like duties; they are active "answers" to specific "demands" life places on us.

## Proposed Architecture

To maintain the responsive, local-first, glassmorphic design system of Zenith, we will integrate this feature as follows:

```
+--------------------------------------------------------------+
|                         Zenith App                           |
+--------------------------------------------------------------+
                               |
                               v
+--------------------------------------------------------------+
|                         SPA Router                           |
|       (src/router.js -> Regsiter #/life-demands)            |
+--------------------------------------------------------------+
                               |
                               v
+--------------------------------------------------------------+
|                       LifeDemands Page                       |
|           (src/pages/LifeDemands.js [NEW])                   |
+--------------------------------------------------------------+
                               |
            +------------------+------------------+
            |                  |                  |
            v                  v                  v
     [Pillar: Work]     [Pillar: Love]     [Pillar: Stance]
            |                  |                  |
            +------------------+------------------+
                               |
                               v
+--------------------------------------------------------------+
|                         State Store                          |
|   (src/store.js -> state.lifeDemands & reactive operations)  |
+--------------------------------------------------------------+
```

### 1. State Store Modifications (`src/store.js`)
We will extend the local state store to support a `lifeDemands` array. Each demand object will conform to this schema:
```typescript
interface LifeDemand {
  id: string;          // UUID
  title: string;       // E.g., "Contribute to open source"
  description: string; // Detail
  pillar: 'creative' | 'experiential' | 'attitudinal';
  createdAt: string;   // ISO date
  actions: {           // Embedded granular sub-actions
    id: string;
    text: string;
    completed: boolean;
  }[];
}
```
We will implement reactive mutators in `store.js`:
- `addLifeDemand(demand)`
- `updateLifeDemand(id, updates)`
- `deleteLifeDemand(id)`
- `addLifeDemandAction(demandId, text)`
- `toggleLifeDemandAction(demandId, actionId)`
- `deleteLifeDemandAction(demandId, actionId)`

### 2. Router & Sidebar Setup
- **`src/components/Sidebar.js`**: Add a navigation item `#/life-demands` labeled "Life Demands" with a new dedicated icon (reusing a modified version of the `target` or `brain` SVG icon, or a customized heart/handshake icon to signify contribution and care).
- **`src/main.js`**: Add the route `/life-demands` and associate it with the newly created page renderer and initializer in `src/pages/LifeDemands.js`.

### 3. High-Fidelity UI/UX Design (`src/pages/LifeDemands.js`)
We will design a gorgeous, responsive, glassmorphic layout divided into three sections corresponding to Frankl's pillars:
1. **Creative (Work & Contribution):** Dark violet-glow background matching Zenith's core styling.
2. **Experiential (Love & Encounters):** Emerald-green subtle highlights for peace, relationships, and nature.
3. **Attitudinal (Stance & Resilience):** Amber/orange indicators signifying courage, endurance, and mindfulness.

Inside each column/tab:
- A progress visualization (e.g. `(Actions completed / Total actions) * 100%`) represented as a sleek mini linear progress bar or a circular percentage ring.
- Quick inline forms to add a new life demand directly to a specific pillar.
- Expandable cards detailing each demand, showing embedded actionable steps.
- Addable sub-items with quick toggle checkboxes and clear delete buttons.
- A beautiful greeting widget that randomly injects inspiration: `"Life asks us a question, and we must answer it by being responsible." — Viktor Frankl`.

## Verification Plan

### Automated Checks
- Validate syntax and module exports after implementation.
- Run local Vite developer build to ensure no TypeScript or packaging regressions occur.

### Manual Interactions (Simulated or verified in QA)
- Verify that clicking "Life Demands" in the sidebar correctly transitions to the new page.
- Test adding new demands to "Creative", "Experiential", and "Attitudinal" pillars.
- Confirm state updates persist across page reloads by checking local storage serialization in Chrome/headless browser environment.
