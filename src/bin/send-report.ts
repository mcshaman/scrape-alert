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

	  --smtp-host  SMTP server hostname or IP address. If any of the SMTP options are not defined test SMTP credentials will be used.

	  --smtp-pass  SMTP user password. If any of the SMTP options are not defined test SMTP credentials will be used.

	  --smtp-port  SMTP server port. If any of the SMTP options are not defined test SMTP credentials will be used.

	  --smtp-user  SMTP user name. If any of the SMTP options are not defined test SMTP credentials will be used.

	  --help       Show this help.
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

const smtpPort = values['smtp-port'] === undefined ? undefined : Number(values['smtp-port'])

if (smtpPort !== undefined && !Number.isInteger(smtpPort)) {
	console.error('--smtp-port must be a number.')
	process.exit(1)
}

await sendReport({
	from,
	to,
	purge: values.purge,
	resultsPath: values.results,
	smtpHost: values['smtp-host'],
	smtpPort,
	smtpUser: values['smtp-user'],
	smtpPass: values['smtp-pass'],
})
