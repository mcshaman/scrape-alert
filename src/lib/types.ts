import type { ElementHandle, Page } from 'puppeteer'

/** Custom element lookup for pages that need interaction before they can be scraped. */
export type SelectorFunction = (page: Page) => Promise<ElementHandle[]>

export interface Target {
	/** Human readable name used in logs and emails. */
	name: string
	/** Page to load. */
	url: string
	/** CSS selector, or a function returning the elements to test. */
	selector: string | SelectorFunction
	/** Only elements whose text content matches are counted. Omit to count every selected element. */
	pattern?: RegExp
	/** Defaults to `true`. */
	javaScriptEnabled?: boolean
}

export interface SmtpOptions {
	smtpHost?: string
	smtpPort?: number
	smtpUser?: string
	smtpPass?: string
}

export interface EmailOptions extends SmtpOptions {
	/** Sender, either `sender@example.com` or `"Sender Name" <sender@example.com>`. */
	from: string
	/** Comma separated list of recipients. */
	to: string
}

/** Shape of the default export of a scrape-alert config file. */
export interface Config extends EmailOptions {
	/** Scrape targets one at a time instead of in parallel. Defaults to `false`. */
	synchronous?: boolean
	targets: Target[]
}

/** JSON-safe snapshot of a target, as stored in the results file. */
export interface StoredTarget {
	name: string
	url: string
	selector?: string
	pattern?: string
}

export interface Result {
	timestamp: number
	matchCount: number
	error: boolean
	target: StoredTarget
}
