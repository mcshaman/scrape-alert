import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import makeEmail, { missingSmtpSettings } from './makeEmail.ts'

const ADDRESSES = { from: 'from@example.com', to: 'to@example.com' }

describe('makeEmail', () => {
	it('should fail, naming the missing settings, instead of falling back to a test account', async () => {
		await assert.rejects(
			makeEmail({ ...ADDRESSES, smtpHost: 'smtp.example.com', smtpPort: 587 }),
			/Missing SMTP settings: smtpUser \(SMTP_USER\), smtpPass \(SMTP_PASS\)\. .*--test-smtp/,
		)
	})

	it('should accept complete settings', async () => {
		const email = await makeEmail({
			...ADDRESSES,
			smtpHost: '127.0.0.1',
			smtpPort: 587,
			smtpUser: 'user',
			smtpPass: 'pass',
		})

		assert.equal(typeof email, 'function')
	})
})

describe('missingSmtpSettings', () => {
	it('should list every missing setting with its environment variable', () => {
		assert.deepEqual(missingSmtpSettings(ADDRESSES), [
			'smtpHost (SMTP_HOST)',
			'smtpPort (SMTP_PORT)',
			'smtpUser (SMTP_USER)',
			'smtpPass (SMTP_PASS)',
		])
	})
})
