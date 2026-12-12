import { readFile, rename, writeFile } from 'node:fs/promises'
import type { Result, StoredTarget, Target } from './types.ts'

export const DEFAULT_RESULTS_PATH = './results.json'

export interface AddResultOptions {
	target: Target
	matchCount?: number
	error?: boolean
}

function toStoredTarget(target: Target): StoredTarget {
	const { name, url, selector, pattern } = target

	return {
		name,
		url,
		selector: typeof selector === 'function' ? '[function]' : selector,
		pattern: pattern?.toString(),
	}
}

/** Results recorded by scrape runs, persisted as a JSON array. */
export default class Results {
	readonly #filePath: string

	#results: Result[] | undefined

	constructor(filePath: string = DEFAULT_RESULTS_PATH) {
		this.#filePath = filePath
	}

	async #load(): Promise<Result[]> {
		if (this.#results) {
			return this.#results
		}

		try {
			this.#results = JSON.parse(await readFile(this.#filePath, 'utf8')) as Result[]
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
				throw error
			}

			this.#results = []
		}

		return this.#results
	}

	async getData(): Promise<readonly Result[]> {
		return await this.#load()
	}

	async add(options: AddResultOptions): Promise<void> {
		const results = await this.#load()

		const { matchCount = 0, error = false, target } = options

		results.push({
			timestamp: Date.now(),
			matchCount,
			error,
			target: toStoredTarget(target),
		})
	}

	async purge(): Promise<void> {
		await this.#load()

		this.#results = []
	}

	/** Writes atomically: a crash mid-write leaves the previous file intact. */
	async write(): Promise<void> {
		const results = await this.#load()

		const tempPath = `${this.#filePath}.tmp`

		await writeFile(tempPath, `${JSON.stringify(results, null, 2)}\n`)
		await rename(tempPath, this.#filePath)
	}
}
