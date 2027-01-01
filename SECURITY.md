# Security policy

## What is in scope

This repository builds a static website: HTML, CSS, a small amount of JavaScript for search, and data files.
There is no server-side code, no login, no database and no user data. Reports that matter most here:

- a way to run script in a visitor's browser on https://opensourcealternative.xyz (for example through data
  that the pages render unescaped);
- a weakness in the build or deploy workflows (`.github/workflows/`) that could let someone publish to the
  site or obtain a token without a reviewed merge to `main`;
- a compromised or malicious dependency.

Only the `main` branch and the live site are supported. There are no released versions to patch.

## How to report

Please report privately through GitHub: open the repository's **Security** tab and choose
**Report a vulnerability**. Only the maintainers can see the report.

If that button is not available, open an ordinary issue that says you have a security report and asks for a
private channel. Do not put the details in the issue.

Please do not test against the live site in a way that affects other visitors; a proof of concept against a
local build (`npm ci && npm run build && npm run preview`) is enough.

## What to expect

This is a small volunteer project, so there is no guaranteed response time. We will acknowledge the report,
tell you whether we consider it a vulnerability, and credit you in the fix if you would like that.
