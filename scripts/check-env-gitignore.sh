#!/usr/bin/env bash
# Fail if an env file other than .env.example is tracked or not ignored.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

tracked="$(
  git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v -E '(^|/)\.env\.example$' || true
)"
if [ -n "${tracked}" ]; then
  echo "Tracked env files must be only .env.example:"
  printf '%s\n' "${tracked}"
  exit 1
fi

for file in \
  .env \
  .env.local \
  .env.development \
  .env.production \
  .env.test \
  .env.staging \
  .env.development.local \
  .env.production.local
do
  if ! git check-ignore -q --no-index "${file}"; then
    echo "${file} is not ignored"
    exit 1
  fi
done

if git check-ignore -q --no-index .env.example; then
  echo ".env.example is ignored; it should stay committable"
  exit 1
fi

echo "env gitignore check ok"
