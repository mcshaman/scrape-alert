export interface LogOptions {
	prefix?: string
}

export default function log(message: string, options: LogOptions = {}): void {
	const { prefix } = options

	const text = [new Date().toISOString(), prefix ? `[${prefix}]` : null, message].filter(Boolean).join(' ')

	console.log(text)
}
