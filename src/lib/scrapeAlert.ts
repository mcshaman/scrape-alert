import type Mail from 'nodemailer/lib/mailer'
import log from './log.ts'
import makeEmail from './makeEmail.ts'
import Results from './results.ts'
import scrape, { type ScrapeOptions, type Screenshot } from './scrape.ts'
import type { Config } from './types.ts'

export interface ScrapeAlertOptions {
	/** Defaults to `./results.json` in the working directory. */
	resultsPath?: string
}

function screenshotAttachment(screenshot: Screenshot): Mail.Attachment {
	return { filename: 'screenshot.png', content: Buffer.from(screenshot) }
}

/** Scrapes every target, emails an alert for each load failure, missing selector or match, and records the results. */
export default async function scrapeAlert(config: Config, options: ScrapeAlertOptions = {}): Promise<void> {
	const { targets, synchronous = false } = config

	const results = new Results(options.resultsPath)

	const email = await makeEmail(config)

	async function record(name: string, save: () => Promise<void>, notify: () => Promise<unknown>) {
		try {
			await save()
		} catch (error) {
			log(`Failed to record result - ${error}`, { prefix: name })
		}

		try {
			await notify()
		} catch (error) {
			log(`email failed to send - ${error}`, { prefix: name })
		}
	}

	const scrapeOptions: ScrapeOptions = {
		async onLoadError({ target }) {
			const { name, url } = target

			await record(
				name,
				() => results.add({ target, error: true }),
				() => {
					log('sending email alerting load failure', { prefix: name })

					return email({
						subject: `🛠 Scrape Alert: Couldn't load url for the '${name}' scraper`,
						text: `The url ${url} failed to load.`,
					})
				},
			)
		},
		async onNoMatch({ target, screenshot }) {
			const { name, selector, url } = target

			await record(
				name,
				() => results.add({ target }),
				() => {
					log('sending email alerting no elements matched', { prefix: name })

					return email({
						subject: `🛠 Scrape Alert: Couldn't find any elements for the '${name}' scraper`,
						text: `No matches for the CSS selector '${selector}' were found at ${url}. This could mean that the structure of the page has changed and the CSS selector may need to be modified.`,
						attachments: [screenshotAttachment(screenshot)],
					})
				},
			)
		},
		async onMatch({ target, screenshot, matchCount }) {
			const { name, url } = target

			await record(
				name,
				() => results.add({ target, matchCount }),
				() => {
					log('sending email alerting elements matched', { prefix: name })

					return email({
						subject: `⚠️ Scrape Alert: '${name}'`,
						text: `${matchCount} matches found at ${url}`,
						attachments: [screenshotAttachment(screenshot)],
					})
				},
			)
		},
	}

	if (synchronous) {
		for (const target of targets) {
			await scrape(target, scrapeOptions)
		}
	} else {
		await Promise.all(targets.map((target) => scrape(target, scrapeOptions)))
	}

	await results.write()
}
