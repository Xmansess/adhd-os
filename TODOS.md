# TODOS

Deferred work, with enough context to pick up cold.

## P2 — DONE (nav grouping + Plan merge, non-destructive)
- **Shipped 2026-05-27:** Sidebar grouped into 4 clusters (Today / Plan / Library +
  Trash, Settings); Projects + Education unified under one "Plan" tab with a
  Goals/Projects toggle; MobileNav updated. Everything stays one click away (grouped,
  not buried) since out-of-sight = out-of-mind for ADHD.
- **Deliberately NOT done — deeper data-store merge (optional):** `projects` (name +
  tasks) and `goals` (title + subgoals) are still separate stores; the Plan tab unifies
  them at the *presentation* layer only. A true single-store merge would need a data
  migration (Top-3 pins, per-project calibration, drag state) for little extra user
  value now that they share one surface. Revisit only if the two shapes must behave
  identically.

## Write a formal DESIGN.md (design debt)
- **What:** Codify the Pocket Notebook design system into a DESIGN.md (palette, type
  scale, the .pn-card / .eyebrow / .pn-hr-dashed vocabulary, motion conventions incl.
  credits-toast and prefers-reduced-motion, and the forgiveness principles: no red,
  no "failed", forgiving consistency signal).
- **Why:** Today the system is implicit in tailwind.config.js + index.css. A DESIGN.md
  gives future design reviews and contributors one source of truth instead of
  reverse-engineering CSS.
- **Context:** Surfaced by /plan-design-review 2026-05-27. Effort S. Non-blocking for Phase 1.

## P1 open questions to resolve before Phase 2 (timeline)
- Define day boundary as local `dateKey` and decide rollover behavior for undone blocks
  (carry forward vs auto-archive).
- Decide explicit bucket/slot for timeless items on the bucketed now-line.
- Habit blocks are not draggable today (needs a `blockId` back-write in TodayView ~773)
  if the timeline should allow moving habits between buckets.
