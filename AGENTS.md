# Instructions for AI coding agents — DevWrapped

Before changing code in this repository, you MUST read:

1. [The DevWrapped 2026 Master Product & Implementation Brief](docs/DEVWRAPPED_IMPLEMENTATION_MASTER_PLAN.md) — this is the main implementation specification and source of truth.
2. [The approved design-reference index](docs/design-references/README.md).
3. Every available original image in `docs/design-references/`, individually and at readable resolution. The images are not optional inspiration; they are the approved visual direction.
4. The root [README](README.md), package scripts, existing frontend, backend, analytics, GitHub integration, authentication/session code, database migrations and tests.

## Mandatory reference commit

The uploaded reference set is anchored by:

https://github.com/emmy16-glitch/DevWrapped/commit/b269f223c3f14715a380f419f48bc0028c253b6d

Open and inspect the actual PNG files. Do not rely on filenames or descriptions alone. If image previews fail, retrieve the raw images from GitHub. The repository currently tracks reference images 01–07, 09 and 10. The separately supplied repository-modal reference was inspected during migration; its interaction and visual language are implemented in `RepoModal.tsx`. Do not claim that image 08 is tracked in the repository.

## Required working behaviour

- First understand the current codebase and existing working functionality.
- Then form an implementation plan and proceed with implementation; do not stop after presenting the plan.
- Build on the existing application. Do not replace working authentication, GitHub analytics, AI, database, publishing or sharing systems without a justified technical reason.
- Follow the master brief for the full welcome → GitHub discovery → reveal → overview → twelve-month journey → monthly chapters → repository modal → share studio → public Wrapped flow.
- The fantasy/adventure visual style is a presentation device, not a game: do not add rewards, XP, coins, quests, competitive scores or grind mechanics.
- All displayed GitHub statistics and historical claims must be supported by real retrieved data. Never copy illustrative values from the reference images into live reports.
- Preserve privacy, OAuth/session security, server-side secrets, explicit AI consent, opt-in public publishing and accurate coverage disclosures.
- Every visible control must work. No dead buttons or decorative controls pretending to be functional.
- Make mobile a first-class target; preserve natural scrolling, keyboard accessibility and reduced-motion support.
- Run the repository tests and build, test all feasible interactions, fix regressions, and report any external integration that could not be exercised.

## Completion

Commit the implementation with clear messages. In the final report, state what changed, what was tested, actual test results, any remaining blockers and the relevant commit(s).

**Do not begin implementation until you have read the master brief and inspected every available design-reference image.**


## Platform architecture

The production target is Next.js App Router on Netlify, with API endpoints implemented as Netlify Functions and persistence through `@netlify/database`. Keep database schema changes as committed SQL migrations under `netlify/database/migrations/`. Do not introduce an external `DATABASE_URL` or run `drizzle-kit push` against Netlify Database.
