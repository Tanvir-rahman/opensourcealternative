# Contributing

Add an app or fix a fact. Merged changes are published to https://opensourcealternative.xyz automatically.

## Add an app in the browser
Fill in the form at https://opensourcealternative.xyz/contribute/. It writes the data file and opens it on GitHub, where
"Propose changes" turns it into a pull request. Nothing to install.

To fix a fact, open the app's file in `src/data/apps` on GitHub and press the pencil icon.

## Add an app by hand
1. Fork this repository.
2. Copy `src/data/apps/EXAMPLE.yaml.txt` to `src/data/apps/<app-name>.yaml` (lowercase, hyphens).
3. Fill it in. One file per app.
4. Optional: run `npm ci && npm run readme` (Node 24) to add the app to the table in README.md. A maintainer does it otherwise.
5. Optional: run the same checks as CI with `npm run check && npm test && npm run build`.
6. Open a pull request.

## What happens to a pull request
- The checks run automatically. On your first pull request, a maintainer has to start them.
- `main` is protected, so a pull request can be merged only after the checks pass. A failing check names the file and the rule;
  push a fix to the same branch and it runs again.
- A maintainer opens your sources and may ask for changes. Once merged, the change is live within minutes.

## Add a category
A new category needs an entry in `clusters` and `CLUSTER_LABEL` (both in `src/site.ts`).

## Add a comparison
Create `src/data/compare/<a>-vs-<b>.yaml` with `a`, `b` (app file names), `verdict`, `pick_a_if`,
`pick_b_if` and `updated`. Write the verdict only from facts already sourced in the two app files.

## Rules
- Every claim links an https source (the project's own licence, docs, pricing or release page) and the date you read it. If you could not confirm something, write `not checked`.
- Write in your own words. Do not copy text from the project or from other directories.
- Say in the pull request if you work for or maintain the app. That is welcome.
- Listing is free. No payment, link or badge changes a fact, an order or a verdict.
- A maintainer may edit or decline a submission.

## Licensing
By contributing you agree that your code is released under the MIT licence and your data (`src/data`) under CC BY 4.0.
