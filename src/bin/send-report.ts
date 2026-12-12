#!/usr/bin/env node

import { parseArgs } from 'node:util'
import sendReport from '../lib/sendReport.ts'

const HELP = `
	Usage
	  $ send-report --from <address> --to <addresses> [options]

	Options
	  --from       Senders email address. Can be plain 'sender@server.com' or formatted '"Sender Name" <sender@server.com>'.

	  --to         Comma separated list of recipients email addresses.

	  --purge      Purge results database after sending report (defaults to false).

	  --results    Path to the results file (defaults to ./results.json).

	  --smtp-host  SMTP server hostname or IP address. Defaults to the SMTP_HOST environment variable.

	  --smtp-pass  SMTP user password. Defaults to the SMTP_PASS environment variable.

	  --smtp-port  SMTP server port. Defaults to the SMTP_PORT environment variable.

	  --smtp-user  SMTP user name. Defaults to the SMTP_USER environment variable.

	  --help       Show this help.

	If any of the SMTP settings are missing, a throwaway Ethereal test account is used.
	Prefer SMTP_PASS to --smtp-pass: command-line arguments are visible to other users in the process list.
`

const { values } = parseArgs({
	options: {
		from: { type: 'string' },
		to: { type: 'string' },
		purge: { type: 'boolean', default: false },
		results: { type: 'string' },
		'smtp-host': { type: 'string' },
		'smtp-port': { type: 'string' },
		'smtp-user': { type: 'string' },
		'smtp-pass': { type: 'string' },
		help: { type: 'boolean', short: 'h' },
	},
})

if (values.help) {
	console.log(HELP)
	process.exit(0)
}

const { from, to } = values

if (!from || !to) {
	console.error('Both --from and --to are required.')
	console.log(HELP)
	process.exit(1)
}

const { env } = process
const smtpPortText = values['smtp-port'] ?? env.SMTP_PORT
const smtpPort = smtpPortText === undefined ? undefined : Number(smtpPortText)

if (smtpPort !== undefined && !Number.isInteger(smtpPort)) {
	console.error('--smtp-port (or SMTP_PORT) must be a number.')
	process.exit(1)
}

await sendReport({
	from,
	to,
	purge: values.purge,
	resultsPath: values.results,
	smtpHost: values['smtp-host'] ?? env.SMTP_HOST,
	smtpPort,
	smtpUser: values['smtp-user'] ?? env.SMTP_USER,
	smtpPass: values['smtp-pass'] ?? env.SMTP_PASS,
})
