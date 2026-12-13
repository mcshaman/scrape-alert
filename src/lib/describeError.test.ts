import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import describeError from './describeError.ts'

describe('describeError', () => {
	it('should include the chain of causes', () => {
		const error = new Error('outer', { cause: new Error('inner', { cause: 'root' }) })

		assert.equal(describeError(error), 'outer - inner - root')
	})

	it('should describe values that are not errors', () => {
		assert.equal(describeError('oops'), 'oops')
	})
})
