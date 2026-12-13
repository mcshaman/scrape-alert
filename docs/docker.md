# Docker image

Read this when changing the `Dockerfile`, `scripts/run.sh` or `scripts/demo.sh`, or upgrading Puppeteer or Node.

- Base `node:26-alpine` with Alpine's `chromium` (`PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium`, `PUPPETEER_SKIP_DOWNLOAD=true`). Puppeteer's bundled Chrome doesn't run on musl and has no arm64 build.
- The CLIs are symlinked into `/usr/local/bin` from `/opt/scrape-alert/src/bin`, since Node won't strip types under `node_modules`.
- Runs as the `node` user with working directory `/home/node/app`. Mount the config there; write results to a mounted directory (see `scripts/run.sh`).
- `scripts/run.sh` passes `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `TZ` into the container by name (only when set, and never as values on the command line), and passes its arguments on to `scrape-alert`.
- If Puppeteer and Alpine's Chromium drift too far apart, upgrade both together and run `npm run demo:container`.
- After any change here, run `npm run build` and `npm run demo:container`.
