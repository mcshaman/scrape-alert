# Testing

Read this when writing or changing tests, or when a test fails.

## Runner and tools

- Use the built-in [`node:test`](https://nodejs.org/api/test.html) runner and `node:assert/strict`. Use `mock` from `node:test` for spies, stubs and fake timers. Don't add Mocha, Jest, Vitest or Sinon.
- Name test files `*.test.ts`, next to the module they test. `npm test` runs `src/**/*.test.ts`; run one file with `node --test src/lib/<name>.test.ts`.
- `await` every `assert.rejects`.

## Browsers, network and email

- Browser tests launch Puppeteer with `--no-sandbox` and use `page.setContent()`, a `data:` URL or a local `node:http` server. Never depend on external websites.
- Tests must not send real email or touch `./results.json`: use a temporary directory (`mkdtemp`) for results files.
- To make sending fail, point SMTP at `127.0.0.1` and `closedPort()` (`src/lib/closedPort.ts`). Don't use `--test-smtp`/Ethereal in tests: it needs the network.

## Time and time zones

- Fake the clock with `mock.timers.enable({ apis: ['Date'], now: ... })`.
- Log time stamps and report dates follow `TZ`. Set `process.env.TZ` in the test and restore the original value afterwards (see `src/lib/log.test.ts`).

## What each change needs

- New behaviour or a fixed bug: a test in the matching `*.test.ts` that fails without the change.
- Changes to the Docker image or `scripts/run.sh`: also run `npm run build` and `npm run demo:container` (see [docker.md](docker.md)).
