#!/bin/sh
# Builds the "Node.js included" downloads from an unpacked TaskForge folder.
#   sh tools/bundle-node.sh <TaskForge folder> <name> [platform ...]
# Platforms: windows-x64 macos-arm64 macos-x64 linux-x64 (default: all).
#
# Each download is the same TaskForge folder plus a "node" folder holding
# the official Node.js program and its licence, nothing else (no npm). The
# Node.js file is fetched from nodejs.org and checked against the SHA-256
# list nodejs.org publishes for that release; the build stops on any
# mismatch. The launchers use node/ when it is there, and fall back to an
# installed Node.js otherwise.
set -eu
src=$1; name=$2; shift 2
platforms=${*:-windows-x64 macos-arm64 macos-x64 linux-x64}
line=${NODE_LINE:-latest-v24.x}
base=https://nodejs.org/dist/$line
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
curl -fsSL "$base/SHASUMS256.txt" -o "$work/SHASUMS256.txt"
version=$(sed -n 's/.*node-\(v[0-9.]*\)-linux-x64\.tar\.xz$/\1/p' "$work/SHASUMS256.txt")
[ -n "$version" ] || { echo "Could not read the Node.js version"; exit 1; }
echo "Node.js $version"
for p in $platforms; do
  case $p in
    windows-x64) file=node-$version-win-x64.zip ;;
    macos-arm64) file=node-$version-darwin-arm64.tar.gz ;;
    macos-x64) file=node-$version-darwin-x64.tar.gz ;;
    linux-x64) file=node-$version-linux-x64.tar.xz ;;
    *) echo "Unknown platform $p"; exit 1 ;;
  esac
  curl -fsSL "$base/$file" -o "$work/$file"
  expected=$(grep "  $file\$" "$work/SHASUMS256.txt" | cut -d' ' -f1)
  actual=$(sha256sum "$work/$file" | cut -d' ' -f1)
  [ -n "$expected" ] && [ "$expected" = "$actual" ] || { echo "Checksum mismatch for $file"; exit 1; }
  out=$work/$p/$name
  mkdir -p "$out"
  cp -R "$src"/. "$out"
  mkdir -p "$out/node"
  case $file in
    *.zip)
      unzip -q "$work/$file" -d "$work/x-$p"
      cp "$work/x-$p/node-$version-win-x64/node.exe" "$out/node/"
      cp "$work/x-$p/node-$version-win-x64/LICENSE" "$out/node/LICENSE.txt" ;;
    *)
      mkdir -p "$work/x-$p" && tar -xf "$work/$file" -C "$work/x-$p"
      dir=$work/x-$p/${file%.tar.*}
      mkdir -p "$out/node/bin"
      cp "$dir/bin/node" "$out/node/bin/node" && chmod 755 "$out/node/bin/node"
      cp "$dir/LICENSE" "$out/node/LICENSE" ;;
  esac
  printf 'This folder holds Node.js %s, the official build from nodejs.org,\nunchanged. TaskForge uses it so you do not need to install Node.js.\nIts licence is in the LICENSE file next to it.\n' "$version" > "$out/node/README.txt"
  (cd "$work/$p" && zip -qr -X "$OLDPWD/$name-$p.zip" "$name")
  sha256sum "$name-$p.zip" > "$name-$p.zip.sha256"
  echo "Built $name-$p.zip"
done
