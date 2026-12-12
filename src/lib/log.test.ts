import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import log from './log.ts'

describe('log', () => {
	let consoleLog: ReturnType<typeof mock.method<Console, 'log'>>

	beforeEach(() => {
		mock.timers.enable({ apis: ['Date'], now: 0 })

		consoleLog = mock.method(console, 'log', () => {})
	})

	afterEach(() => {
		mock.reset()
		mock.timers.reset()
	})

	it('should include time stamp', () => {
		log('foo')

		assert.deepEqual(consoleLog.mock.calls[0]?.arguments, ['1970-01-01T00:00:00.000Z foo'])
	})

	it('should include prefix', () => {
		log('foo', { prefix: 'bar' })

		assert.deepEqual(consoleLog.mock.calls[0]?.arguments, ['1970-01-01T00:00:00.000Z [bar] foo'])
	})
})
