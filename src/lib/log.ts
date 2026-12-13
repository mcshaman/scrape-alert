export interface LogOptions {
	prefix?: string
}

function pad(value: number): string {
	return String(value).padStart(2, '0')
}

/** ISO 8601 time in the local time zone (set with `TZ`), with its offset: `2026-12-14T09:00:00.000+10:00`. */
export function localTimestamp(date: Date): string {
	const offset = -date.getTimezoneOffset()
	const local = new Date(date.getTime() + offset * 60_000).toISOString().slice(0, -1)
	const sign = offset < 0 ? '-' : '+'
	const absolute = Math.abs(offset)

	return `${local}${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`
}

export default function log(message: string, options: LogOptions = {}): void {
	const { prefix } = options

	const text = [localTimestamp(new Date()), prefix ? `[${prefix}]` : null, message].filter(Boolean).join(' ')

	console.log(text)
}
