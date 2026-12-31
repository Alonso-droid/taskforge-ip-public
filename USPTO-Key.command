#!/bin/sh
# Double-click to save or remove the USPTO API key used for patent look-ups.
cd "$(dirname "$0")" || exit 1
NODE=node
[ -x ./node/bin/node ] && NODE=./node/bin/node
echo "TaskForge IP - USPTO API key"
echo
echo "Get a free key at https://data.uspto.gov/ first."
echo "Your Mac will ask for it privately and keep it in your Keychain."
echo
printf "S = save a key, R = remove the saved key, Q = quit: "
read -r answer
case "$answer" in
  [Ss]*) $NODE tools/key.mjs set ;;
  [Rr]*) $NODE tools/key.mjs remove ;;
esac
printf "Press Return to close."; read -r _
