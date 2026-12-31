#!/bin/sh
# macOS: double-click to start TaskForge IP. Linux: run ./Start-TaskForge.command
cd "$(dirname "$0")" || exit 1
# Name the window so it is easy to find and close.
printf '\033]0;TaskForge IP - close this window to stop\007'
# The "Node.js included" download carries its own Node.js in node/.
if [ -x ./node/bin/node ]; then
  exec ./node/bin/node tools/start.mjs "$@"
fi
if ! command -v node >/dev/null 2>&1; then
  echo "TaskForge IP needs Node.js 24.14 or later."
  echo "Download the LTS installer from https://nodejs.org, install it, then double-click this file again."
  (command -v open >/dev/null && open "https://nodejs.org/en/download") || true
  read -r _ 
  exit 1
fi
node tools/start.mjs "$@"
