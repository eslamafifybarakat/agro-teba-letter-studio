#!/usr/bin/env bash
# Builds the site and pushes it to the `hostinger` branch, which the server pulls.
# Then, on the server: ~/deploy/agro-deploy.sh letter
set -Eeuo pipefail
cd "$(dirname "$0")/../.."
npm run -s build
SHA=$(git rev-parse --short HEAD); OUT=$(mktemp -d); URL=$(git remote get-url origin)
mkdir "$OUT/site"; cp -a dist/. "$OUT/site/"; cp tools/release/.htaccess tools/release/translate.php "$OUT/site/"
# Vercel must not try to build this branch.
echo '{ "git": { "deploymentEnabled": false } }' > "$OUT/vercel.json"
cd "$OUT"
git init -q -b hostinger; git add -A -f; git commit -q -m "build from $SHA"
git push -f "$URL" hostinger 2>&1 | tail -1
rm -rf "$OUT"
