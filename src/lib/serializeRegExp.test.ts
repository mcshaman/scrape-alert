import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import serializeRegExp from './serializeRegExp.ts'

describe('serializeRegExp', () => {
	it('should serialize regex pattern', () => {
		assert.equal(serializeRegExp(/^foo$/).pattern, '^foo$')
	})

	it('should serialize regex flags', () => {
		assert.equal(serializeRegExp(/^foo$/gi).flags, 'gi')
	})

	it('should serialize patterns containing slashes', () => {
		const { pattern, flags } = serializeRegExp(/a\/b/i)

		assert.ok(new RegExp(pattern, flags).test('A/B'))
	})
})
