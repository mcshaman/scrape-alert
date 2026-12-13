# Project structure

Read this when adding, moving or looking for files, or when you need to know how a scrape run flows.

## Data flow

For each **target** in the config, `scrape-alert`:

1. opens the page in headless Chromium (Puppeteer),
2. selects elements with a CSS selector or a custom selector function,
3. optionally filters them by a RegExp tested against each element's text,
4. emails an alert with a full-page screenshot, matching elements boxed, when anything matches (or when the page fails to load, or a selector function finds nothing),
5. appends a result to `results.json`.

`send-report` emails a digest of `results.json` and can purge it. It can take the same config file, using only its `from`, `to` and SMTP settings. Both are typically run on a schedule (cron) via the Docker image.

## Files

```
src/bin/scrape-alert.ts   CLI: scrape-alert [--results path] [--test-smtp] <config>
src/bin/send-report.ts    CLI: send-report [--from] [--to] [--purge] [--smtp-*] [--test-smtp] [--results path] [config]
src/lib/types.ts          Public types: Config, Target, Result, ...
src/lib/scrapeAlert.ts    Orchestrates scraping all targets, emails and result recording
src/lib/scrape.ts         Scrapes one target; calls onLoadError / onNoMatch / onMatch hooks
src/lib/sendReport.ts     Builds and sends the digest email
src/lib/results.ts        JSON-file results store (atomic writes)
src/lib/smtpOptionsFromEnv.ts  SMTP_* environment variables, and merging SMTP settings by precedence
src/lib/loadConfig.ts     Imports a config module (shared by both CLIs)
src/lib/makeEmail.ts      nodemailer wrapper; fails on missing SMTP settings unless an Ethereal test account is asked for
src/lib/log.ts            Logging with local-time (TZ) time stamps and an optional target prefix
src/lib/closedPort.ts     Test helper: a local port with nothing listening
src/lib/*.test.ts         Tests, next to the code they cover
config-demo.ts            Demo config (self-contained data: URL pages)
scripts/run.sh            Runs the Docker image against a host config file
scripts/demo.sh           Runs the demo config in Docker with --test-smtp
scripts/bump.sh           Sets the next major/minor/patch version (npm run bump:*), without committing
scripts/check_version.sh  Fails unless the version is greater than a base commit's; used by the hook and CI
scripts/update_deps.sh    Updates dependencies to their latest versions and bumps the patch version (npm run update:deps)
.githooks/pre-commit      Rejects commits that don't bump the version (enabled by npm install)
.github/workflows/ci.yml  Lint, type check, test, build; push to Docker Hub on version tags
.github/workflows/update-dependencies.yml  Monthly: runs update_deps.sh and opens a pull request
docs/                     Agent and contributor guidance, linked from AGENTS.md
```

`config.mjs`/`config.ts` and `results.json` are user data and are git-ignored (see the non-negotiables in [AGENTS.md](../AGENTS.md)).
