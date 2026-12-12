export default async function filterAsync<T>(
	array: readonly T[],
	predicate: (value: T, index: number, array: readonly T[]) => Promise<boolean>,
): Promise<T[]> {
	const results = await Promise.all(array.map(predicate))

	return array.filter((_value, index) => results[index])
}
