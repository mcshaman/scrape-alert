import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import puppeteer, { type Browser, type Page } from 'puppeteer'
import highlightElements, { HIGHLIGHT_ATTRIBUTE } from './highlightElements.ts'

interface Rect {
	top: number
	left: number
	right: number
	bottom: number
}

describe('highlightElements', () => {
	let browser: Browser
	let page: Page

	before(async () => {
		browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] })
		page = await browser.newPage()
	})

	after(async () => {
		await browser.close()
	})

	function boxRects(): Promise<Rect[]> {
		return page.$$eval(`[${HIGHLIGHT_ATTRIBUTE}]`, (boxes) =>
			boxes.map((box) => {
				const { top, left, right, bottom } = box.getBoundingClientRect()
				return { top, left, right, bottom }
			}),
		)
	}

	function assertSurrounds(box: Rect | undefined, element: Rect | undefined): void {
		assert.ok(box && element)
		assert.ok(box.top < element.top && box.left < element.left, 'box starts before the element')
		assert.ok(box.bottom > element.bottom && box.right > element.right, 'box ends after the element')
	}

	it('should draw a box around each element', async () => {
		await page.setContent(`
			<body style="margin: 0">
				<p id="a" style="margin: 40px; width: 100px">Foo</p>
				<p id="b" style="margin: 40px; width: 100px">Bar</p>
			</body>`)
		const elements = await page.$$('p')

		await highlightElements(elements)

		const boxes = await boxRects()
		const targets = await page.$$eval('p', (nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
		assert.equal(boxes.length, 2)
		assertSurrounds(boxes[0], targets[0])
		assertSurrounds(boxes[1], targets[1])
	})

	it('should place boxes correctly inside a positioned, offset body', async () => {
		await page.setContent(`
			<body style="position: relative; margin: 0; top: 50px; left: 30px">
				<div style="height: 2000px"></div>
				<p style="width: 100px">Foo</p>
			</body>`)
		await page.evaluate(() => window.scrollTo(0, 500))

		await highlightElements(await page.$$('p'))

		const [box] = await boxRects()
		const target = await page.$eval('p', (node) => node.getBoundingClientRect().toJSON())
		assertSurrounds(box, target)
		assert.ok(box && box.top > target.top - 10, 'box hugs the element')
	})

	it('should skip elements with no size', async () => {
		await page.setContent('<body><p style="display: none">Hidden</p></body>')

		await highlightElements(await page.$$('p'))

		assert.equal((await boxRects()).length, 0)
	})
})
