# DevWrapped 2026

**Your year. Your code. Your evolution.**

DevWrapped turns a developer's real GitHub activity into an illustrated annual story: contribution analytics, a project universe, evidence-backed technology signals, an AI-generated builder-style recap, a living January–December journey, monthly chapters, repository details and shareable Wrapped cards.

## The approved experience

The product flow is:

1. Welcome and GitHub connection or public-profile lookup.
2. Live repository discovery and contribution analysis.
3. Animated grand reveal.
4. Personal Wrapped overview.
5. Interactive January–December journey map with scroll-linked parallax.
6. Twelve monthly chapters with projects, supported activity, technology evidence and dated commit highlights where GitHub exposes them.
7. Repository detail modal.
8. Share customization studio with live preview, PNG export and social sharing.
9. Optional public Wrapped page with owner-controlled unpublishing.

The fantasy world is a storytelling presentation, not a game. There are no XP, coins, rewards, quests, levels or competitive scores.

The repository includes the nine supplied PNG design references (images 01–07, 09 and 10). The separately supplied repository-modal reference was used with the written specification to implement the repository detail modal. The UI scene artwork is included as lightweight original SVGs in `public/art/`.

## Architecture: Next.js on Netlify

The ZIP's React/Next.js UI is retained as the actual application frontend. It is not flattened into screenshots or rewritten as a generic dashboard.

- **Frontend:** Next.js App Router, React client components and the supplied responsive CSS/motion system.
- **Hosting/runtime:** Netlify's automatically managed Next.js OpenNext adapter.
- **Backend APIs:** Netlify Functions under `netlify/functions/` for GitHub OAuth, report generation and public-report management.
- **Database:** Netlify Database (managed PostgreSQL) through `@netlify/database`.
- **Migrations:** committed SQL under `netlify/database/migrations/`; Netlify applies migrations during deploy.
- **GitHub data:** GitHub GraphQL API for annual contribution calendar/totals, public repositories, monthly contribution evidence and dated key commits.
- **AI:** OpenAI-compatible SDK from a server-side function, using Netlify AI Gateway credentials when configured.

Netlify supports the Next.js App Router, route handlers and response streaming through its automatically managed OpenNext adapter. The report progress stream is handled by a Netlify Function so Netlify's platform rate limit remains in place. Netlify Database is used directly for report publishing, shared-report retrieval and owner-only unpublishing.

## GitHub OAuth setup

Follow [the Netlify GitHub OAuth setup guide](docs/NETLIFY_GITHUB_OAUTH_SETUP.md) to register the GitHub OAuth App, configure the Netlify environment variables, redeploy, and verify account sync.

## Local setup

Requirements: Node.js 22+.

```bash
npm install
cp .env.example .env
npm test
npm run typecheck
npm run lint
npm run build
```

For local development with Netlify's runtime and local database support:

```bash
npx netlify login
npx netlify link
npm run dev
```

`npm run dev` runs `netlify dev`, which starts the Next.js app and Netlify Functions through the Netlify development environment. If you only need to work on the UI without the Netlify runtime, use `npm run dev:next`.

## Netlify setup

1. Connect this repository to a Netlify site. Netlify detects the Next.js app and configures its maintained OpenNext adapter automatically.
2. Provision Netlify Database for the site. The project includes `@netlify/database` and the migration `netlify/database/migrations/202612110001_create_wrapped_reports.sql`; Netlify provisions the managed PostgreSQL database and applies committed migrations during deploy.
3. Configure a GitHub OAuth App with callback URL `https://YOUR-SITE.netlify.app/api/auth/callback` (replace with the site's actual primary domain).
4. Add these environment variables to Netlify Functions/runtime:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
   - `SESSION_SECRET` (at least 32 random characters)
   - Optional `GITHUB_TOKEN` (restricted read-only token for public-profile lookup)
   - Optional `PUBLIC_URL` (canonical public origin, especially when using a custom domain)
   - Optional `AI_MODEL`
   - Optional `OPENAI_API_KEY` if using a direct OpenAI-compatible provider instead of Netlify AI Gateway
5. Enable Netlify AI Gateway if you want AI enrichment, or provide a direct OpenAI-compatible API key. Without AI credentials, factual statistics, monthly data and repository evidence still work; the app displays an AI-unavailable notice.
6. Deploy and verify OAuth, public-profile lookup, report generation, Netlify Database publishing, public report loading, social metadata and unpublishing.

**Do not add `DATABASE_URL` or run `drizzle-kit push` against Netlify Database.** The app uses `getDatabase()` from `@netlify/database`, and schema changes must be committed as migrations in `netlify/database/migrations/`.

## Environment variables

See `.env.example`. OAuth secrets, GitHub tokens and AI credentials remain server-side. Netlify Database selects the correct production or deploy-preview database branch automatically; no manual connection string is required in the hosted environment.

## Data correctness and privacy

- GitHub contribution totals and the contribution calendar can include aggregate private/internal activity if GitHub exposes it and the account setting permits it. Private repository details are never fetched or displayed.
- Public-profile mode uses only data available through the server's configured read-only token. It is not equivalent to OAuth and cannot access private account information.
- Monthly totals come from dated contribution-calendar entries. Monthly repository counts are requested separately from GitHub for each month; annual totals are never redistributed to invent monthly activity.
- Key commits are dated GitHub commit records sampled from the most active public repositories for each month and filtered to the connected user's GitHub author ID.
- GitHub API limits apply. The app requests bounded repository and commit samples and discloses coverage limitations.
- Current dependency manifests and primary languages are technology signals, not proof of mastery or the month a skill was learned.
- Current star counts are labelled as current, not historical.
- AI receives bounded contribution aggregates and public repository metadata only. It does not receive OAuth tokens, private repository details or source code.
- AI-generated descriptions are interpretation, not verified metrics. The app distinguishes factual GitHub evidence from generated narrative.
- Publishing is explicit and opt-in. The public visibility choices are applied before data is stored. The owner can unpublish at any time.
- The demo uses fictional data and is labelled as fictional throughout.

## Migration verification

The migration was committed on `migration/netlify-nextjs-ui` in [commit c561ad4](https://github.com/emmy16-glitch/DevWrapped/commit/c561ad4fcab8b06d4556110e3c18ea895cfa4671).

The GitHub Actions migration run completed successfully:
- 19 automated tests passed.
- TypeScript typecheck passed.
- ESLint passed with zero errors (three non-blocking unused-directive warnings remain).
- Next.js production build completed successfully.

This confirms the source builds; it is **not** a claim that the site has already been deployed or that live GitHub OAuth, Netlify Database and AI Gateway have been configured. Those integrations must be verified on a Netlify deploy preview.

## Verification

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Automated tests cover annual aggregation, streaks, project categorisation, skill evidence, monthly calculations, chapter states, story slides and public-report redaction. Live GitHub OAuth, GitHub rate limits, Netlify Database and AI Gateway require the corresponding Netlify/GitHub credentials and must be checked on a deploy preview.
