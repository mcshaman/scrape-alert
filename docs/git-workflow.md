# Git workflow and releases

Read this when committing, branching, opening a pull request or releasing.

## Commits

- **Every commit must raise the version** in `package.json`. Run `npm run bump:patch`, `bump:minor` or `bump:major` (semver; breaking config/CLI changes are major) and include it in the commit. It sets `package.json` and `package-lock.json` to the next version after HEAD's, without committing or tagging, so running it again before committing doesn't bump twice.
- The pre-commit hook (`.githooks/pre-commit`, enabled by `npm install` through the `prepare` script) rejects a commit that doesn't raise the version; merges, cherry-picks, reverts and rebases are skipped. Both the hook and CI use `scripts/check_version.sh`.
- Message style (from history): a gitmoji, then a short imperative summary in sentence case, e.g. `✨ Read send-report SMTP settings from environment variables`. Seen so far: ✨ feature, 🐛 bug fix, 🛠 fix to tooling/build, 💥 breaking change, ✈️ migration, 🖍 chore, docs or dependency upgrade.
- Never commit `config.mjs`, `config.ts` or `results.json`.

## Branches and pull requests

- Work on a branch, never directly on `main`, and open a pull request. CI (`.github/workflows/ci.yml`) runs lint, type check and tests, and a test build of the Docker image, and fails any pull request whose version isn't greater than the base branch's.
- Pull requests are merged with the PR number in the subject, e.g. `(#5)`.

## Releasing

1. On the pull request branch, bump the version as above. `bump.sh` prints the tag command to run after merging.
2. After merging, tag the merge commit on `main` with an annotated tag with **no `v` prefix** (`git tag -a X.Y.Z -m X.Y.Z`) and push the tag.

The tag build checks the tag matches `package.json`, then pushes `linux/amd64` and `linux/arm64` images to Docker Hub as `<user>/scrape-alert:X.Y.Z`, `X.Y`, `X`, `latest` and `sha-…`. It needs the repository variable `DOCKERHUB_USERNAME` and the secret `DOCKERHUB_TOKEN`.
