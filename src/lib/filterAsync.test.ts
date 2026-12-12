import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import filterAsync from './filterAsync.ts'

describe('filterAsync', () => {
	it('should keep values whose predicate resolves true, in order', async () => {
		const result = await filterAsync([1, 2, 3, 4], async (value) => value % 2 === 0)

		assert.deepEqual(result, [2, 4])
	})

	it('should pass index to the predicate', async () => {
		const result = await filterAsync(['a', 'b', 'c'], async (_value, index) => index > 0)

		assert.deepEqual(result, ['b', 'c'])
	})
})
