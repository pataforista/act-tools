# Project Instructions for AI Agents

This file provides instructions and context for AI coding agents working on this project.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:1105d646 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->


## Build & Test

Sin paso de build ni dependencias de runtime (ES Modules nativos, librerías vendorizadas en `vendor/`).

```bash
npm test   # Ejecuta la suite con node --test (actualmente 37 pruebas en tests/)
```

## Architecture Overview

PWA offline-first para uso clínico en sesión basada en ACT (**v1.1**, ver `docs/22_enmienda_v1.1.md`):

- `index.html` / `app.js` — punto de entrada, barra fija superior (`app-bar`), enrutamiento, pausa y SOS
- `core/` — estado volátil en `sessionStorage` (`state.js`), exportación/importación `.json` (`sessionio.js`), arroyo (`arroyo.js`), navegación atrás (`back.js`), audio (`audio.js`), animaciones (`animations.js`), escape HTML (`security.js`)
- `data/config.js` — definición de los módulos y procesos del Hexaflex/Triflex
- `modules/` — una pantalla por módulo/herramienta (`hexaflex`, `abrirse`, `presente`, `importa`, `analisis`, `estres`, `sos`, `resumen`)
- `ui/` — shell y menú de sesión (`shell.js`), arte SVG (`arte.js`), utilidades compartidas (`utils.js`)
- `styles/main.css`, `assets/`, `fonts/`, `icons/`, `vendor/`, `service-worker.js` (`act-clinical-v9`)

## Conventions & Patterns

- **Marco Canónico v1.0 + Enmienda v1.1**: sin persistencia longitudinal, sin puntuaciones ni radar, sin feedback automático, sin promesas de alivio. El respaldo duradero es el archivo `.json` que exporta el clínico.
- **Copy clínico (`docs/08_copy_clinico.md`, `docs/09_copy_herramientas.md`)**: segunda persona neutra (sin voseo), lenguaje cotidiano en pantalla, sin emojis ni guía clínica desplegable en UI (referencia en `docs/24_guia_clinica_herramientas.md`).
- **Offline-first**: cualquier archivo nuevo servido por la app debe agregarse a `ASSETS` en `service-worker.js` (sin `skipWaiting()` automático en `install`, para no recargar en mitad de una sesión).
- **Seguridad**: escapar siempre texto libre del usuario con `escapeHTML` de `core/security.js`.

## Revisiones (Beads)
- Antes de crear una tarea, ejecuta `bd search "<palabras clave>"` (incluye cerradas).
  Si existe, actualizala o reabrela; no crees otra.
- Una revision del proyecto empieza con `bd ready` y `bd list --status=open`, no releyendo todo el codigo.
- Nunca pongas datos personales o sensibles en titulos ni descripciones de tareas.
- En ACT In-Session (`act-tools`), los documentos normativos de `docs/` (`00_marco_canonico.md`, `01_gobernanza_y_reglas.md`, `19_acta_congelacion_sistema_v1.md`, `22_enmienda_v1.1.md`, `23_herramientas_transversales.md`) son la fuente de verdad clínica y arquitectónica; `bd` gestiona el flujo operacional de agentes.