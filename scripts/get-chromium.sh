#!/usr/bin/env bash
# One-time: unpack a headless Chromium from npm (works in sandboxes without access to Chrome CDNs).
set -e
mkdir -p /tmp/chr && cd /tmp/chr
[ -f package.json ] || npm init -y >/dev/null 2>&1
npm i @sparticuz/chromium@latest --no-audit --no-fund >/dev/null 2>&1
node -e 'import("@sparticuz/chromium").then(async m=>{console.log(await m.default.executablePath())})'
echo 'export CHROME=/tmp/chromium   # then run scripts/preview.py'
