import nodemailer from 'nodemailer'
import type Mail from 'nodemailer/lib/mailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'
import log from './log.ts'
import type { EmailOptions } from './types.ts'

export type EmailFunction = (mailOptions: Mail.Options) => Promise<SMTPTransport.SentMessageInfo>

/**
 * Uses the configured SMTP server, or a throwaway Ethereal test account when
 * any SMTP option is missing (handy for the demo and local development).
 */
async function makeTransportOptions(options: EmailOptions): Promise<SMTPTransport.Options> {
	const { smtpHost, smtpPort, smtpUser, smtpPass } = options

	if (smtpHost && smtpPort && smtpUser && smtpPass) {
		return { host: smtpHost, port: smtpPort, auth: { user: smtpUser, pass: smtpPass } }
	}

	log('Not all SMTP properties set, using nodemailer test account')

	const {
		smtp: { host, port, secure },
		user,
		pass,
	} = await nodemailer.createTestAccount()

	return { host, port, secure, auth: { user, pass } }
}

export default async function makeEmail(options: EmailOptions): Promise<EmailFunction> {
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
