#!/usr/bin/env node

import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import scrapeAlert from '../lib/scrapeAlert.ts'
import type { Config } from '../lib/types.ts'

const HELP = `
	Usage
	  $ scrape-alert <config>

	Arguments
	  config       Path to a config module (.ts, .mjs or .js) whose default export is the config.

	Options
	  --results    Path to the results file (defaults to ./results.json).
	  --help       Show this help.
`

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		results: { type: 'string' },
		help: { type: 'boolean', short: 'h' },
	},
})

const [configPath] = positionals

if (values.help || !configPath) {
	console.log(HELP)
	process.exit(values.help ? 0 : 1)
}

const configModule = (await import(pathToFileURL(resolve(configPath)).href)) as { default?: Config }
const config = configModule.default

if (!config || !Array.isArray(config.targets) || !config.from || !config.to) {
	console.error(`${configPath} must default export a config with 'from', 'to' and 'targets'.`)
	process.exit(1)
}

await scrapeAlert(config, { resultsPath: values.results })
