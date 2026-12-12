import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import puppeteer, { type Browser, type Page } from 'puppeteer'
import querySelectorAll from './querySelectorAll.ts'

const TWO_HEADINGS = '<div><h1>Foo</h1><h1>Bar</h1></div>'

describe('querySelectorAll', () => {
	let browser: Browser
	let page: Page

	before(async () => {
		browser = await puppeteer.launch({ args: ['--no-sandbox'] })
		page = await browser.newPage()
		page.setDefaultTimeout(500)
	})

	after(async () => {
		await browser.close()
	})

	describe('string selector', () => {
		it('should reject when no elements match', async () => {
			await page.setContent('<h1>Foo</h1>')

			await assert.rejects(querySelectorAll('h2', page))
		})

		it('should match single element', async () => {
			await page.setContent('<h1>Foo</h1>')

			assert.equal((await querySelectorAll('h1', page)).length, 1)
		})

		it('should match multiple elements', async () => {
			await page.setContent(TWO_HEADINGS)

			assert.equal((await querySelectorAll('h1', page)).length, 2)
		})
	})

	describe('selector function', () => {
		it('should match NO elements', async () => {
			await page.setContent('<h1>Foo</h1>')

			assert.equal((await querySelectorAll((currentPage) => currentPage.$$('h2'), page)).length, 0)
		})

		it('should match single element', async () => {
			await page.setContent('<h1>Foo</h1>')

			assert.equal((await querySelectorAll((currentPage) => currentPage.$$('h1'), page)).length, 1)
		})

		it('should match multiple elements', async () => {
			await page.setContent(TWO_HEADINGS)

			assert.equal((await querySelectorAll((currentPage) => currentPage.$$('h1'), page)).length, 2)
		})
	})
})
