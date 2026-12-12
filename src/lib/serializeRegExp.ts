export interface SerializedRegExp {
	pattern: string
	flags: string
}

/** Splits a RegExp into plain strings so it can be passed into the browser. */
export default function serializeRegExp(regExp: RegExp): SerializedRegExp {
	return { pattern: regExp.source, flags: regExp.flags }
}
