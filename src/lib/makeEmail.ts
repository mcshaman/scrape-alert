import nodemailer from 'nodemailer'
import type Mail from 'nodemailer/lib/mailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'
import log from './log.ts'
import type { EmailOptions } from './types.ts'

export type EmailFunction = (mailOptions: Mail.Options) => Promise<SMTPTransport.SentMessageInfo>

export interface MakeEmailOptions extends EmailOptions {
	/** Send to a throwaway Ethereal test inbox instead of the configured SMTP server (for the demo and development). */
	testAccount?: boolean
}

const SMTP_SETTINGS = [
	['smtpHost', 'SMTP_HOST'],
	['smtpPort', 'SMTP_PORT'],
	['smtpUser', 'SMTP_USER'],
	['smtpPass', 'SMTP_PASS'],
] as const

/** Names the SMTP settings that are missing, as `smtpHost (SMTP_HOST)`. */
export function missingSmtpSettings(options: EmailOptions): string[] {
	return SMTP_SETTINGS.filter(([key]) => !options[key]).map(([key, variable]) => `${key} (${variable})`)
}

async function makeTransportOptions(options: MakeEmailOptions): Promise<SMTPTransport.Options> {
	if (options.testAccount) {
		log('using a nodemailer test account: emails go to a throwaway Ethereal inbox')

		const {
			smtp: { host, port, secure },
			user,
			pass,
		} = await nodemailer.createTestAccount()

		return { host, port, secure, auth: { user, pass } }
	}

	const { smtpHost, smtpPort, smtpUser, smtpPass } = options
	const missing = missingSmtpSettings(options)

	if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
		throw new Error(
			`Missing SMTP settings: ${missing.join(', ')}. Set them, or use --test-smtp to send to a test inbox.`,
		)
	}

	return { host: smtpHost, port: smtpPort, auth: { user: smtpUser, pass: smtpPass } }
}

/** Uses the configured SMTP server, failing if any setting is missing, unless `testAccount` asks for an Ethereal inbox. */
export default async function makeEmail(options: MakeEmailOptions): Promise<EmailFunction> {
	const { from, to } = options

	const transport = nodemailer.createTransport(await makeTransportOptions(options), { from, to })

	return async function email(mailOptions) {
		const info = await transport.sendMail(mailOptions)

		const previewUrl = nodemailer.getTestMessageUrl(info)
		if (previewUrl) {
			log(`test email preview: ${previewUrl}`)
		}

		return info
	}
}
