# Recruitment portal website

This is the static frontend. It can be hosted on GitHub Pages.

## Setup

1. Upload the contents of this `website` folder to the root of a GitHub repository (or configure Pages to publish this folder).
2. Open `config.js`.
3. Replace `https://REPLACE-WITH-YOUR-API-HOST` with the public HTTPS address of your API. Do not include a trailing slash.
4. In the backend `.env`, set `ALLOWED_ORIGINS` to the exact GitHub Pages origin, for example `https://yourname.github.io`. If using a project site, the origin is still the same host origin; do not add a path.
5. Enable GitHub Pages for the repository and open the published URL.

The website contains no database, applicant records, passwords, API secret, or uploaded photographs. It only calls the configured API.

## Important notes

- The site is an independent Roblox community portal, not an official government or U.S. Army recruiting website.
- This build intentionally does not collect face photographs, identity documents, or camera images. Use a privacy-preserving verification process that does not require storing sensitive images of applicants.
- Do not add API secrets or private data to this repository.
- For cross-site authentication the API uses a secure cookie with `SameSite=None`. Some browsers restrict third-party cookies; test the login flow on the browsers your users will use. If blocked, use a same-site domain/proxy architecture rather than weakening cookie security.
