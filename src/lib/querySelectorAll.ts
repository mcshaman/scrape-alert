import type { ElementHandle, Page } from 'puppeteer'
import type { SelectorFunction } from './types.ts'

/**
 * Resolves a target's selector to elements. A string selector waits for the
 * first match and rejects if none appears before Puppeteer's timeout.
 */
export default async function querySelectorAll(
	selector: string | SelectorFunction,
	page: Page,
): Promise<ElementHandle[]> {
	if (typeof selector === 'function') {
		return await selector(page)
	}

	await page.waitForSelector(selector)
	return await page.$$(selector)
}
