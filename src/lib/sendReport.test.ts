import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatResult } from './sendReport.ts'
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
})
