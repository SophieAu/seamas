#!/bin/bash
# Dev commands for Seamas.
set -euo pipefail

cd "$(dirname "$0")"

TEST_SITE=../seamas-test-site

source "$HOME/.nvm/nvm.sh" >/dev/null
nvm use >/dev/null

usage() {
  cat <<EOF
Usage: run.sh <command>
  dev    the test site with Seamas in local mode, open http://localhost:4321/admin
  test   run the tests
  check  Biome and the TypeScript typecheck
  format let Biome format and fix the source files
EOF
}

check() {
  pnpm exec biome check src "$TEST_SITE/src" "$TEST_SITE/cms.config.ts"
  pnpm exec astro check
  pnpm --dir "$TEST_SITE" exec astro check
}

case "${1:-}" in
  dev) pnpm --dir "$TEST_SITE" exec astro dev ;;
  test) pnpm exec vitest run ;;
  check) check ;;
  format) pnpm exec biome check --write src "$TEST_SITE/src" "$TEST_SITE/cms.config.ts" ;;
  *) usage ;;
esac
