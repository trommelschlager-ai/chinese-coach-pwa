#!/usr/bin/env bash
set -euo pipefail
out="${1:-assets/panda-tone-local-asr}"
mkdir -p "$out"
out="$(realpath "$out")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
npm pack vosk-browser@0.0.8 --silent
tar -xzf vosk-browser-0.0.8.tgz
cp package/dist/vosk.js "$out/vosk.js"
curl --fail --location --retry 3 --max-time 180 https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip -o model.zip
unzip -q model.zip
tar -czf "$out/model.tar.gz" vosk-model-small-cn-0.22
sha256sum "$out/vosk.js" "$out/model.tar.gz"
