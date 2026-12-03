#!/usr/bin/env bash
set -euo pipefail
npm test
npm run build
npx --no-install esbuild server/mathWorker.ts --bundle --platform=node --format=cjs --outfile=server/mathWorker.bundle.cjs
npx --no-install esbuild server/vercelApp.ts --bundle --platform=node --format=esm --packages=external --outfile=server/vercelApp.bundle.mjs
