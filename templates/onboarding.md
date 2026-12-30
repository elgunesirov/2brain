---
title: Onboarding interview
summary: Optional one-question-at-a-time interview for useful assistant context
tags: template
aliases: onboarding, tanışlıq, AI sualları, adım, seçimlərim
status: active
source: verified
created: 2026-12-30
verified: 2026-12-30
---

# Onboarding interview

Run this when `core/identity.md` has `status: not-onboarded`. Ask one question at a time. The user may skip or stop at any time. Do not delay a directly requested task if the user declines onboarding.

1. How should I address you?
2. Which language should we use? Should the rest of these questions also be in that language?
3. What do you do, and what are you strongest at?
4. Which technologies and tools do you use most?
5. Which computers and operating systems do you use?
6. How do you prefer answers: concise, detailed, with code, or another way?
7. What should I never do without asking first?
8. What frustrates you most about AI assistants?
9. What are your main goals right now?

After the interview, ask once where the answers should be stored: this project folder, a private location the user provides, or nowhere. Save only information the user chose to share and approved for that destination. Mark user-provided information with `source: user` and set identity status to `onboarded` only when the user completes the interview.
