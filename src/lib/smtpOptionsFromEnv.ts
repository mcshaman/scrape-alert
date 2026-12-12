import type { SmtpOptions } from './types.ts'

/** Parses an SMTP port given as text, throwing if it isn't a whole number. */
export function parsePort(text: string | undefined, source: string): number | undefined {
	if (text === undefined || text === '') {
		return undefined
	}

	const port = Number(text)

	if (!Number.isInteger(port)) {
		throw new Error(`${source} must be a whole number, got '${text}'.`)
	}

	return port
}

function firstSet<Key extends keyof SmtpOptions>(sources: SmtpOptions[], key: Key): SmtpOptions[Key] {
	return sources.map((source) => source[key]).find((value) => value !== undefined && value !== '')
}

/** Combines the SMTP settings of several sources: for each setting, the first source that sets it wins. */
export function mergeSmtpOptions(...sources: SmtpOptions[]): SmtpOptions {
	return {
		smtpHost: firstSet(sources, 'smtpHost'),
		smtpPort: firstSet(sources, 'smtpPort'),
		smtpUser: firstSet(sources, 'smtpUser'),
		smtpPass: firstSet(sources, 'smtpPass'),
	}
}

/** Reads SMTP settings from `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS`. */
export default function smtpOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): SmtpOptions {
	return {
		smtpHost: env.SMTP_HOST || undefined,
		smtpPort: parsePort(env.SMTP_PORT, 'SMTP_PORT'),
		smtpUser: env.SMTP_USER || undefined,
		smtpPass: env.SMTP_PASS || undefined,
	}
}
