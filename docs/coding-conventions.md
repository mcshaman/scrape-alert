# Coding conventions

Read this when writing or changing code in `src/` or `config-demo.ts`.

## TypeScript without a build step

- Node runs the `.ts` sources directly through [type stripping](https://nodejs.org/api/typescript.html). There is **no build step** and no `dist/`. `tsc` is used **only for type checking** (`noEmit`).
- Only *erasable* syntax is allowed (`erasableSyntaxOnly` enforces this):
  - no `enum`, `namespace`, parameter properties or `import x = require()`; use union types, objects and plain fields;
  - relative imports **must** include the `.ts` extension (`import log from './log.ts'`);
  - type-only imports **must** use `import type` / `type` modifiers (`verbatimModuleSyntax`).
- Node will not strip types from files inside `node_modules`, so the package cannot be installed globally from npm. The Docker image symlinks the CLIs instead.
- **Types:** strict mode with `noUncheckedIndexedAccess`. Prefer `interface` for object shapes, put shared/public types in `src/lib/types.ts`, and avoid `any`.

## Style

- **Formatting/linting:** [Biome](https://biomejs.dev) (`biome.json`): tabs, single quotes, no semicolons, 120 columns, sorted imports. Don't hand-format; run `npm run lint:fix`. Markdown and YAML are not checked by Biome.
- **Promises:** every promise must be awaited or returned (`noFloatingPromises` is an error). Puppeteer calls like `page.setViewport()` are async.
- **Naming:** JavaScript and TypeScript files are camelCase and named after their default export (`scrapeAlert.ts`). Shell scripts and their functions are snake_case (`check_version.sh`, `version_at`). Use plain descriptive names; no Hungarian-style prefixes (parameters are `target`, `options`, not `pTarget`). Avoid shadowing an outer variable with a parameter of the same name.
- **Modules:** one main function per file as the default export; export supporting types and small helpers by name.

## Dependencies

Prefer Node built-ins (`node:test`, `node:util` `parseArgs`, `node:fs/promises`) over new packages. Runtime dependencies are deliberately just `puppeteer` and `nodemailer`.

## Errors

- A failure for one target must not stop the others. Log with `log(message, { prefix: target.name })` and carry on.
- But never swallow a failure that nothing else reports: an email or results write that fails must still make the command exit 1. `scrapeAlert` throws an `AggregateError` once every target is done; `sendReport` throws. The CLIs catch, log with `describeError` and set `process.exitCode = 1`.
- Load errors and selector functions that find nothing are emailed, so they don't change the exit status.

## SMTP settings

Precedence is flag (`send-report` only), then config, then `SMTP_*` environment variable (`mergeSmtpOptions` in `src/lib/smtpOptionsFromEnv.ts`). A missing setting is an error; the Ethereal test account is only used with `--test-smtp`.

## Config compatibility

`Config`/`Target` in `src/lib/types.ts`, the CLI options and the exit statuses are the user-facing contract. Changing them is a breaking change: update `config-demo.ts`, the README and bump the major version.
