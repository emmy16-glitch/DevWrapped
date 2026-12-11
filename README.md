# DevWrapped 2026

**Your year. Your code. Your evolution.**

DevWrapped turns a developer's GitHub activity into an interactive annual story: contribution analytics, a project universe, evidence-backed technology signals, an AI-generated builder-style recap, and shareable cards with a public report link.

## AI implementation instructions — start here

If you are an AI coding agent working on the next major DevWrapped implementation, do not begin by guessing from the screenshots or immediately changing code.

1. Read the root [`AGENTS.md`](AGENTS.md). It contains mandatory instructions for coding agents.
2. Read the complete [DevWrapped 2026 Master Product & Implementation Brief](docs/DEVWRAPPED_IMPLEMENTATION_MASTER_PLAN.md). This is the main product, design, interaction, data, security and acceptance specification.
3. Read [Approved Design References](docs/design-references/README.md) and inspect every available original image in `docs/design-references/` individually.
4. Inspect the current source code, backend, GitHub integration, tests and setup instructions.
5. Implement the complete experience in the existing application, preserve working functionality, run tests/build and report the actual results.

**Visual reference commit:** [b269f223c3f14715a380f419f48bc0028c253b6d](https://github.com/emmy16-glitch/DevWrapped/commit/b269f223c3f14715a380f419f48bc0028c253b6d)

Do not stop after writing a plan. The master brief requires implementation and verification.

## Product experience

- GitHub OAuth sign-in with a short-lived, encrypted, HTTP-only session cookie.
- 2026 contribution calendar and totals for commits, pull requests, issues, and reviews.
- Public project discovery across repositories created in 2026 and repositories with visible contribution activity.
- Repository categorisation using public descriptions, topics, languages, and current public dependency/config manifests.
- Skill signals linked to the repositories that support them. These signals are not proof of mastery or dates of learning.
- AI-generated project summaries, builder-style archetype, story chapters, and a suggested 2027 roadmap.
- Eight interactive, swipeable and keyboard-navigable story chapters.
- Filterable project universe and selectable skill evidence.
- Share studio with square, story, and landscape PNG formats, four themes, and summary/skills/projects card types.
- X, LinkedIn, WhatsApp, Facebook, clipboard, and supported native-device sharing.
- Opt-in public report publishing at `/wrapped/:id`; visitors can explore the full report without signing in.
- Public reports can be unpublished by their owner.
- Report generation is rate-limited to six requests per visitor IP/domain per minute to protect AI usage.

The next implementation phase is specified in [the master brief](docs/DEVWRAPPED_IMPLEMENTATION_MASTER_PLAN.md). The illustrated fantasy journey is a storytelling presentation, not a game: no rewards, XP, coins, quests or competitive score mechanics.

## Local setup

Requirements: Node.js 22+.

```bash
npm install
cp .env.example .env
npm test
npm run build
npm run dev
```

`npm run dev` uses Netlify Dev so the Functions and local database runtime are available. Link the local folder to your Netlify site first with `netlify link`.

## Netlify setup

1. Create a Netlify site connected to this repository.
2. Provision Netlify Database. The committed migration in `netlify/database/migrations/` creates the `wrapped_reports` table and index.
3. Enable Netlify AI Gateway. Its supported provider SDKs receive credentials and base URLs automatically in Netlify Functions; do not put provider secrets in browser code.
4. Create a GitHub OAuth App. Set its callback URL to `https://YOUR-SITE.netlify.app/api/auth/callback`.
5. Add `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and a cryptographically random `SESSION_SECRET` of at least 32 characters to Netlify Function environment variables.
6. Optionally set a restricted read-only `GITHUB_TOKEN` to allow public username lookup without OAuth. Keep this token server-side.
7. Deploy once. Netlify AI Gateway credentials are injected into compute at runtime after the first production deploy. Netlify Database provisions from the installed `@netlify/database` package and applies committed migrations during deploy.
8. Test OAuth, contribution coverage, AI enrichment, report publishing, public report loading, unpublishing, social metadata, and desktop/mobile layouts.

Netlify Database and AI Gateway availability/usage depend on the site's Netlify plan and credits. Check the current Netlify billing and feature availability before production use.

## Architecture

- **Frontend:** static responsive HTML, CSS, and browser ES modules in `public/`.
- **Backend:** Netlify Functions in `netlify/functions/`.
- **GitHub data:** GitHub GraphQL API for contribution calendars, contribution totals, repositories, and public repository metadata.
- **AI:** OpenAI SDK from a Netlify Function, routed through Netlify AI Gateway using Netlify-injected `OPENAI_API_KEY` and `OPENAI_BASE_URL`.
- **Persistence:** Netlify Database (PostgreSQL) for opt-in public Wrapped reports.

OAuth tokens are sealed using AES-256-GCM and stored in an HTTP-only cookie. Tokens are never sent to the AI model. The AI receives aggregate contribution counts and bounded public repository metadata; it does not receive private repository details or repository source code. Public reports are only created when the owner explicitly publishes them.

## Data coverage and honesty

- GitHub exposes contribution totals and a contribution calendar. Aggregate counts/calendar can include private or internal contributions when the user has enabled GitHub's private contribution counts; private repository details are not fetched or displayed.
- The app requests up to 100 repositories per contribution type and up to 100 owned public repositories created in 2026. The coverage note states per-type caps and flags when the owned repository list is truncated.
- Current public manifests are sampled from up to 24 repositories. This is a snapshot of current dependencies/configuration, not a historical record of when a skill was learned.
- A detected technology is an evidence signal, not a claim of proficiency or mastery.
- GitHub activity cannot represent work done outside GitHub, and contribution counts do not prove that someone authored an entire project.
- The sample report is fictional and is labelled as such throughout the experience.

## Open-source inspirations

- [Middleware Unwrapped](https://github.com/middlewarehq/unwrapped) — annual analytics.
- [DeepSpace GitHub Wrapped](https://github.com/deepdotspace/githubwrapped) — visual narrative.
- [Remotion GitHub Unwrapped](https://github.com/remotion-dev/github-unwrapped) — recap media concepts.
- [GitHub README Stats](https://github.com/anuraghazra/github-readme-stats) — statistics cards.
- [GitHub Skills Tracker](https://github.com/moriah-adams/github-skills-tracker) — evidence-based skill concept.
- [GitHub Developer Profiler](https://github.com/vpoluyaktov/github_developer_profiler) — developer profiling.

The DevWrapped implementation is independently written. These projects informed the product direction; no third-party source files have been copied. If code is reused later, verify its exact licence and preserve all required notices.

## Verification

```bash
npm test
npm run build
```

The automated tests cover annual aggregation, streak calculation, skill evidence, project categorisation, empty reports, story generation, and the Netlify Database migration shape. Browser end-to-end checks and live OAuth/AI/Database integration must be performed after Netlify environment setup.
