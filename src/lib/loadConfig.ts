import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Config } from './types.ts'

/** Imports a config module and returns its default export. Callers check the fields they need. */
export default async function loadConfig(configPath: string): Promise<Partial<Config>> {
	const configModule = (await import(pathToFileURL(resolve(configPath)).href)) as { default?: unknown }
	const config = configModule.default

	if (typeof config !== 'object' || config === null) {
		throw new Error(`${configPath} must default export a config object.`)
	}

	return config as Partial<Config>
}
