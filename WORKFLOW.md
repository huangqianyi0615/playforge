---
repo_name: playforge
main_branch: main
staging_branch: ai-staging
verify_cmd: python3 -m compileall -q playforge tests && python3 -m unittest discover -s tests -q
concurrency_cap: 2
max_review_rounds: 2
forbidden_paths:
  - .github
  - WORKFLOW.md
  - web/desktop-updater.js
  - src-tauri
extra_path:
  - /opt/homebrew/bin
  - /opt/homebrew/sbin
---

# PlayForge Autonomous Workflow Rules

- Preserve 100% zero-dependency Python 3.14 backend and pure static `web/` frontend (NO Node.js, NO npm, NO external CDN links, NO external image/audio fetches).
- Every mini-game must be genuinely playable with crisp touch + keyboard/mouse controls, charming non-generic visual craft (warm editorial daylight palette `#FAF7F0`), and connected to the 3:4 (900×1200) Canvas shareable result poster exporter.
- Avoid homogenized clones: prioritize delightful tactile micro-physics, witty copy, and instant 3-second "I want to screenshot and share this" moments.
- Keep `web/index.html` working cleanly on 390px mobile and 1440px desktop with zero horizontal overflow.
- Every change must include automated tests in `tests/` and pass `python3 -m compileall -q playforge tests && python3 -m unittest discover -s tests -q`.
