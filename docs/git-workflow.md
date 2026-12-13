# Git workflow and releases

Read this when committing, branching, opening a pull request or releasing.

## Commits

- **Every commit must raise the version** in `package.json`. Run `npm run bump:patch`, `bump:minor` or `bump:major` (semver; breaking config/CLI changes are major) and include it in the commit. It sets `package.json` and `package-lock.json` to the next version after HEAD's, without committing or tagging, so running it again before committing doesn't bump twice.
- The pre-commit hook (`.githooks/pre-commit`, enabled by `npm install` through the `prepare` script) rejects a commit that doesn't raise the version; merges, cherry-picks, reverts and rebases are skipped. Both the hook and CI use `scripts/check_version.sh`.
- Message style (from history): a gitmoji, then a short imperative summary in sentence case, e.g. `✨ Read send-report SMTP settings from environment variables`. Seen so far: ✨ feature, 🐛 bug fix, 🛠 fix to tooling/build, 💥 breaking change, ✈️ migration, 🖍 chore, docs or dependency upgrade.
- Never commit `config.mjs`, `config.ts` or `results.json`.

## Branches and pull requests

- Work on a branch, never directly on `main`, and open a pull request. CI (`.github/workflows/ci.yml`) runs lint, type check and tests, and a test build of the Docker image, and fails any pull request whose version isn't greater than the base branch's.
- Push, open and squash-merge with the GitHub CLI. The squash commit's subject is the PR title followed by the PR number, e.g. `(#5)`:

  ```sh
  git push -u origin HEAD
  gh pr create --fill
  gh pr merge --squash --delete-branch
  ```

## Dependency updates

`npm run update:deps` (`scripts/update_deps.sh`) updates every dependency to its latest version, new majors included, then the rest of `package-lock.json` within its ranges. `@types/node` stays on the Node major in `devEngines.runtime`. If anything changed it bumps the patch version and prints a Markdown summary; it doesn't commit. Run `npm run check` before committing, and after a Puppeteer update also `npm run build` and `npm run demo:container` (see [docker.md](docker.md)).

The **Update dependencies** workflow (`.github/workflows/update-dependencies.yml`) runs the script on `main` at 03:00 UTC on the 1st of each month (or on demand from the Actions tab) and force-pushes the result to the `update-dependencies` branch, opening a **draft** pull request titled `🖍 Update dependencies`, or refreshing the open one and turning it back into a draft. It never merges: review the updates (changelogs of major versions, CI results, and the container demo after a Puppeteer update), then mark the pull request ready and squash-merge it as usual. Pull requests opened by `GITHUB_TOKEN` don't trigger CI, so the workflow starts CI on the branch itself; the pull request's version check job doesn't run, but the script always bumps the version. It needs **Allow GitHub Actions to create and approve pull requests** in the repository's Actions settings.

## Releasing

1. On the pull request branch, bump the version as above. `bump.sh` prints the release command to run after merging.
2. After merging, create a GitHub release for the version. It tags `main` with the bare version (**no `v` prefix**) and writes release notes from the merged pull requests:

   ```sh
   gh release create X.Y.Z --generate-notes --target main
   ```

The tag build checks the tag matches `package.json`, then pushes `linux/amd64` and `linux/arm64` images to Docker Hub as `<user>/scrape-alert:X.Y.Z`, `X.Y`, `X`, `latest` and `sha-…`. It needs the repository variable `DOCKERHUB_USERNAME` and the secret `DOCKERHUB_TOKEN`.
