import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, afterEach, before, describe, it, mock } from 'node:test'
import closedPort from './closedPort.ts'
import sendReport, { formatResult } from './sendReport.ts'
import type { Result } from './types.ts'

function makeResult(overrides: Partial<Result> = {}): Result {
	return {
		timestamp: 0,
		matchCount: 0,
		error: false,
		target: { name: 'Foo', url: 'https://example.com/', selector: 'h1', pattern: '/foo/i' },
		...overrides,
	}
}

describe('formatResult', () => {
	it('should report a single match', () => {
		assert.match(formatResult(makeResult({ matchCount: 1 })), /^⚠️ \tFoo \(.+\) – 1 MATCH$/)
	})

	it('should report multiple matches', () => {
		assert.match(formatResult(makeResult({ matchCount: 3 })), /^⚠️ \tFoo \(.+\) – 3 MATCHES$/)
	})

	it('should report no matches', () => {
		assert.match(formatResult(makeResult()), /^💤 \tFoo \(.+\) – 0 MATCHES$/)
	})

	it('should report errors with target details', () => {
		const text = formatResult(makeResult({ error: true }))

		assert.match(text, /^🛠 \tFoo \(.+\) – ERROR/)
		assert.match(text, /url: https:\/\/example\.com\//)
		assert.match(text, /selector: h1/)
		assert.match(text, /pattern: \/foo\/i/)
	})

	it('should date results in the TZ time zone', () => {
		const { TZ } = process.env
		process.env.TZ = 'Australia/Brisbane'

		try {
			// 9am Monday in Brisbane is 11pm Sunday in UTC.
			const text = formatResult(makeResult({ timestamp: Date.parse('2026-12-13T23:00:00Z') }))

			assert.match(text, /Monday/)
			assert.match(text, /14/)
		} finally {
			if (TZ === undefined) {
				delete process.env.TZ
			} else {
				process.env.TZ = TZ
			}
		}
	})
})

describe('sendReport', () => {
	let directory: string
	let resultsPath: string

	before(async () => {
		directory = await mkdtemp(join(tmpdir(), 'scrape-alert-'))
		resultsPath = join(directory, 'results.json')
		mock.method(console, 'log', () => {})
	})

	afterEach(async () => {
		await rm(resultsPath, { force: true })
	})

	after(async () => {
		mock.reset()
		await rm(directory, { recursive: true, force: true })
	})

	it('should reject and keep the results when the email fails', async () => {
		const contents = `${JSON.stringify([makeResult({ matchCount: 2 })], null, 2)}\n`
		await writeFile(resultsPath, contents)

		await assert.rejects(
			sendReport({
				from: 'from@example.com',
				to: 'to@example.com',
				smtpHost: '127.0.0.1',
				smtpPort: await closedPort(),
				smtpUser: 'user',
				smtpPass: 'pass',
				purge: true,
				resultsPath,
			}),
			/report email failed to send, results kept/,
		)

		assert.equal(await readFile(resultsPath, 'utf8'), contents)
	})

	it('should reject when SMTP settings are missing', async () => {
		await assert.rejects(
			sendReport({ from: 'from@example.com', to: 'to@example.com', resultsPath }),
			/Missing SMTP settings/,
		)
	})
})
