#!/usr/bin/env bash
# Fails unless the version in package.json at <rev> is greater than at <base-rev>.
# <rev> defaults to the staged index, i.e. what is about to be committed.
#
# Used by the pre-commit hook (.githooks/pre-commit) and by CI on pull requests.
#
# Usage: scripts/check_version.sh <base-rev> [<rev>]
set -euo pipefail

BASE=${1:?Usage: $0 <base-rev> [<rev>]}
REV=${2:-}

# An empty rev reads ":package.json", the staged copy.
version_at() {
	git show "$1:package.json" | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).version"
}

BASE_VERSION=$(version_at "$BASE")
VERSION=$(version_at "$REV")

# Compares MAJOR.MINOR.PATCH numerically; pre-release suffixes are ignored.
if node -e '
	const [base, version] = process.argv.slice(1).map((v) => v.split("-")[0].split(".").map(Number))
	const difference = version.map((n, i) => n - base[i]).find((d) => d !== 0) ?? 0
	process.exit(difference > 0 ? 0 : 1)
' "$BASE_VERSION" "$VERSION"; then
	echo "Version bumped: $BASE_VERSION → $VERSION"
	exit 0
fi

MESSAGE="Version $VERSION (${REV:-staged}) must be greater than $BASE_VERSION ($BASE). Run npm run bump:patch, bump:minor or bump:major."

if [ "${GITHUB_ACTIONS:-}" = true ]; then
	echo "::error file=package.json::$MESSAGE"
else
	echo "$MESSAGE" >&2
fi
exit 1
