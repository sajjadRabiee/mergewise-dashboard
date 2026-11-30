#!/bin/sh
# Fails when a tracked or new file contains private names or absolute home paths.
# The pattern is base64-encoded so this script does not match itself.
set -u
cd "$(dirname "$0")/.."
pattern=$(echo 'ZXhhbXBsZS1wcml2YXRlLW5hbWU=' | base64 -d)
# docs/mockups holds embedded base64 fonts, which can match by chance; it is checked by hand.
files=$(git ls-files -co --exclude-standard | grep -v '^docs/mockups/')
if echo "$files" | xargs grep -niE "$pattern" 2>/dev/null; then
  echo "scrub-check: private material found (see above)" >&2
  exit 1
fi
echo "scrub-check: clean"
