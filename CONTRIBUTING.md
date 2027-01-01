# Contributing

Add an app or fix a fact. Merged changes are published to https://opensourcealternative.xyz automatically.

## Add an app
1. Fork this repository.
2. Copy `src/data/apps/EXAMPLE.yaml.txt` to `src/data/apps/<app-name>.yaml` (lowercase, hyphens).
3. Fill it in. One file per app.
4. Optional: check it locally with `npm ci && npm run build` (Node 24).
5. Open a pull request.

A new category also needs an entry in `clusters` (`src/content.config.ts`) and `CLUSTER_LABEL` (`src/site.ts`).

## Rules
- Every claim links a source (the project's own licence, docs, pricing or release page) and the date you read it. If you could not confirm something, write `not checked`.
- Write in your own words. Do not copy text from the project or from other directories.
- Say in the pull request if you work for or maintain the app. That is welcome.
- Listing is free. No payment, link or badge changes a fact, an order or a verdict.
- A maintainer may edit or decline a submission.

## Licensing
By contributing you agree that your code is released under the MIT licence and your data (`src/data`) under CC BY 4.0.
