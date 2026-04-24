# Agent Instructions (Repo)

This repository keeps the "source of truth" for project process / rules in `docs/`.
Do **not** ask the user each session to "check docs path" first. Assume the following by default:

## Default Workflow

1. When implementing or changing behavior, first consult the relevant document(s) under `docs/`.
2. If the request conflicts with `docs/`, call out the conflict explicitly and ask which should win.
3. When you make code changes, update the corresponding `docs/*.md` if the change affects the process/rules.

## Docs Map

- `docs/visual-novel-dev-plan.md`
  - Overall development plan, data model, system rules, and test plan.
- `docs/renpy-feature-definition.md`
  - Ren'Py UI/feature definitions and UX constraints.
- `docs/renpy-menu-map.md`
  - Menu structure / navigation mapping.
- `docs/renpy-ui-transition-prep.md`
  - UI transition / implementation preparation notes.

## Guardrails

- Prefer `docs/*.md` as authoritative over ad-hoc conversation memory.
- If docs are ambiguous, propose a concrete interpretation, then ask for confirmation.
- Keep changes consistent: behavior, tests, and docs should match.

