#!/usr/bin/env bash
#
# Deploy the hosted Buccanet (https://app.buccanet.com) on Hangar: the relay and the web app it serves.
#
# What runs is always a commit of origin/main with the submodules it names: the script refuses a tree with changes or
# another commit, builds the WebAssembly the image holds, then `hangar deploy` sends this folder (hangar.toml). The
# relay stops for some fifteen seconds while its machine is replaced, and its clients connect again by themselves.
# Hangar puts the previous release back when the new one fails its check.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly REPO_ROOT
# The builder of rise and its certificate, for docker buildx.
readonly BUILDER_CONFIG="${HANGAR_BUILDER_CONFIG:-${HOME}/.config/fleet/builder}"

fail() {
  printf 'deploy stopped: %s\n' "$1" >&2
  exit 1
}

require_pushed_clean_tree() {
  git fetch --quiet origin main
  git submodule update --init --quiet
  [[ -z "$(git status --porcelain --untracked-files=no)" ]] || fail 'the working tree has uncommitted changes'
  [[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || fail 'HEAD is not origin/main'
}

cd "${REPO_ROOT}"
require_pushed_clean_tree
npm ci --no-audit --no-fund
npm run sdk
npm run lint
# .env.production is committed and holds public settings alone.
DOCKER_CONFIG="${BUILDER_CONFIG}" hangar deploy --send .env.production
