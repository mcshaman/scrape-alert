# AGENTS.md

Guidance for AI coding agents (and humans) working on this repository.

## What this project is

Scrape Alert watches web pages and emails when something appears. For each **target** in a config file it:

1. opens the page in headless Chromium (Puppeteer),
2. selects elements with a CSS selector or a custom selector function,
3. optionally filters them by a RegExp tested against each element's text,
4. emails an alert with a full-page screenshot when anything matches (or when the page fails to load, or a selector function finds nothing),
5. appends a result to `results.json`.

A separate `send-report` command emails a digest of `results.json` and can purge it. Both are typically run on a schedule (cron) via the Docker image.

## Layout

```
src/bin/scrape-alert.ts   CLI: scrape-alert <config> [--results path]
src/bin/send-report.ts    CLI: send-report --from --to [--purge] [--smtp-*] [--results path]
src/lib/types.ts          Public types: Config, Target, Result, ...
src/lib/scrapeAlert.ts    Orchestrates scraping all targets, emails and result recording
src/lib/scrape.ts         Scrapes one target; calls onLoadError / onNoMatch / onMatch hooks
src/lib/sendReport.ts     Builds and sends the digest email
src/lib/results.ts        JSON-file results store (atomic writes)
src/lib/makeEmail.ts      nodemailer wrapper; falls back to an Ethereal test account
src/lib/*.test.ts         Tests, next to the code they cover
config-demo.ts            Demo config (self-contained data: URL pages)
scripts/run.sh            Runs the Docker image against a host config file
.github/workflows/ci.yml  Lint, type check, test, build; push to Docker Hub on version tags
```

`config.mjs`/`config.ts` and `results.json` are user data and are git-ignored. Never commit them: config files contain SMTP credentials.

## Runtime and TypeScript

- **Node.js 26+**. CI uses the version in `devEngines.runtime` in `package.json` (currently `^26`), and `engines.node` is the minimum users need. Bump both together, along with the `FROM` line in the `Dockerfile`. Node runs the `.ts` sources directly through [type stripping](https://nodejs.org/api/typescript.html). There is **no build step** and no `dist/`.
- TypeScript (`tsc`) is used **only for type checking** (`noEmit`).
- Because Node strips types rather than compiling them, only *erasable* syntax is allowed (`erasableSyntaxOnly` enforces this):
  - no `enum`, `namespace`, parameter properties or `import x = require()`; use union types, objects and plain fields;
  - relative imports **must** include the `.ts` extension (`import log from './log.ts'`);
  - type-only imports **must** use `import type` / `type` modifiers (`verbatimModuleSyntax`).
- Node will not strip types from files inside `node_modules`, so the package cannot be installed globally from npm. The Docker image symlinks the CLIs instead.

## Commands

```sh
npm ci                 # install
npm run check          # lint + type check + tests: run before every commit
npm run lint           # Biome lint + format check
npm run lint:fix       # apply Biome fixes and formatting
npm run typecheck      # tsc
npm test               # node:test (launches headless Chrome)
npm run demo           # run the demo config locally (emails go to an Ethereal test inbox)
npm run build          # build the Docker image scrape-alert:latest
npm run demo:container # run the demo in Docker
```

## Code standards

- **Formatting/linting:** [Biome](https://biomejs.dev) (`biome.json`): tabs, single quotes, no semicolons, 120 columns, sorted imports. Don't hand-format; run `npm run lint:fix`.
- **Promises:** every promise must be awaited or returned (`noFloatingPromises` is an error). Puppeteer calls like `page.setViewport()` are async.
- **Naming:** files are camelCase and named after their default export (`scrapeAlert.ts`). Use plain descriptive names; no Hungarian-style prefixes (parameters are `target`, `options`, not `pTarget`). Avoid shadowing an outer variable with a parameter of the same name.
- **Modules:** one main function per file as the default export; export supporting types and small helpers by name.
- **Types:** strict mode with `noUncheckedIndexedAccess`. Prefer `interface` for object shapes, put shared/public types in `src/lib/types.ts`, and avoid `any`.
- **Dependencies:** prefer Node built-ins (`node:test`, `node:util` `parseArgs`, `node:fs/promises`) over new packages. Runtime dependencies are deliberately just `puppeteer` and `nodemailer`.
- **Errors:** a failure for one target must not stop the others. Log with `log(message, { prefix: target.name })` and carry on.
- **Config compatibility:** `Config`/`Target` are the user-facing contract. Changing them is a breaking change; update `config-demo.ts`, the README and the major version.

## Testing

- Use the built-in [`node:test`](https://nodejs.org/api/test.html) runner and `node:assert/strict`. Use `mock` from `node:test` for spies, stubs and fake timers. Don't add Mocha, Jest, Vitest or Sinon.
- Name test files `*.test.ts`, next to the module they test.
- Browser tests launch Puppeteer with `--no-sandbox` and use `page.setContent()` or a local `node:http` server. Never depend on external websites.
- Tests must not send real email or touch `./results.json`: use a temporary directory for results files.
- `await` every `assert.rejects`.

## CI/CD and releases

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`: lint, type check, test, then a test build of the Docker image.

To release:

1. bump `version` in `package.json` (semver; breaking config/CLI changes are major),
2. commit, then tag `vX.Y.Z` matching that version and push the tag.

The tag build pushes `linux/amd64` and `linux/arm64` images to Docker Hub as `<user>/scrape-alert:X.Y.Z`, `X.Y`, `X`, `latest` and `sha-…`. It needs the repository variable `DOCKERHUB_USERNAME` and the secret `DOCKERHUB_TOKEN`.

## Docker image

- Base `node:26-alpine` with Alpine's `chromium` (`PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium`, `PUPPETEER_SKIP_DOWNLOAD=true`). Puppeteer's bundled Chrome doesn't run on musl and has no arm64 build.
- Runs as the `node` user with working directory `/home/node/app`. Mount the config there; write results to a mounted directory (see `scripts/run.sh`).
- If Puppeteer and Alpine's Chromium drift too far apart, upgrade both together and run `npm run demo:container`.
