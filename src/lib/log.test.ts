import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import log, { localTimestamp } from './log.ts'

const { TZ } = process.env

function setTimeZone(timeZone: string | undefined) {
	if (timeZone === undefined) {
		delete process.env.TZ
	} else {
		process.env.TZ = timeZone
	}
}

describe('log', () => {
	let consoleLog: ReturnType<typeof mock.method<Console, 'log'>>

	beforeEach(() => {
		setTimeZone('UTC')
		mock.timers.enable({ apis: ['Date'], now: 0 })

		consoleLog = mock.method(console, 'log', () => {})
	})

	afterEach(() => {
		mock.reset()
		mock.timers.reset()
		setTimeZone(TZ)
	})

	it('should include time stamp', () => {
		log('foo')

		assert.deepEqual(consoleLog.mock.calls[0]?.arguments, ['1970-01-01T00:00:00.000+00:00 foo'])
	})

	it('should include prefix', () => {
		log('foo', { prefix: 'bar' })

		assert.deepEqual(consoleLog.mock.calls[0]?.arguments, ['1970-01-01T00:00:00.000+00:00 [bar] foo'])
	})
})

describe('localTimestamp', () => {
	afterEach(() => {
		setTimeZone(TZ)
	})

	it('should use the TZ time zone', () => {
		setTimeZone('Australia/Brisbane')

		assert.equal(localTimestamp(new Date('2026-12-13T23:00:00Z')), '2026-12-14T09:00:00.000+10:00')
	})

	it('should handle negative and fractional offsets', () => {
		setTimeZone('America/St_Johns')

		assert.equal(localTimestamp(new Date('2026-12-13T23:00:00Z')), '2026-12-13T19:30:00.000-03:30')
	})
})
