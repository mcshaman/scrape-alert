#!/usr/bin/env node

import { parseArgs } from 'node:util'
import describeError from '../lib/describeError.ts'
import loadConfig from '../lib/loadConfig.ts'
import log from '../lib/log.ts'
import sendReport from '../lib/sendReport.ts'
import smtpOptionsFromEnv, { mergeSmtpOptions, parsePort } from '../lib/smtpOptionsFromEnv.ts'
import type { Config } from '../lib/types.ts'

const HELP = `
	Usage
	  $ send-report [options] [config]

	Arguments
	  config       Optional path to a scrape-alert config module. Its 'from', 'to' and SMTP settings are used
	               for any option not given on the command line; its targets are ignored.

	Options
	  --from       Senders email address. Can be plain 'sender@server.com' or formatted '"Sender Name" <sender@server.com>'.

	  --to         Comma separated list of recipients email addresses.

	  --purge      Purge results database after sending report (defaults to false).

	  --results    Path to the results file (defaults to ./results.json).

	  --smtp-host  SMTP server hostname or IP address.

	  --smtp-pass  SMTP user password.

	  --smtp-port  SMTP server port.

	  --smtp-user  SMTP user name.

	  --test-smtp  Send the report to a throwaway Ethereal test inbox instead of the configured SMTP server.

	  --help       Show this help.

	Environment
	  SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS are used for any SMTP setting that is neither a flag
	  nor in the config. Prefer SMTP_PASS to --smtp-pass: command-line arguments are visible to other users
	  in the process list.
	  TZ sets the time zone of the report's dates and of log time stamps.

	Exits with 1 if the report couldn't be sent (the results are kept) or the results couldn't be purged.
`

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		from: { type: 'string' },
		to: { type: 'string' },
		purge: { type: 'boolean', default: false },
		results: { type: 'string' },
		'smtp-host': { type: 'string' },
		'smtp-port': { type: 'string' },
		'smtp-user': { type: 'string' },
		'smtp-pass': { type: 'string' },
		'test-smtp': { type: 'boolean', default: false },
		help: { type: 'boolean', short: 'h' },
	},
})

if (values.help) {
	console.log(HELP)
	process.exit(0)
}

const [configPath] = positionals

try {
	const config: Partial<Config> = configPath ? await loadConfig(configPath) : {}

	const from = values.from ?? config.from
	const to = values.to ?? config.to

	if (!from || !to) {
		console.log(HELP)
		throw new Error('A sender and recipients are required: pass --from and --to, or a config that sets them.')
	}

	const flags = {
		smtpHost: values['smtp-host'],
		smtpPort: parsePort(values['smtp-port'], '--smtp-port'),
		smtpUser: values['smtp-user'],
		smtpPass: values['smtp-pass'],
	}

	await sendReport({
		from,
		to,
		...mergeSmtpOptions(flags, config, smtpOptionsFromEnv()),
		purge: values.purge,
		resultsPath: values.results,
		testSmtp: values['test-smtp'],
	})
} catch (error) {
	log(`send-report failed: ${describeError(error)}`)
	process.exitCode = 1
}
