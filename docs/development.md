# Development

Read this when setting up, running the app locally, or looking for a command or environment variable.

## Runtime

**Node.js 26+**. CI uses the version in `devEngines.runtime` in `package.json` (currently `^26`), and `engines.node` is the minimum users need. Bump both together, along with the `FROM` line in the `Dockerfile`.

## Commands

```sh
npm ci                 # install (also enables the pre-commit hook)
npm run check          # lint + type check + tests: run before every commit
npm run lint           # Biome lint + format check
npm run lint:fix       # apply Biome fixes and formatting
npm run typecheck      # tsc
npm test               # node:test (launches headless Chrome)
npm run demo           # run the demo config locally with --test-smtp (emails go to an Ethereal test inbox)
npm run build          # build the Docker image scrape-alert:latest
npm run demo:container # run the demo in Docker
npm run bump:patch     # or bump:minor / bump:major; see git-workflow.md
npm run update:deps    # update dependencies to their latest versions; see git-workflow.md
```

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | both CLIs | SMTP settings not given as a flag or in the config |
| `TZ` | both CLIs | Time zone of log time stamps and report dates (containers default to UTC) |
| `CONFIG_PATH`, `DATA_DIR`, `IMAGE` | `scripts/run.sh` | Config file, results directory and image to run |
| `PUPPETEER_EXECUTABLE_PATH`, `PUPPETEER_SKIP_DOWNLOAD` | Docker image | Use Alpine's Chromium (see [docker.md](docker.md)) |

## Local data

Put your own config in `config.mjs` or `config.ts` (git-ignored). Without SMTP settings, run with `--test-smtp` to see emails in an Ethereal inbox: a preview link is logged for each one.
