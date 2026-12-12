FROM node:26-alpine

# Use Alpine's Chromium (Puppeteer's bundled Chrome doesn't run on musl and has no arm64 build).
RUN apk add --no-cache chromium ttf-freefont

ENV NODE_ENV=production \
	PUPPETEER_SKIP_DOWNLOAD=true \
	PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /opt/scrape-alert

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Node won't strip types from files under node_modules, so link the CLIs rather than `npm install --global`.
RUN ln -s /opt/scrape-alert/src/bin/scrape-alert.ts /usr/local/bin/scrape-alert && \
	ln -s /opt/scrape-alert/src/bin/send-report.ts /usr/local/bin/send-report

USER node
WORKDIR /home/node/app

CMD ["scrape-alert", "./config.mjs"]
