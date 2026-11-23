#!/usr/bin/env bash
# Opens the weekly data-refresh PR. Called by .github/workflows/data-refresh.yml after the new data is committed,
# pushed to $BRANCH and has passed every check.
#
# If GitHub refuses the PR (on 23.11.2026 the first scheduled run failed with "GitHub Actions is not permitted to create
# or approve pull requests"), the checked data must not disappear into a red run: the job summary gets a one-click
# compare link, the exact fix and the ready PR body, an error annotation says the same, and the run stays red.
#
# Env: BRANCH, TITLE, BODY_FILE, COMPARE_URL, GITHUB_STEP_SUMMARY (and GH_TOKEN for gh).
set -uo pipefail

: "${BRANCH:?}" "${TITLE:?}" "${BODY_FILE:?}" "${COMPARE_URL:?}" "${GITHUB_STEP_SUMMARY:?}"

if out=$(gh pr create --base main --head "$BRANCH" --title "$TITLE" --body-file "$BODY_FILE" 2>&1); then
  echo "$out"
  echo "Opened the data PR: $out" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi

echo "$out"
fix=""
if grep -q "not permitted to create or approve pull requests" <<<"$out"; then
  fix='Repo admin, once: Settings > Actions > General > Workflow permissions, tick "Allow GitHub Actions to create and approve pull requests". The next run then opens the PR itself.'
fi

{
  echo "## The data PR was not opened"
  echo
  echo "The new data is committed on branch \`$BRANCH\` and passed every check in this run, but GitHub refused the pull request:"
  echo
  echo '```'
  echo "$out"
  echo '```'
  echo
  echo "Open it by hand: [compare main...$BRANCH]($COMPARE_URL), title \`$TITLE\`, body below."
  [ -n "$fix" ] && { echo; echo "$fix"; }
  echo
  echo "<details><summary>PR body</summary>"
  echo
  cat "$BODY_FILE"
  echo
  echo "</details>"
} >> "$GITHUB_STEP_SUMMARY"

echo "::error title=Data PR not opened::New data is on $BRANCH and passed every check. Open the PR by hand: $COMPARE_URL ${fix}"
exit 1
