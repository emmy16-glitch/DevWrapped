# Configure GitHub sign-in for DevWrapped on Netlify

The GitHub sign-in flow is implemented in `netlify/functions/auth.js`. The deployed site displays “GitHub sign-in is not configured” until the OAuth app credentials and session secret are added to the Netlify site's runtime environment.

## 1. Create a GitHub OAuth App

While signed in to the GitHub account that owns the app:

1. Open **GitHub → Settings → Developer settings → OAuth Apps**.
2. Select **New OAuth App**.
3. Set the application name to `DevWrapped 2026`.
4. Set **Homepage URL** to the primary Netlify site URL, for example `https://YOUR-SITE.netlify.app`.
5. Set **Authorization callback URL** to `https://YOUR-SITE.netlify.app/api/auth/callback`.
6. Register the app, copy its **Client ID**, and generate a **Client secret**.

Replace `YOUR-SITE` with the exact primary hostname shown in Netlify. Do not use a deploy-specific preview hostname for the production OAuth callback.

The current OAuth implementation requests only the `read:user` scope. It can read the connected user's profile/avatar and public GitHub activity/repository metadata. It does **not** request access to private repository contents. Do not broaden the OAuth scope without a separate product/privacy decision and clear user consent.

## 2. Add environment variables in Netlify

Open the DevWrapped site in Netlify:

**Site configuration → Environment variables → Add a variable**

Add these variables for the **Production** deploy context (and Deploy Preview too only if you intend to test OAuth on previews):

| Variable | Value |
|---|---|
| `GITHUB_CLIENT_ID` | Client ID from the GitHub OAuth App |
| `GITHUB_CLIENT_SECRET` | Client secret from the GitHub OAuth App |
| `SESSION_SECRET` | A cryptographically random value of at least 32 characters |
| `PUBLIC_URL` | The canonical site origin, e.g. `https://YOUR-SITE.netlify.app` |

Optional:

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Server-side read-only token for public-profile URL lookup when the visitor has not connected with OAuth. Keep it server-only. |
| `OPENAI_API_KEY` | Direct AI provider key if Netlify AI Gateway is not providing credentials. |
| `AI_MODEL` | Optional model override. |

Do not prefix secrets with `NEXT_PUBLIC_`. Never put GitHub client secrets, session secrets, or tokens in client-side code or commit them to the repository.

To generate a session secret locally, use a secure password manager or run:

```bash
openssl rand -base64 48
```

Copy the result directly into Netlify. Do not paste it into a chat or commit it.

## 3. Redeploy

After saving the variables:

1. Open **Deploys** for the DevWrapped site.
2. Trigger **Clear cache and deploy site** (or deploy the latest commit).
3. Wait for the Production deploy to become **Published**.

The OAuth callback must exactly match the GitHub OAuth App callback URL, including HTTPS and the `/api/auth/callback` path.

## 4. Test the complete flow

1. Open the primary Netlify site in a private/incognito browser window.
2. Click **Connect GitHub**.
3. Approve the GitHub OAuth request.
4. Confirm DevWrapped returns to the welcome screen and displays the connected username and GitHub avatar.
5. Tick the AI-analysis consent box and select **Start my 2026 Wrapped**.
6. Confirm the analysis screen discovers repositories and contribution activity, then produces the reveal and monthly journey.
7. Test disconnect, reconnect, and a second GitHub account.

The report is generated only after the visitor explicitly consents and starts the analysis. OAuth connection alone does not automatically send contribution data to AI.

## Data coverage and privacy

- OAuth currently uses `read:user`, not the broad `repo` scope.
- Repository details collected by the current report query are public repositories. Contribution totals/calendar may include aggregate private/internal activity only where GitHub makes those aggregate figures available to the account.
- Private repository names, descriptions, code and dependency manifests are not collected or sent to AI.
- Public profile URL lookup requires a server-side `GITHUB_TOKEN`; it cannot access private account data.
- The GitHub token is sealed into an encrypted, HTTP-only, Secure (on HTTPS), SameSite=Lax session cookie. It is not returned to the browser JavaScript or sent to the AI provider.
- AI enrichment is optional. If AI credentials are absent, factual GitHub analytics can still be produced and the UI should explain that AI narrative is unavailable.

## Troubleshooting

- **“GitHub sign-in is not configured”**: one or more of `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, or `SESSION_SECRET` is missing from the Production environment. Save them and redeploy.
- **GitHub says redirect_uri mismatch**: the OAuth App callback URL and `PUBLIC_URL` do not match the deployed site's canonical hostname and `/api/auth/callback` path.
- **Returns with a generic sign-in error**: check the Netlify Function logs for the `auth` function. Verify the Client ID/secret pair and callback URL.
- **Connected profile is shown but report generation fails**: inspect the `report` function logs and GitHub API quota/GraphQL response.
- **Public profile lookup says a token is missing**: add a server-side read-only `GITHUB_TOKEN` or use Connect GitHub instead.

## Mobile map layout fixes

The journey map uses a decorative parallax foreground layer. It must remain below the interactive month-node layer. The mobile map also reserves enough scroll runway for January to move above the fixed bottom action dock and respects the device safe-area inset. Keep these layering and safe-area rules when adjusting the map.
