import type { ElementHandle } from 'puppeteer'
import serializeRegExp from './serializeRegExp.ts'

/** Tests an element's text content against a pattern, inside the browser. */
export default async function isElementMatch(element: ElementHandle, pattern: RegExp): Promise<boolean> {
	return await element.evaluate((node, serializedRegExp) => {
		const regExp = new RegExp(serializedRegExp.pattern, serializedRegExp.flags)
		return regExp.test(node.textContent ?? '')
	}, serializeRegExp(pattern))
}
