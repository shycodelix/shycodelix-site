#!/usr/bin/env bash
# Push the current HEAD to main; if main moved during the job, fetch, rebase
# onto the new tip and retry a bounded number of times. Never force push.
set -euo pipefail

REMOTE="${PUSH_REBASED_REMOTE:-origin}"
BRANCH="${PUSH_REBASED_BRANCH:-main}"
ATTEMPTS="${PUSH_REBASED_ATTEMPTS:-5}"
DELAY="${PUSH_REBASED_DELAY:-3}"
TARGET="HEAD:refs/heads/${BRANCH}"

if ! [[ "$ATTEMPTS" =~ ^[1-9][0-9]*$ ]]; then
  echo "push-rebased: PUSH_REBASED_ATTEMPTS must be a positive integer" >&2
  exit 2
fi

attempt=1
while [ "$attempt" -le "$ATTEMPTS" ]; do
  if git push "$REMOTE" "$TARGET"; then
    echo "push-rebased: pushed to ${REMOTE}/${BRANCH} on attempt ${attempt}"
    exit 0
  fi
  if [ "$attempt" -ge "$ATTEMPTS" ]; then
    echo "push-rebased: push still rejected after ${ATTEMPTS} attempts; refusing to force push" >&2
    exit 1
  fi
  echo "push-rebased: push rejected on attempt ${attempt}/${ATTEMPTS}; fetching ${REMOTE}/${BRANCH} and rebasing" >&2
  if ! git fetch "$REMOTE" "$BRANCH"; then
    echo "push-rebased: cannot fetch ${REMOTE}/${BRANCH}; skipping rebase" >&2
    exit 1
  fi
  if ! git rebase FETCH_HEAD; then
    git rebase --abort >/dev/null 2>&1 || true
    echo "push-rebased: rebase conflict with ${REMOTE}/${BRANCH}; refusing to force push and stopping cleanly" >&2
    exit 1
  fi
  if [ "$DELAY" != "0" ]; then
    sleep "$DELAY"
  fi
  attempt=$((attempt + 1))
done
