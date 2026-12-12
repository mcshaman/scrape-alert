import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import smtpOptionsFromEnv, { mergeSmtpOptions, parsePort } from './smtpOptionsFromEnv.ts'

describe('smtpOptionsFromEnv', () => {
	it('should read the SMTP_* variables', () => {
		assert.deepEqual(
			smtpOptionsFromEnv({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '587', SMTP_USER: 'user', SMTP_PASS: 'pass' }),
			{ smtpHost: 'smtp.example.com', smtpPort: 587, smtpUser: 'user', smtpPass: 'pass' },
		)
	})

	it('should treat empty variables as unset', () => {
		assert.deepEqual(smtpOptionsFromEnv({ SMTP_HOST: '', SMTP_PORT: '' }), {
			smtpHost: undefined,
			smtpPort: undefined,
			smtpUser: undefined,
			smtpPass: undefined,
		})
	})

	it('should reject a port that is not a number', () => {
		assert.throws(() => smtpOptionsFromEnv({ SMTP_PORT: 'smtp' }), /SMTP_PORT must be a whole number/)
	})
})

describe('parsePort', () => {
	it('should name the source in errors', () => {
		assert.throws(() => parsePort('5.5', '--smtp-port'), /--smtp-port must be a whole number/)
	})
})

describe('mergeSmtpOptions', () => {
	it('should take each setting from the first source that sets it', () => {
		assert.deepEqual(
			mergeSmtpOptions(
				{ smtpHost: 'flag-host' },
				{ smtpHost: 'config-host', smtpPort: 25, smtpUser: '' },
				{ smtpHost: 'env-host', smtpPort: 587, smtpUser: 'env-user', smtpPass: 'env-pass' },
			),
			{ smtpHost: 'flag-host', smtpPort: 25, smtpUser: 'env-user', smtpPass: 'env-pass' },
		)
	})

	it('should only copy SMTP settings', () => {
		const config = { from: 'a@example.com', to: 'b@example.com', targets: [], smtpHost: 'host' }

		assert.deepEqual(Object.keys(mergeSmtpOptions(config)).sort(), ['smtpHost', 'smtpPass', 'smtpPort', 'smtpUser'])
	})
})
