import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import Results from './results.ts'
import type { Target } from './types.ts'

const target: Target = {
	name: 'Foo',
	url: 'https://example.com/',
	selector: 'h1',
	pattern: /foo/i,
}

describe('Results', () => {
	let directory: string
	let filePath: string

	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), 'scrape-alert-'))
		filePath = join(directory, 'results.json')
	})

	afterEach(async () => {
		await rm(directory, { recursive: true, force: true })
	})

	it('should start empty when the file does not exist', async () => {
		assert.deepEqual(await new Results(filePath).getData(), [])
	})

	it('should persist results as JSON with a serialised pattern', async () => {
		const results = new Results(filePath)
		await results.add({ target, matchCount: 2 })
		await results.write()

		const [stored] = JSON.parse(await readFile(filePath, 'utf8'))

		assert.equal(stored.matchCount, 2)
		assert.equal(stored.error, false)
		assert.deepEqual(stored.target, {
			name: 'Foo',
			url: 'https://example.com/',
			selector: 'h1',
			pattern: '/foo/i',
		})
	})

	it('should store selector functions as a placeholder', async () => {
		const results = new Results(filePath)
		await results.add({ target: { ...target, selector: async () => [] }, error: true })

		const [stored] = await results.getData()

		assert.equal(stored?.target.selector, '[function]')
		assert.equal(stored?.error, true)
	})

	it('should append to existing results', async () => {
		await writeFile(
			filePath,
			JSON.stringify([{ timestamp: 0, matchCount: 0, error: false, target: { name: 'Old', url: 'x' } }]),
		)

		const results = new Results(filePath)
		await results.add({ target })

		assert.equal((await results.getData()).length, 2)
	})

	it('should purge results', async () => {
		const results = new Results(filePath)
		await results.add({ target })
		await results.purge()
		await results.write()

		assert.deepEqual(JSON.parse(await readFile(filePath, 'utf8')), [])
	})
})
