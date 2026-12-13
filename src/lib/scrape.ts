import puppeteer, { type ElementHandle, type Page } from 'puppeteer'
import filterAsync from './filterAsync.ts'
import highlightElements from './highlightElements.ts'
import isElementMatch from './isElementMatch.ts'
import log from './log.ts'
import querySelectorAll from './querySelectorAll.ts'
import type { Target } from './types.ts'

const VIEWPORT_WIDTH = 1366
const VIEWPORT_HEIGHT = 768

export type Screenshot = Uint8Array

export interface LoadErrorContext {
	target: Target
}

export interface NoMatchContext {
	target: Target
	screenshot: Screenshot
}

export interface MatchContext {
	target: Target
	screenshot: Screenshot
	matchCount: number
}

export interface ScrapeOptions {
	onLoadError?: (context: LoadErrorContext) => Promise<void>
	onNoMatch?: (context: NoMatchContext) => Promise<void>
	onMatch?: (context: MatchContext) => Promise<void>
}

/** Takes a full-page screenshot with a box drawn around each of `highlighted`. */
async function makeScreenshot(page: Page, highlighted: readonly ElementHandle[] = []): Promise<Screenshot> {
	// Resize viewport to address bug where page doesn't render below fold. See https://github.com/puppeteer/puppeteer/issues/1273.
	const bodyHeight = await page.evaluate(() => document.body.scrollHeight)
	await page.setViewport({ width: VIEWPORT_WIDTH, height: bodyHeight })

	// After the resize, so the boxes are drawn on the final layout.
	await highlightElements(highlighted)

	return await page.screenshot({ fullPage: true })
}

/**
 * Loads a target in a fresh browser and calls the matching hook: `onLoadError`
 * if the page fails to load, `onNoMatch` if a selector function returns no
 * elements, or `onMatch` if any selected element matches the pattern. A string
 * selector that never matches times out and is only logged.
 */
export default async function scrape(target: Target, options: ScrapeOptions = {}): Promise<void> {
	const browser = await puppeteer.launch({
		args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
	})

	try {
		await scrapePage(await browser.newPage(), target, options)
	} finally {
		await browser.close()
	}
}

async function scrapePage(page: Page, target: Target, options: ScrapeOptions): Promise<void> {
	const { name: prefix, url, selector, pattern, javaScriptEnabled = true } = target

	const { onLoadError, onNoMatch, onMatch } = options

	await page.setJavaScriptEnabled(javaScriptEnabled)
	await page.setViewport({ width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT })

	try {
		await page.goto(url)
	} catch {
		log(`failed to load url ${url}`, { prefix })

		await onLoadError?.({ target: target })

		return
	}

	let listingElements: ElementHandle[]
	try {
		listingElements = await querySelectorAll(selector, page)
	} catch (error) {
		log(`selector failed - ${error}`, { prefix })

		return
	}

	if (listingElements.length === 0) {
		log(`no elements match CSS selector at ${url}`, { prefix })

		const screenshot = await makeScreenshot(page)

		await onNoMatch?.({ target: target, screenshot })

		return
	}

	if (pattern) {
		listingElements = await filterAsync(listingElements, (element) => isElementMatch(element, pattern))
	}

	const matchCount = listingElements.length
	if (matchCount) {
		log(`${matchCount} elements matched`, { prefix })

		const screenshot = await makeScreenshot(page, listingElements)

		await onMatch?.({ target: target, screenshot, matchCount })
	} else {
		log('no matches found', { prefix })
	}
}
