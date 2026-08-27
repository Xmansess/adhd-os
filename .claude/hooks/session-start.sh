#!/bin/bash
# SessionStart hook for Claude Code on the web (and the mobile app, which opens
# the same remote containers).
#
# Remote sessions clone this repo into a fresh throwaway container, so anything
# installed in a laptop's home directory is absent. gstack lives in
# ~/.claude/skills/gstack, so without this hook none of its skills (/office-hours,
# /review, /ship, /qa, /investigate, /plan-*) exist in a phone session.
#
# This hook rebuilds that environment on every remote session start:
#   1. project dependencies, so gstack's /ship and /qa can actually run tests
#   2. gstack itself, cloned and set up non-interactively
#
# Local laptop sessions exit immediately: gstack is already installed there.

set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
GSTACK_DIR="$HOME/.claude/skills/gstack"
GSTACK_REPO="https://github.com/garrytan/gstack.git"

# bun is gstack's runtime and is not always on a non-login shell's PATH
export PATH="$HOME/.bun/bin:$PATH"

# --no-save: this container's npm is older than the one that wrote
# package-lock.json and rewrites it (dropping "libc" fields) on a plain install,
# which would leave every remote session with a dirty working tree.
echo "[session-start] installing project dependencies"
cd "$PROJECT_DIR"
npm install --no-save --no-audit --no-fund
if [ -f backend/package.json ]; then
  (cd backend && npm install --no-save --no-audit --no-fund)
fi

echo "[session-start] installing gstack"
install_gstack() {
  mkdir -p "$(dirname "$GSTACK_DIR")"
  if [ -d "$GSTACK_DIR/.git" ]; then
    git -C "$GSTACK_DIR" fetch --depth 1 origin HEAD
    git -C "$GSTACK_DIR" reset --hard FETCH_HEAD
  else
    rm -rf "$GSTACK_DIR"
    git clone --single-branch --depth 1 "$GSTACK_REPO" "$GSTACK_DIR"
  fi

  # --no-team: gstack's team mode assumes every developer has a global install
  # and gates work until they do, which is backwards for an ephemeral container.
  # GSTACK_SKIP_FONTS: no sudo here, and the fonts are only for rendered output.
  cd "$GSTACK_DIR"
  GSTACK_SKIP_FONTS=1 ./setup --host claude --no-team -q
}

if install_gstack; then
  echo "[session-start] gstack ready ($(cat "$GSTACK_DIR/VERSION" 2>/dev/null || echo unknown))"
  if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
    echo "export PATH=\"\$HOME/.claude/skills/gstack/bin:\$HOME/.bun/bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"
  fi
else
  # A gstack outage should cost the session its skills, not its startup.
  echo "[session-start] gstack install failed, continuing without it" >&2
fi
