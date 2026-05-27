# TODOS

Deferred work, with enough context to pick up cold.

## P2 — Collapse nav (11 tabs → 4) + merge Projects & Education into "Big Things"
- **What:** Unify the two goal-shaped stores (`projects` = name + tasks, `goals` =
  title + subgoals; both in `src/App.jsx`) into a single "Big Things" concept, and
  group the 11 sidebar tabs into 4 (Now / Plan / Libraries / Settings).
- **Why:** Identical data shapes shown as two tabs is the biggest "where does this go?"
  fork for ADHD users. It is the highest-value consolidation in the product.
- **Pros:** Removes the core ambiguity; makes the "libraries" model in the timeline
  rebuild (P1) actually clean.
- **Cons / risk:** Needs a data migration (merge two stores, preserve Top-3 pins,
  per-project calibration, drag state) and a broad UI rework. Medium effort, but
  touches many views.
- **Context:** Surfaced by /plan-ceo-review 2026-05-27. Deferred by user during the
  opt-in ceremony. The adversarial reviewer flagged that P1 (timeline) still pulls from
  both `projects` and `goals` until this lands, so resolve the *data unification* part
  before or alongside P1 Phase 2, even if the nav collapse waits.
- **Effort:** L (human) → M (CC). **Priority:** P2. **Depends on:** nothing; unblocks clean P1.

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
