---
name: khwarizmi-no-ui-sounds
description: "Khwarizmi has no sound on taps, navigation, back, menus or inside explainers; only earned moments sound"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 7d264247-54b5-41ba-b15d-1ade4026e024
  modified: 2026-12-06T16:48:57.832Z
---

Owner decision 2026-12-06: every button/tap/back/transition/menu sound in the app was extremely annoying, and the motion-graphics sound effects in explainers were unprofessional. Now both players gate by an allowlist: `EARNED` in `app/src/school/sfx.ts` (correct, lesson-done, exam-pass, title-*) and in `app/src/audio/SoundManager.ts` (star, celebrate, build). The global click-tap listener and explainer effect playback were removed.

**Why:** the owner found the sounds cheap and intrusive; they cover the narrator.

**How to apply:** never add a sound effect to a button, screen change or explainer. A new sound needs a clear "the child earned this" reason and the owner's ok. Related: [[khwarizmi-real-drawings-and-hooks]], [[khwarizmi-lesson-experience]].
