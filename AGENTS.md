# AGENTS.md — fam-super-bowl-squares-2026

Single instruction file for Claude Code (`CLAUDE.md` -> `@AGENTS.md`), Codex, and Antigravity. Global rules, Quiet PC rules, and safety policies apply.

## Project
Real-time multiplayer Super Bowl Squares web app (10x10 grid + live quarter winners) built as a zero-build static `index.html` using Firebase Realtime Database and deployed on Vercel. Read `STATUS.md` when history matters.

## Verified Commands
- Diff hygiene: `git diff --check`
- Zero-build static site (`vercel.json` serves `.`); verify rendered desktop + mobile UI and browser console with a local static server + headless browser.

## Surface & Craft
- **Tier 2 (Family Game-Day App):** Follow Brian's DESIGN-SYSTEM-2026 standard (kept in his private BrianOS standards). Tactile press craft, tabular scoreboard numerals, responsive 10x10 grid, `prefers-reduced-motion`, and WCAG AA contrast.

## Safety & Verification
- Deterministic guard in `.agents/hooks/pre-tool-guard.mjs` blocks `.env*` access, prod deploys, force-pushes, and direct pushes to `main`/`master`.
- Keep family names and private pool details private; never embed secret admin credentials in `index.html`.
- Visually verify the board and claim flow in a headless browser before handoff.
