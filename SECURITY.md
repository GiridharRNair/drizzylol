# Security Policy

## Supported versions

Only the live site at [drizzy.lol](https://drizzy.lol), built from the `main` branch, is supported. There are no releases or older versions to patch.

## Reporting a vulnerability

Please report security issues privately. **Do not open a public GitHub issue.**

Email [hello@drizzy.lol](mailto:hello@drizzy.lol) with "Security" in the subject line and include:

- What the issue is and what an attacker could do with it
- Steps to reproduce it, or a proof of concept
- The affected URL, file, or part of the site
- Your name or handle, if you would like credit

## What to expect

- **Within 3 days:** a reply confirming the report was received.
- **Within 7 days:** an assessment of the issue and a plan to fix it, or an explanation if it is not considered a vulnerability.
- **After the fix:** a note when it is live. With your permission, you will be credited in the fix's commit or release notes.

Please give the issue time to be fixed before sharing it publicly.

## Scope

**In scope:**

- The code in this repository
- The site at drizzy.lol
- Files served from media.drizzy.lol
- The GitHub Actions workflow that builds and deploys the site

Examples of what to report: cross-site scripting (XSS), injection through track data, a way to change what the site serves, leaked secrets, or a weakness in the deploy workflow.

**Out of scope:**

- Bugs in services the site relies on, such as GitHub Pages, Cloudflare, Google Forms, or Discord. Report these to the provider.
- Denial of service, load testing, or high-volume automated requests
- Social engineering or phishing
- Missing security headers that GitHub Pages does not allow the site to set
- Issues that require a compromised device or browser

## Testing rules

When looking for issues:

- Only test against your own browser session. Do not access or change anyone else's data.
- Do not disrupt the site or degrade it for other visitors.
- Do not attempt to download the audio library in bulk.
- Stop and report as soon as you have confirmed an issue.

Reports made in good faith under these rules are welcome, and no action will be taken against you for them.

## How the site is built

The site is a static export: plain HTML, CSS, and JavaScript served by GitHub Pages, with no server, database, user accounts, or login. Most common web vulnerabilities do not apply, but issues in the browser code, the build process, or the media host still matter.
