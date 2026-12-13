#!/bin/bash
# One-command resume when GitHub egress works again. Token read from existing file, never printed.
set -e
cd "$(dirname "$0")"
TOKEN="$(cat ~/workspace/flutter-dev/.ghtok)"
# create public repo (ignore error if it already exists)
curl -s --max-time 60 -X POST -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  https://api.github.com/user/repos \
  -d '{"name":"screaming-snofy","description":"Screaming Snofy — 100% free SEO crawler Chrome extension. No paid options, unlimited crawl, broken link checker, meta audit, CSV export.","private":false}' >/dev/null || true
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:${TOKEN}@github.com/dilmohammadsagor92/screaming-snofy.git"
git branch -M main
git push -u origin main
git remote set-url origin https://github.com/dilmohammadsagor92/screaming-snofy.git
# set topics
curl -s --max-time 60 -X PUT -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/dilmohammadsagor92/screaming-snofy/topics \
  -d '{"names":["seo","seo-tools","crawler","chrome-extension","screaming-frog-alternative","broken-link-checker","technical-seo"]}' >/dev/null || true
echo "Pushed: https://github.com/dilmohammadsagor92/screaming-snofy"
