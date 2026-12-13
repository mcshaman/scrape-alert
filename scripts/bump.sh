#!/usr/bin/env bash
# Sets the version in package.json and package-lock.json to the next major, minor
# or patch version after the one in the last commit (HEAD). Nothing is committed:
# include the change in the commit it belongs to.
#
# Because it counts from HEAD, running it again before committing doesn't bump
# twice, and switching level (patch, then minor) replaces the earlier bump.
#
# Usage: scripts/bump.sh major|minor|patch
set -euo pipefail

LEVEL=${1:-}

case "$LEVEL" in
	major | minor | patch) ;;
	*)
		echo "Usage: $0 major|minor|patch" >&2
		exit 1
		;;
esac

CURRENT=$(git show HEAD:package.json | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).version")

NEXT=$(node -p "
	const [major, minor, patch] = '$CURRENT'.split(/[.-]/).map(Number)
	;({ major: \`\${major + 1}.0.0\`, minor: \`\${major}.\${minor + 1}.0\`, patch: \`\${major}.\${minor}.\${patch + 1}\` })['$LEVEL']
")

npm version "$NEXT" --no-git-tag-version --allow-same-version >/dev/null

echo "Version $CURRENT → $NEXT (not committed)"
echo "After merging, tag the merge commit on main (no \"v\" prefix): git tag -a $NEXT -m $NEXT && git push origin $NEXT"
