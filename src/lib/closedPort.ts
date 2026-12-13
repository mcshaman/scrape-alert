import type { AddressInfo } from 'node:net'
import { createServer } from 'node:net'

/** A local port with nothing listening on it, for tests that need a connection to fail. */
export default async function closedPort(): Promise<number> {
	const server = createServer()

	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

	const { port } = server.address() as AddressInfo

	await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))

	return port
}
