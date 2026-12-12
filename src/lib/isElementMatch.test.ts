import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import puppeteer, { type Browser, type ElementHandle, type Page } from 'puppeteer'
import isElementMatch from './isElementMatch.ts'

describe('isElementMatch', () => {
	let browser: Browser
	let page: Page
	let element: ElementHandle

	before(async () => {
		browser = await puppeteer.launch({ args: ['--no-sandbox'] })
		page = await browser.newPage()
	})

	after(async () => {
		await browser.close()
	})

	beforeEach(async () => {
		await page.setContent('<h1>Foo</h1>')

		const body = await page.$('body')
		assert.ok(body)
		element = body
	})

	it('should match content', async () => {
		assert.equal(await isElementMatch(element, /Foo/), true)
	})

	it('should NOT match content', async () => {
		assert.equal(await isElementMatch(element, /Bar/), false)
	})

	it('should NOT match case sensitive', async () => {
		assert.equal(await isElementMatch(element, /foo/), false)
	})

	it('should match case insensitive', async () => {
		assert.equal(await isElementMatch(element, /foo/i), true)
	})
})
