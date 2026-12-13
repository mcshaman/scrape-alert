#!/usr/bin/env node

import { parseArgs } from 'node:util'
import describeError from '../lib/describeError.ts'
import loadConfig from '../lib/loadConfig.ts'
import log from '../lib/log.ts'
import scrapeAlert from '../lib/scrapeAlert.ts'
import smtpOptionsFromEnv, { mergeSmtpOptions } from '../lib/smtpOptionsFromEnv.ts'
import type { Config } from '../lib/types.ts'

const HELP = `
	Usage
	  $ scrape-alert [options] <config>

	Arguments
	  config       Path to a config module (.ts, .mjs or .js) whose default export is the config.

	Options
	  --results    Path to the results file (defaults to ./results.json).
	  --test-smtp  Send alerts to a throwaway Ethereal test inbox instead of the configured SMTP server.
	  --help       Show this help.

	Environment
	  SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS are used for any SMTP setting the config leaves out.
	  TZ sets the time zone of log time stamps.

	Exits with 1 if any alert email couldn't be sent or the results couldn't be written.
`

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		results: { type: 'string' },
		'test-smtp': { type: 'boolean', default: false },
		help: { type: 'boolean', short: 'h' },
	},
})

const [configPath] = positionals

if (values.help || !configPath) {
	console.log(HELP)
	process.exit(values.help ? 0 : 1)
}

try {
	const config = await loadConfig(configPath)
	const { from, to, targets } = config

	if (!from || !to || !Array.isArray(targets)) {
		throw new Error(`${configPath} must default export a config with 'from', 'to' and 'targets'.`)
	}

	const fullConfig: Config = { ...config, from, to, targets, ...mergeSmtpOptions(config, smtpOptionsFromEnv()) }

	await scrapeAlert(fullConfig, { resultsPath: values.results, testSmtp: values['test-smtp'] })
} catch (error) {
	log(`scrape-alert failed: ${describeError(error)}`)
	process.exitCode = 1
}
