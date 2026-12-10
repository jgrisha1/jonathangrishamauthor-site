# jonathangrishamauthor.com

Cloudflare Workers site with form handler and Amazon PA API auto-sync.

## Repository and deployment

- **Active repo:** `jgrisha1/jonathangrishamauthor-site` (public). This is the only repo that should deploy the live site.
- **Old repo:** `jgrisha1/jonathangrishamauthor` (private) is the original setup copy. Do not push to it; archive it on GitHub so it can never overwrite the live site.
- **Production branch:** `main`.
- **Deploy:** every push to `main` runs `.github/workflows/deploy.yml`, which validates the HTML and catalog (`scripts/validate-site.js`), then runs `npx wrangler@4 deploy` to the `jonathangrishamauthor` Cloudflare Worker.
- **Making a change:** edit files on GitHub (or upload replacements) and commit to `main`. The site updates in a couple of minutes. Check the Actions tab if it does not.

## GitHub Actions secrets

Go to https://github.com/jgrisha1/jonathangrishamauthor-site/settings/secrets/actions/new
and add these four secrets (needed for the nightly Amazon book sync):

| Secret name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | *(store as a GitHub Actions secret only: never commit the value)* |
| `AMAZON_ACCESS_KEY` | *(get from PA API when approved)* |
| `AMAZON_SECRET_KEY` | *(get from PA API when approved)* |
| `AMAZON_PARTNER_TAG` | `220500b-20` |

## Cloudflare Worker: secrets already set

All 7 Worker secrets are live in Cloudflare:
- `TURNSTILE_SECRET`: Turnstile spam protection
- `TO_EMAIL`: jonathan.grisham1990@gmail.com
- `FROM_EMAIL`: forms@jonathangrishamauthor.com
- `EMAIL_PROVIDER`: ses
- `AWS_ACCESS_KEY_ID`: IAM key for SES
- `AWS_SECRET_ACCESS_KEY`: IAM secret for SES
- `AWS_REGION`: us-east-1

## AWS SES

SES sending is verified and live. Contact form delivery to Gmail was confirmed in production.

## Amazon PA API

Apply at https://affiliate-program.amazon.com/assoc_credentials/home
(requires 3+ qualifying sales on your Associates account `220500b-20`).
Once approved, add the keys as GitHub secrets above.
