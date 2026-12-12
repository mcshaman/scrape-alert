import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, describe, it, mock } from 'node:test'
import scrape, { type MatchContext, type ScrapeOptions } from './scrape.ts'
import type { Target } from './types.ts'

const PAGE = '<html><body><h1>Foo</h1><h1>Bar</h1></body></html>'

describe('scrape', () => {
	let server: Server
	let url: string
	let options: ScrapeOptions & {
		onLoadError: ReturnType<typeof mock.fn>
		onNoMatch: ReturnType<typeof mock.fn>
		onMatch: ReturnType<typeof mock.fn>
	}

	function firstMatch(): MatchContext {
		const call = options.onMatch.mock.calls[0]
		assert.ok(call, 'expected onMatch to be called')
		return call.arguments[0] as MatchContext
	}

	function target(overrides: Partial<Target> = {}): Target {
		return { name: 'Test', url, selector: 'h1', ...overrides }
	}

	before(async () => {
		server = createServer((_request, response) => {
			response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE)
		})
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
		url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
	})

	after(() => {
		server.close()
	})

	beforeEach(() => {
		mock.reset()
		mock.method(console, 'log', () => {})

		options = {
			onLoadError: mock.fn(async () => {}),
			onNoMatch: mock.fn(async () => {}),
			onMatch: mock.fn(async () => {}),
		}
	})

	it('should call onMatch with the match count and a screenshot', async () => {
		await scrape(target({ pattern: /foo/i }), options)

		assert.equal(options.onMatch.mock.callCount(), 1)
		const context = firstMatch()
		assert.equal(context.matchCount, 1)
		assert.ok(context.screenshot.length > 0)
	})

	it('should count every selected element when there is no pattern', async () => {
		await scrape(target(), options)

		assert.equal(firstMatch().matchCount, 2)
	})

	it('should call no hook when the pattern matches nothing', async () => {
		await scrape(target({ pattern: /xylophone/ }), options)

		assert.equal(options.onMatch.mock.callCount(), 0)
		assert.equal(options.onNoMatch.mock.callCount(), 0)
		assert.equal(options.onLoadError.mock.callCount(), 0)
	})

	it('should call onNoMatch when a selector function finds nothing', async () => {
		await scrape(target({ selector: (page) => page.$$('h2') }), options)

		assert.equal(options.onNoMatch.mock.callCount(), 1)
		assert.equal(options.onMatch.mock.callCount(), 0)
	})

	it('should call onLoadError when the page fails to load', async () => {
		await scrape(target({ url: 'http://127.0.0.1:1/' }), options)

		assert.equal(options.onLoadError.mock.callCount(), 1)
		assert.equal(options.onMatch.mock.callCount(), 0)
	})
})
