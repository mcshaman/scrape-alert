import log from './log.ts'
import makeEmail from './makeEmail.ts'
import Results from './results.ts'
import type { EmailOptions, Result } from './types.ts'

export interface SendReportOptions extends EmailOptions {
	/** Empty the results file after the report is sent. */
	purge?: boolean
	/** Defaults to `./results.json` in the working directory. */
	resultsPath?: string
	/** Send the report to a throwaway Ethereal test inbox instead of the configured SMTP server. */
	testSmtp?: boolean
}

function formatDate(timestamp: number): string {
	return new Date(timestamp).toLocaleDateString(undefined, {
		weekday: 'long',
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	})
}

export function formatResult(result: Result): string {
	const { error, timestamp, matchCount, target } = result
	const { name, url, selector, pattern } = target

	const heading = `${name} (${formatDate(timestamp)})`

	if (error) {
		return [
			`🛠 \t${heading} – ERROR`,
			'',
			'\tThe page failed to load. Check that the url is still valid.',
			'',
			`\turl: ${url}`,
			`\tselector: ${selector ?? ''}`,
			`\tpattern: ${pattern ?? ''}`,
		].join('\n')
	}

	const icon = matchCount ? '⚠️' : '💤'
	const matchesText = matchCount === 1 ? 'MATCH' : 'MATCHES'

	return `${icon} \t${heading} – ${matchCount} ${matchesText}`
}

/**
 * Emails a summary of every recorded result, optionally purging them afterwards.
 *
 * Rejects if the email can't be sent (the results are kept) or the purged results can't be written.
 */
export default async function sendReport(options: SendReportOptions): Promise<void> {
	const { purge = false, resultsPath, testSmtp } = options

	const results = new Results(resultsPath)

	const email = await makeEmail({ ...options, testAccount: testSmtp })

	const resultsData = await results.getData()

	log('sending results email')

	try {
		await email({
			subject: '📊 Scrape Alert: Results',
			text: resultsData.map(formatResult).join('\n\n'),
		})
	} catch (error) {
		throw new Error('report email failed to send, results kept', { cause: error })
	}

	if (purge) {
		log('purging results')

		await results.purge()

		try {
			await results.write()
		} catch (error) {
			throw new Error('report sent, but failed to purge results', { cause: error })
		}
	}
}
