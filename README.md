# Scrape Alert

[![CI](https://github.com/mcshaman/scrape-alert/actions/workflows/ci.yml/badge.svg)](https://github.com/mcshaman/scrape-alert/actions/workflows/ci.yml)

Watch web pages and get an email when something you care about appears.

Scrape Alert loads each page in headless Chromium, selects elements with a CSS selector (or your own Puppeteer function), and checks their text against a regular expression. When anything matches you get an email with a full-page screenshot. Every run is recorded, and `send-report` emails you a digest of the results.

## Requirements

- [Node.js](https://nodejs.org) 26 or later (runs the TypeScript sources directly; no build step), **or**
- [Docker](https://www.docker.com)

## Quick start

```sh
npm ci
npm run demo
```

The demo uses `config-demo.ts`. With no SMTP settings, emails go to a throwaway [Ethereal](https://ethereal.email) inbox, and a preview link for each one is logged.

## Configuration

Create a config module (`config.mjs`, or `config.ts` for type checking) whose default export describes the email settings and the targets to watch:

```ts
import type { Config } from './src/lib/types.ts'

export default {
	from: '"Scrape Alert" <no-reply@example.com>',
	to: 'me@example.com',

	// Optional: without all four SMTP settings an Ethereal test account is used.
	smtpHost: 'smtp.example.com',
	smtpPort: 587,
	smtpUser: 'user',
	smtpPass: 'password',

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

**Keep your config out of git.** It contains SMTP credentials. `config.mjs` and `config.ts` are git-ignored.

## Usage

### Run a scrape

```sh
node src/bin/scrape-alert.ts ./config.mjs          # or: npm start
node src/bin/scrape-alert.ts ./config.mjs --results ./data/results.json
```

Results are appended to `./results.json`, or to the path given with `--results`.

### Send the results report

```sh
SMTP_PASS=password node src/bin/send-report.ts --from no-reply@example.com --to me@example.com \
	--smtp-host smtp.example.com --smtp-port 587 --smtp-user user \
	--purge
```

Run `send-report --help` for all options. `--purge` empties the results file once the report has been sent.

Each `--smtp-*` option falls back to an environment variable: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`. A flag wins over its variable. Pass the password as `SMTP_PASS` rather than `--smtp-pass`, which other users can see in the process list. With Docker, use `docker run -e SMTP_PASS` or `--env-file`.

## Docker

Images for `linux/amd64` and `linux/arm64` are published to Docker Hub on every release.

```sh
npm run build              # build scrape-alert:latest locally
npm run start:container    # run it against ./config.mjs, results in ./data
npm run demo:container     # run the demo config
```

`scripts/run.sh` takes `CONFIG_PATH`, `DATA_DIR` and `IMAGE` environment variables. For example, to use the published image:

```sh
IMAGE=<dockerhub-user>/scrape-alert:latest CONFIG_PATH=/etc/scrape-alert/config.mjs DATA_DIR=/var/lib/scrape-alert ./scripts/run.sh
```

Or call `docker run` directly. The image's working directory is `/home/node/app`:

```sh
docker run --rm --init \
	-v "$PWD/config.mjs:/home/node/app/config.mjs:ro" \
	-v "$PWD/data:/home/node/app/data" \
	<dockerhub-user>/scrape-alert \
	scrape-alert ./config.mjs --results ./data/results.json
```

### Scheduling

Example crontab: scrape hourly, send a report every morning.

```cron
0 * * * *  cd /opt/scrape-alert && ./scripts/run.sh
0 8 * * *  docker run --rm -v /opt/scrape-alert/data:/home/node/app/data <dockerhub-user>/scrape-alert send-report --results ./data/results.json --from ... --to ... --purge
```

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

1. On your pull request branch, bump the version with `npm run bump:patch`, `bump:minor` or `bump:major`. This sets `package.json` and `package-lock.json` to the next version after the last commit's, without committing, so the bump goes in with your change. Every commit needs a new version: a pre-commit hook, enabled by `npm install`, rejects commits that don't raise it (skip it with `git commit --no-verify`), and CI fails a pull request whose version isn't greater than the base branch's.
2. After merging, tag the merge commit on `main` and push the tag:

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
