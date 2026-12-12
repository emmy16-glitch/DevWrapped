# DevWrapped 2026

**Your year. Your code. Your evolution.**

DevWrapped turns a developer's real GitHub activity into a colourful, interactive January–December journey. Connect GitHub or enter a public profile, watch the repositories and contribution history load, then explore the year through a reveal, a scrollable illustrated map, monthly chapters, repository details and a share studio.

## Architecture

This implementation keeps the repository's existing **Netlify Functions + Netlify Database** backend and builds the interactive React experience as a static Vite app. It deliberately does not migrate the production data layer to Next.js, Drizzle or a separate PostgreSQL service.

- React + TypeScript UI, bundled by Vite.
- Netlify Functions for GitHub OAuth, streamed report generation, public reports and social-preview metadata.
- Existing encrypted HTTP-only session approach, with GitHub OAuth requesting only `read:user`.
- Netlify Database stores only reports the account owner explicitly publishes.
- GitHub GraphQL supplies contribution calendar, public repository contributions and bounded public manifest evidence.
- Optional AI narrative is opt-in. Facts-only reports work with AI consent disabled or when the AI service is unavailable.

## User experience

1. Welcome screen: GitHub OAuth or public profile URL/username; the DevWrapped mascot is the avatar fallback.
2. Real analysis stages: repository discovery, contribution activity, public technology signals and journey preparation.
3. Grand reveal with opening curtains and confetti.
4. Annual overview with the real avatar, totals, highlights, featured projects and evidence-based archetype.
5. Interactive January–December illustrated map with scroll camera, parallax layers, clickable month markers and jump-to-month navigation.
6. Monthly chapters with contribution trends, project carousel, evidence-backed technology map, commit highlights and month navigation.
7. Repository detail modal with repository link, activity and technology evidence.
8. Share studio with five themes, three export formats, five card types, selectable statistics, PNG export, caption/link copy and social/device sharing.
9. Optional public interactive report. Publishing is explicit, visibility choices are enforced server-side, and the owner can unpublish.

The supplied screenshots are visual references, not page backgrounds. The UI is rebuilt from components and SVG scenery. Example names and numbers in mockups are never copied into real reports.

## Data and privacy rules

- The contribution calendar is the source for daily/monthly contribution totals, active days, streaks and weekly charts.
- Monthly repository counts come from dated GitHub `contributionsCollection` queries, not annual totals divided into months.
- Commit highlights are a bounded sample from default-branch histories of the three most active public repositories per month. They are not a complete commit archive.
- Technology signals come from current public languages and dependency/config manifests. They do not prove mastery or when a skill was learned.
- Stars are current repository totals, not stars earned during the year.
- Public-profile mode cannot see private repositories. OAuth uses only `read:user`; private repository details and source code are never collected or sent to AI.
- AI receives bounded public metadata and contribution aggregates only, and only when the user opts in. AI narrative is not treated as verified data.
- Publishing defaults to all visible categories but offers separate project, commit-message and technology-signal controls. Server-side redaction runs before database persistence.

## Environment variables

Configure these in Netlify (Functions scope) and locally in `.env` when using `netlify dev`:

| Variable | Required | Purpose |
|---|---:|---|
| `GITHUB_CLIENT_ID` | For OAuth | GitHub OAuth application client ID |
| `GITHUB_CLIENT_SECRET` | For OAuth | GitHub OAuth application secret |
| `SESSION_SECRET` | For OAuth | Random secret, at least 32 characters, used to encrypt the session cookie |
| `GITHUB_TOKEN` | Optional | Read-only token for public profile lookup without OAuth |
| `OPENAI_API_KEY` | Optional | OpenAI-compatible credential; Netlify AI Gateway may provide this automatically |
| `AI_MODEL` | Optional | Model available to the configured OpenAI-compatible endpoint |
| `PUBLIC_URL` | Optional | Canonical site origin for OAuth/social metadata; the incoming request origin is used otherwise |

Set the GitHub OAuth callback URL to `https://YOUR-SITE/api/auth/callback`. No `repo` scope is requested.

The Netlify Database must be provisioned and its migration applied before public publishing can work. Ordinary report generation does not require the database.

## Local development

```bash
npm install
npm run dev
```

For OAuth, database and Netlify Function testing, use:

```bash
npx netlify dev
```

## Verification

```bash
npm test
npm run typecheck
npm run build
# or all three:
npm run check
```

The unit tests cover annual analytics, chapter calculations, monthly story structure and fictional demo consistency. Live OAuth, GitHub quota behaviour, AI Gateway and Netlify Database require real deployment credentials and must be tested in the configured Netlify environment.
