#!/usr/bin/env bash
# Updates every dependency in package.json to its latest version, including new
# major versions, then updates the rest of package-lock.json within its ranges.
# @types/node stays on the Node major in devEngines.runtime, so the types match
# the runtime the code runs on.
#
# When anything changed it bumps the patch version (scripts/bump.sh) and prints a
# Markdown summary of the changes on stdout; npm's own output goes to stderr.
# Nothing is committed: run npm run check, then commit. When nothing changed it
# prints "Dependencies are already up to date." and changes nothing.
#
# Usage: scripts/update_deps.sh
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

BEFORE=$(mktemp)
trap 'rm -f "$BEFORE"' EXIT
cp package-lock.json "$BEFORE"

# "name@latest ..." for one dependency field of package.json.
specs() {
	node -e '
		const pkg = JSON.parse(require("fs").readFileSync("package.json", "utf8"))
		const nodeMajor = pkg.devEngines?.runtime?.version?.match(/\d+/)?.[0]
		const specs = Object.keys(pkg[process.argv[1]] ?? {}).map((name) =>
			name === "@types/node" && nodeMajor ? `${name}@^${nodeMajor}` : `${name}@latest`,
		)
		console.log(specs.join(" "))
	' "$1"
}

read -ra DEPENDENCIES <<<"$(specs dependencies)"
read -ra DEV_DEPENDENCIES <<<"$(specs devDependencies)"

if [ ${#DEPENDENCIES[@]} -gt 0 ]; then
	npm install --save-prod "${DEPENDENCIES[@]}" >&2
fi
if [ ${#DEV_DEPENDENCIES[@]} -gt 0 ]; then
	npm install --save-dev "${DEV_DEPENDENCIES[@]}" >&2
fi
npm update >&2

if cmp --silent "$BEFORE" package-lock.json; then
	echo "Dependencies are already up to date."
	exit 0
fi

scripts/bump.sh patch >&2

# Summarise the direct dependencies that changed, and count the rest.
node -e '
	const fs = require("fs")
	const before = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).packages
	const after = JSON.parse(fs.readFileSync("package-lock.json", "utf8")).packages
	const root = after[""]
	const direct = new Set(Object.keys({ ...root.dependencies, ...root.devDependencies }))
	const rows = []
	let others = 0
	for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
		if (path === "") continue
		const from = before[path]?.version ?? "–"
		const to = after[path]?.version ?? "removed"
		if (from === to) continue
		const name = path.replace(/^.*node_modules\//, "")
		if (path === `node_modules/${name}` && direct.has(name)) {
			const major = from.split(".")[0] !== to.split(".")[0] && from !== "–" ? " (major)" : ""
			rows.push(`| \`${name}\` | ${from} | ${to}${major} |`)
		} else {
			others++
		}
	}
	console.log(rows.length ? ["| Package | From | To |", "| --- | --- | --- |", ...rows].join("\n") : "No direct dependency changed.")
	if (others) console.log(`\n${others} indirect package${others === 1 ? "" : "s"} in package-lock.json also changed.`)
' "$BEFORE"
