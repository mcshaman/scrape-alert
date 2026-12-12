/** Formats an error and its chain of causes on one line, as `message - cause - cause`. */
export default function describeError(error: unknown): string {
	const parts: string[] = []

	for (let current: unknown = error; current !== undefined; current = (current as Error).cause) {
		parts.push(current instanceof Error ? current.message : String(current))

		if (!(current instanceof Error)) {
			break
		}
	}

	return parts.join(' - ')
}
