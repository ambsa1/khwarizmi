---
name: khwarizmi-motion-engine
description: "Khwarizmi explainers: the old JSON motion-library approach (2026-11-22) is CANCELLED (2026-12-05); every explainer/lesson now has its own design on the shared explainer core"
metadata:
  type: feedback
---

Superseded 2026-12-05 by the owner: the old `app/src/motion/` engine + `explainN.motion.json` template library is cancelled
(curriculum index `app/المناهج/00-فهرس-المناهج.md` section ٦). Now: one shared invisible core
(`عينات-ذهبية/مشترك/explainer-core.js` -> `app/src/explainer/core.ts`: regions, phone-first layout, camera windows,
16px minimum, word clock) and a NEW visual design per explainer/lesson (`app/src/explainer/scenes/...`, lazy-loaded).
Only pure math logic may be shared (`mathkit.ts`, no colours/shapes).

**Why:** the owner judged template reuse made lessons look the same; quality bar = professional standards file
`02-معايير-المهنة.md` + math motion guide `02أ-توجيه-موشن-الرياضيات.md`; sample shots are quality yardsticks, never copied.

**How to apply:** for each explainer: one idea -> three different visual proposals -> pick one and log why in the book's
`حالة-البناء.md` -> storyboard from the word-timing files -> build. Never reuse `src/motion/` or old `screens/Explainer.tsx`.
Related: [[khwarizmi-visual-direction]], [[khwarizmi-lesson-experience]]
