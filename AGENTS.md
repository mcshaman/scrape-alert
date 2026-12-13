# Scrape Alert

Watches web pages and emails when something appears. `scrape-alert <config>` loads each target's page in headless Chromium (Puppeteer), selects elements by CSS selector or function, filters them by RegExp, emails an alert with a screenshot and records a result in `results.json`; `send-report` emails a digest of the results. TypeScript run directly by Node 26 (no build step), shipped as a Docker image and usually run from cron.

CLIs are in `src/bin/`, everything else in `src/lib/` with tests beside it; see [project-structure.md](docs/project-structure.md).

## Quality Gates

Before reporting any change complete:

1. `npm run lint:fix` (Biome formats; don't hand-format),
2. `npm run check` (lint, `tsc` type check, then all tests; tests launch headless Chrome). For a quick loop, run one file with `node --test src/lib/<name>.test.ts`, but finish with the full check,
3. if the `Dockerfile` or `scripts/` changed: `npm run build` and `npm run demo:container`.

## Domain Concepts

- **Target**: one page to watch: `name`, `url`, `selector`, optional `pattern` (`src/lib/types.ts`).
- **Config**: a module whose default export is `from`, `to`, optional SMTP settings and `targets`. `Config`, `Target`, the CLI options and exit statuses are the user-facing contract: changing them is a major version.
- **Unreported failure**: an alert or report email, or a results write, that fails. It must make the command exit 1, since it can't email about itself; a failure for one target must never stop the others.

## Conventions

- Erasable TypeScript only: relative imports end in `.ts`, type-only imports use `import type`, no `enum`/`namespace`.
- Every promise is awaited or returned. Prefer Node built-ins; runtime dependencies stay `puppeteer` and `nodemailer`.
- Tests use `node:test`, sit beside the code as `*.test.ts`, and never use external websites, real email or `./results.json`.
- **Every commit raises the version**: run `npm run bump:patch|minor|major` first or the pre-commit hook rejects it.

## Documentation

When a change makes `README.md`, `AGENTS.md` or anything in `docs/` inaccurate (commands, options, environment variables, file layout), update it in the same commit. At the end of a task, say whether docs were checked and what changed.

## Non-negotiables

- Never commit `config.mjs`, `config.ts` or `results.json`: configs may contain SMTP credentials.
- Never put SMTP passwords on a command line or in logs; pass them as `SMTP_PASS`.

## Deeper Guidelines (read when relevant)

- Writing or changing code, errors, SMTP settings — [coding-conventions.md](docs/coding-conventions.md)
- Writing tests, faking time, time zones or SMTP failures — [testing.md](docs/testing.md)
- Adding, moving or finding files; how a run flows — [project-structure.md](docs/project-structure.md)
- Running locally, commands, environment variables, Node version — [development.md](docs/development.md)
- Committing, version bumps, pull requests, releasing — [git-workflow.md](docs/git-workflow.md)
- Changing the Docker image or run scripts — [docker.md](docs/docker.md)
- User-facing usage and configuration — [README.md](README.md)
