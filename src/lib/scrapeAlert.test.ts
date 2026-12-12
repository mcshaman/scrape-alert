import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it, mock } from 'node:test'
import closedPort from './closedPort.ts'
import scrapeAlert from './scrapeAlert.ts'
import type { Config, Result } from './types.ts'

const URL = `data:text/html,${encodeURIComponent('<h1>Foo</h1>')}`

describe('scrapeAlert', () => {
	let directory: string

	before(async () => {
		directory = await mkdtemp(join(tmpdir(), 'scrape-alert-'))
		mock.method(console, 'log', () => {})
	})

	after(async () => {
		mock.reset()
		await rm(directory, { recursive: true, force: true })
	})

	async function makeConfig(targets: Config['targets']): Promise<Config> {
		return {
			from: 'from@example.com',
			to: 'to@example.com',
			smtpHost: '127.0.0.1',
			smtpPort: await closedPort(),
			smtpUser: 'user',
			smtpPass: 'pass',
			targets,
		}
	}

	it('should record every result, then reject if an alert email failed', async () => {
		const resultsPath = join(directory, 'failed-email.json')
		const config = await makeConfig([
			{ name: 'Match', url: URL, selector: 'h1', pattern: /foo/i },
			{ name: 'Load error', url: `http://127.0.0.1:${await closedPort()}/`, selector: 'h1' },
		])

		const rejection = await scrapeAlert(config, { resultsPath }).then(
			() => assert.fail('expected scrapeAlert to reject'),
			(error: unknown) => error,
		)

		assert.ok(rejection instanceof AggregateError)
		assert.deepEqual(rejection.errors.map(String).sort(), [
			'Error: Load error: email failed to send',
			'Error: Match: email failed to send',
		])

		const results = JSON.parse(await readFile(resultsPath, 'utf8')) as Result[]
		assert.deepEqual(results.map(({ target, matchCount, error }) => [target.name, matchCount, error]).sort(), [
			['Load error', 0, true],
			['Match', 1, false],
		])
	})

	it('should reject if the results cannot be written', async () => {
		const resultsPath = join(directory, 'missing-directory', 'results.json')

		await assert.rejects(scrapeAlert(await makeConfig([]), { resultsPath }), (error: unknown) => {
			assert.ok(error instanceof AggregateError)
			assert.match(String(error.errors[0]), /failed to write results/)
			return true
		})
	})

	it('should reject before scraping when SMTP settings are missing', async () => {
		const config: Config = { from: 'from@example.com', to: 'to@example.com', targets: [] }

		await assert.rejects(scrapeAlert(config, { resultsPath: join(directory, 'unused.json') }), /Missing SMTP settings/)
	})
})
