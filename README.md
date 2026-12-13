# Scrape Alert

[![CI](https://github.com/mcshaman/scrape-alert/actions/workflows/ci.yml/badge.svg)](https://github.com/mcshaman/scrape-alert/actions/workflows/ci.yml)

Watch web pages and get an email when something you care about appears.

Scrape Alert loads each page in headless Chromium, selects elements with a CSS selector (or your own Puppeteer function), and checks their text against a regular expression. When anything matches you get an email with a full-page screenshot, with a box drawn around each matching element. Every run is recorded, and `send-report` emails you a digest of the results.

## Requirements

- [Node.js](https://nodejs.org) 26 or later (runs the TypeScript sources directly; no build step), **or**
- [Docker](https://www.docker.com)

## Quick start

```sh
npm ci
npm run demo
```

The demo uses `config-demo.ts` with `--test-smtp`, so emails go to a throwaway [Ethereal](https://ethereal.email) inbox, and a preview link for each one is logged.

## Configuration

Create a config module (`config.mjs`, or `config.ts` for type checking) whose default export describes the email settings and the targets to watch:

```ts
import type { Config } from './src/lib/types.ts'

export default {
	from: '"Scrape Alert" <no-reply@example.com>',
	to: 'me@example.com',

	// SMTP settings: any left out are read from SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.
	// Keep the password out of the file by setting SMTP_PASS instead.
	smtpHost: 'smtp.example.com',
	smtpPort: 587,
	smtpUser: 'user',

	// Optional: scrape targets one at a time instead of in parallel.
	synchronous: false,

	targets: [
		{
			name: 'New widgets',
			url: 'https://example.com/widgets',
			selector: '.product-title',
			pattern: /widget pro/i,
		},
		{
			// A selector function can interact with the page first.
			name: 'Full listing',
			url: 'https://example.com/listing',
			selector: async (page) => {
				await page.click('#show-all')
				return await page.$$('.row')
			},
			pattern: /smith/i,
		},
	],
} satisfies Config
```

### Target options

| Option              | Type                                              | Description                                                                  |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| `name`              | `string`                                          | Name used in logs and emails.                                                |
| `url`               | `string`                                          | Page to load.                                                                |
| `selector`          | `string \| (page) => Promise<ElementHandle[]>`    | CSS selector, or a Puppeteer function returning the elements to test.        |
| `pattern`           | `RegExp` (optional)                               | Only elements whose text matches are counted. Omit to count every element.   |
| `javaScriptEnabled` | `boolean` (optional, default `true`)              | Disable JavaScript on the page.                                              |

### When are emails sent?

| Situation                                          | Email                    |
| -------------------------------------------------- | ------------------------ |
| One or more elements match                         | ⚠️ alert with screenshot |
| The page fails to load                             | 🛠 load failure          |
| A selector function returns no elements            | 🛠 no elements, with screenshot |
| A CSS selector never appears (30s timeout)         | none, logged only        |
| Elements are found but none match the pattern      | none                     |

### SMTP settings

Both commands need all four SMTP settings: host, port, user and password. Each is taken from the first place that sets it:

1. a command-line flag (`send-report` only: `--smtp-host`, `--smtp-port`, `--smtp-user`, `--smtp-pass`),
2. the config file (`smtpHost`, `smtpPort`, `smtpUser`, `smtpPass`),
3. an environment variable (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).

If any setting is still missing, the command fails with an error naming it. Pass `--test-smtp` to send to a throwaway Ethereal inbox instead, for trying things out.

Keep the password in `SMTP_PASS` rather than in the config or on the command line, where other users can see it in the process list. With Docker, pass it by name: `docker run --env SMTP_PASS ...`.

**Keep your config out of git** if it holds credentials. `config.mjs` and `config.ts` are git-ignored.

### Time zone

Report dates and log time stamps use the local time zone. Containers default to UTC, so set `TZ` (for example `TZ=Australia/Brisbane`) or a result from early morning can be reported under the previous day.

### Exit status

Load failures and selector functions that find nothing are emailed, so they don't change the exit status. A command exits with 1 when something would otherwise go unreported:

- `scrape-alert`: an alert email couldn't be sent, or the results couldn't be written. Every target is still scraped first.
- `send-report`: the report couldn't be sent (the results are kept, even with `--purge`), or the results couldn't be purged.
- Either command: the config or SMTP settings are missing or invalid.

## Usage

### Run a scrape

```sh
node src/bin/scrape-alert.ts ./config.mjs          # or: npm start
node src/bin/scrape-alert.ts ./config.mjs --results ./data/results.json
```

Results are appended to `./results.json`, or to the path given with `--results`.

### Send the results report

Give `send-report` the same config as `scrape-alert`. It uses the config's `from`, `to` and SMTP settings and ignores its targets:

```sh
SMTP_PASS=password node src/bin/send-report.ts --purge ./config.mjs
```

Or pass everything as options, without a config:

```sh
SMTP_PASS=password node src/bin/send-report.ts --from no-reply@example.com --to me@example.com \
	--smtp-host smtp.example.com --smtp-port 587 --smtp-user user \
	--purge
```

Options override the config. Run `send-report --help` for all options. `--purge` empties the results file once the report has been sent.

## Docker

Images for `linux/amd64` and `linux/arm64` are published to Docker Hub on every release.

```sh
npm run build              # build scrape-alert:latest locally
npm run start:container    # run it against ./config.mjs, results in ./data
npm run demo:container     # run the demo config
```

`scripts/run.sh` takes `CONFIG_PATH`, `DATA_DIR` and `IMAGE` environment variables, passes `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `TZ` into the container when they are set, and passes any arguments on to `scrape-alert`. For example, to use the published image:

```sh
IMAGE=<dockerhub-user>/scrape-alert:latest CONFIG_PATH=/etc/scrape-alert/config.mjs DATA_DIR=/var/lib/scrape-alert ./scripts/run.sh
```

Or call `docker run` directly. The image's working directory is `/home/node/app`:

```sh
docker run --rm --init \
	--env SMTP_PASS --env TZ=Australia/Brisbane \
	-v "$PWD/config.mjs:/home/node/app/config.mjs:ro" \
	-v "$PWD/data:/home/node/app/data" \
	<dockerhub-user>/scrape-alert \
	scrape-alert ./config.mjs --results ./data/results.json
```

### Scheduling

Example crontab: scrape hourly, send a report every morning.

```cron
0 * * * *  cd /opt/scrape-alert && ./scripts/run.sh
0 8 * * *  docker run --rm --env SMTP_PASS --env TZ -v /opt/scrape-alert/config.mjs:/home/node/app/config.mjs:ro -v /opt/scrape-alert/data:/home/node/app/data <dockerhub-user>/scrape-alert send-report --purge --results ./data/results.json ./config.mjs
```

Set `SMTP_PASS` and `TZ` in the crontab or the environment cron runs in. Both commands exit with 1 when an email fails to send, so a job monitor can alert you about the one failure that can't email you about itself.

## Development

```sh
npm run check      # lint, type check and test: run before committing
npm run lint:fix   # auto-format and fix lint issues
npm test           # tests only
```

- **Language:** TypeScript, run natively by Node through type stripping. `tsc` only type checks.
- **Tests:** built-in `node:test`; browser tests use Puppeteer's bundled Chrome.
- **Lint/format:** [Biome](https://biomejs.dev).

See [AGENTS.md](AGENTS.md) for project conventions.

## Releasing

1. On your pull request branch, bump the version with `npm run bump:patch`, `bump:minor` or `bump:major`. It prints the tag command to run after merging. It sets `package.json` and `package-lock.json` to the next version after the last commit's, without committing, so the bump goes in with your change. Every commit needs a new version: a pre-commit hook, enabled by `npm install`, rejects commits that don't raise it (skip it with `git commit --no-verify`), and CI fails a pull request whose version isn't greater than the base branch's.
2. After merging, tag the merge commit on `main` and push the tag. Tags are bare versions with no `v` prefix:

   ```sh
   git checkout main && git pull
   git tag -a X.Y.Z -m X.Y.Z
   git push origin X.Y.Z
   ```

CI checks the tag matches `package.json`, runs the checks, then pushes the image to Docker Hub. The repository needs:

- variable `DOCKERHUB_USERNAME`: the Docker Hub account or organisation,
- secret `DOCKERHUB_TOKEN`: a Docker Hub access token with read/write scope.

## License

ISC
