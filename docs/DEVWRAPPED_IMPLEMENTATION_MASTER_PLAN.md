# DevWrapped 2026 — Master Product & Implementation Brief

> **This is the single source of truth for the next implementation phase.** Read this document together with the root `AGENTS.md`, the complete `docs/design-references/` folder, and the existing application code before making changes. Then implement the product in this repository. Do not stop after writing a plan.

**Repository:** https://github.com/emmy16-glitch/DevWrapped  
**Approved visual-reference commit:** https://github.com/emmy16-glitch/DevWrapped/commit/b269f223c3f14715a380f419f48bc0028c253b6d  
**Reference directory:** `docs/design-references/`

---

## 1. Product vision

DevWrapped 2026 turns a developer's real GitHub activity into a beautiful, personal, interactive journey through their year.

The experience begins with GitHub connection or public-profile lookup, discovers and analyses available repositories and contribution data, builds anticipation through a short analysis sequence, reveals the finished Wrapped, and invites the developer to travel through an illustrated January–December world. Each month opens a rich chapter about the work, projects, technologies and activity that can actually be supported by GitHub data.

The final experience should feel like a premium, colourful, beautifully illustrated adventure-world presentation combined with the clarity and shareability of Spotify Wrapped.

**The fantasy-world aesthetic is a visual storytelling device, not a game.** There are no rewards, coins, XP, score systems, quests, levels to grind, competitive rankings, or forced achievements. Do not add game reward mechanics. The journey is about the developer's real work and progress.

The most important product qualities are:

1. Beautiful, distinctive visual design that follows the supplied references closely.
2. A genuinely interactive, scrollable January–December journey.
3. Meaningful monthly chapters driven by real data.
4. Delightful but purposeful motion throughout the experience.
5. Functional repository details, customization and social sharing.
6. Honest data, privacy and clear limitations.
7. Excellent mobile usability and performance.

This is not a generic analytics dashboard and must not become one.

## 2. Mandatory reading and visual inspection

### 2.1 Read these sources first

1. Root `AGENTS.md`.
2. This complete document.
3. `docs/design-references/README.md`.
4. Every image in `docs/design-references/`.
5. Root `README.md`.
6. `package.json`.
7. Existing Next.js pages and React components in `src/app/` and `src/components/`.
8. Analytics, monthly GitHub data, session, redaction and AI code in `lib/`.
9. All Netlify Functions and SQL database migrations.
10. Existing tests and CI workflow.

Do not rely on an old conversation summary or on image filenames alone. Inspect the current repository state and the actual files.

### 2.2 Open every design image individually

The complete approved reference set now contains these ten original PNGs (all are included in `docs/design-references/`):

- `01-public-wrapped-summary.png`
- `02-grand-reveal-curtain-opening.png`
- `03-share-customization-studio.png`
- `04-welcome-github-connection.png`
- `05-github-analysis-and-repository-discovery.png`
- `06-interactive-january-december-journey-map.png`
- `07-month-chapter-april-builder-phase.png`
- `08-repository-details-pooltrace-modal.png`
- `09-scrolling-parallax-journey-map.png`
- `10-month-chapter-september-momentum-phase.png`

Open each original image at readable resolution. Inspect the composition, exact visual hierarchy, colour palette, illustration style, layout, typography, card treatments, controls, environmental details and interaction implications. Do not merely read the README descriptions.

The repository tracks images 01–07, 09 and 10. The separately supplied repository-detail modal reference was inspected during migration; implement and maintain its behavior as specified below without claiming that the image file is tracked in the repository.

If a preview fails, retrieve the exact raw image from GitHub and inspect it another way. If an asset genuinely cannot be accessed, record that limitation accurately.

### 2.3 Required design understanding before implementation

Build a mental and written screen map covering:

- Welcome and connection.
- Repository discovery and analysis.
- Grand reveal.
- Wrapped overview.
- Full-year journey map.
- Monthly chapter.
- Repository detail modal.
- Share customization studio.
- Public shared Wrapped.

Understand how users move between all of these screens and how the selected account, year, month, repository and theme are preserved.

Do not stop after producing a design audit. Once the audit is complete, implement the experience.

## 3. Existing application — preserve and improve

The current application is implemented as a Next.js App Router experience deployed through Netlify's automatically managed OpenNext adapter. The ZIP's React/Next.js screens and motion system are retained as the frontend; server-side integrations are routed through Netlify Functions and Netlify Database.

Current architecture:

- Node.js 22, Next.js App Router and React client components.
- `src/app/` for the welcome, public Wrapped and metadata routes.
- `src/components/` for onboarding, analysis, reveal, overview, journey map, chapters, repository modal and share studio.
- `public/art/` for the original lightweight SVG scene backgrounds required by the UI.
- Netlify Functions in `netlify/functions/` for OAuth, streaming report generation and public-report retrieval/unpublishing.
- GitHub GraphQL API integration in `lib/github.js`, including dated monthly contribution and commit evidence.
- Annual analytics, monthly calculations and evidence-based skill signals in `lib/analytics.js` and `lib/monthly.js`.
- AI enrichment in `lib/intelligence.js`.
- AES-GCM encrypted, HTTP-only session handling in `lib/session.js`.
- Netlify Database/PostgreSQL through `@netlify/database` for opt-in published reports.
- SQL migrations in `netlify/database/migrations/`.
- Unit tests under `tests/`.

The public report page is server-rendered by Next.js and reads its published report from Netlify Database. The report-generation endpoint remains a Netlify Function so the six-per-minute platform rate limit is enforced by Netlify rather than by an unreliable process-local counter.

### Existing commands

- `npm test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm run check`
- `npm run dev` (Netlify Dev, including local function routing)
- `npm run dev:next` (Next.js UI-only development)

Use Node.js 22. Do not add `DATABASE_URL` for hosted Netlify Database, and do not run `drizzle-kit push` against the hosted database. Database schema changes must be committed as SQL migrations under `netlify/database/migrations/`.

## 4. Visual direction

Use the supplied images as the visual authority.

The world should be colourful, bright, inviting and richly illustrated:

- Bright blue and azure skies.
- Lush rolling green landscapes.
- Winding golden/yellow illuminated paths.
- Mountains, cliffs, waterfalls, bridges and forests.
- Floating islands and magical castles.
- Clouds, flowers, trees and small environmental details.
- Floating developer symbols, code icons, GitHub-inspired motifs, crystals and technology objects.
- Glowing purple, pink, cyan and golden accents.
- Glossy dimensional cards, soft shadows, gradients and luminous edges.
- Friendly, expressive character/mascot artwork.
- Strong, readable typography and a clear hierarchy.

Reproduce the visual language and composition of the supplied screens as closely as practical. Do not substitute a generic SaaS dashboard, plain dark admin panel, or ordinary grid of cards.

### Implementation rule

Recreate the screens with real components, layered artwork, CSS, SVG, canvas or appropriately licensed assets. The supplied screenshots are visual references, not flattened page backgrounds. Buttons, labels, cards, statistics, maps and modals must be real accessible UI elements.

Use a consistent design system for colours, typography, radii, shadows, spacing, layering, motion and responsive behaviour. Keep the visual quality consistent across the entire journey, not just the landing screen.

## 5. Complete user flow

Implement this connected flow:

1. Welcome screen.
2. GitHub OAuth connection OR public GitHub username/profile URL lookup.
3. Repository discovery and activity analysis.
4. Grand reveal.
5. Wrapped overview.
6. Interactive January–December journey.
7. Monthly chapter screens.
8. Repository detail modal from any relevant project card.
9. Share customization studio.
10. Public share link and full public interactive report.

A user should always understand where they are, how to continue, how to go back, and how to return to the journey map.

Preserve the selected GitHub identity and report context through navigation. Deep links to public reports should load the correct person's report without requiring sign-in.

## 6. Screen requirements

### 6.1 Welcome and GitHub connection

Follow reference image 04.

Create a memorable landing screen with DevWrapped 2026 branding, the illustrated world, floating developer objects, and a prominent Connect GitHub action.

Provide two clear routes:

**A. Connect GitHub**
- Use the existing OAuth flow.
- Request only the permissions required for the supported features.
- Explain the connection and privacy implications clearly.
- After successful OAuth, use the authenticated account identity automatically.

**B. Public GitHub profile**
- Accept a GitHub username or valid GitHub profile URL.
- Validate and normalize the input safely.
- Allow a public report using only data that the server can legitimately retrieve.
- Explain that this mode cannot access private repository details or private account data.
- Do not imply that public-profile lookup is equivalent to OAuth.

The existing report endpoint, GitHub token configuration and GraphQL requirements must be inspected carefully. If public lookup needs a configured server-side read-only token, show an honest actionable error when it is unavailable. Never put a token in browser code.

### 6.2 Profile identity and avatar

Retrieve the actual GitHub profile name, login and avatar URL from GitHub.

Display the real avatar consistently in the overview, map/chapter identity areas, reveal and share cards where appropriate.

If the avatar is absent, invalid or fails to load, show the default DevWrapped mascot. The fallback must preserve the intended dimensions and layout and must not show a broken-image icon.

Never ask a user to upload an avatar just to complete the Wrapped.

### 6.3 Repository discovery and analysis

Follow reference image 05.

After connection/lookup, show a polished discovery screen with:

- Connected account and avatar.
- Repository cards appearing progressively.
- Repository names, descriptions and languages from actual API responses.
- Clear analysis stages.
- Meaningful loading feedback.
- Completion state before reveal.

Suggested stages:

1. Connecting to GitHub.
2. Discovering accessible repositories.
3. Analysing contribution activity.
4. Identifying technology signals.
5. Organising the monthly journey.
6. Preparing the Wrapped.

Do not fabricate percentage progress. Use actual stage completion or an honest indeterminate progress state. Handle empty repositories, API errors, rate limits, timeouts and retry states gracefully.

### 6.4 Grand reveal

Follow reference image 02.

When report preparation completes, create a short, memorable reveal:

- Transition into the reveal environment.
- Curtains open smoothly.
- Light and glow reveal the DevWrapped identity.
- Controlled particles, sparkles or confetti appear.
- The real developer avatar and identity appear.
- A clear journey-ready message is shown.
- A prominent Begin Journey action starts the Wrapped.

The reveal should feel celebratory without becoming a game reward screen. No XP, coins, points, loot, prize claims or unlock mechanics. Allow skip/continue, avoid excessive waiting and respect reduced-motion preferences.

### 6.5 Wrapped overview

Follow reference image 01.

Show the developer's actual identity and a strong summary of the year:

- DevWrapped 2026 branding.
- GitHub avatar, name and login.
- Total contributions where available.
- Repositories/projects identified.
- Stars only when the displayed star value and its time meaning are clear.
- Supported project/activity highlights.
- Timeline highlights.
- Featured repositories.
- Evidence-based developer archetype.
- Explore Full Journey action.

Use dimensional, attractive statistics cards and a clear information hierarchy. Make featured projects clickable and open their repository details.

Do not claim "projects shipped" unless a defensible definition and supporting data exist. Repository creation or contribution alone does not prove that a project shipped. Label proxies honestly.

### 6.6 Interactive January–December journey map

This is a core product feature. Follow reference images 06 and 09.

Create a large illustrated world with a winding glowing path and twelve selectable monthly milestones:

January, February, March, April, May, June, July, August, September, October, November and December.

Every month must be represented, even when activity is low or unavailable. Each month must have a distinct selectable marker and a visible active state.

Requirements:

- A connected winding path.
- Attractive dimensional month markers.
- Glowing/pulsing selected month.
- Clear selected/completed/empty/future states.
- Click/tap a month to open its chapter.
- Jump to Month control with working navigation.
- Scroll-based movement through the landscape.
- A clear current position and return-to-map action.
- Preserve month selection when opening/closing a chapter.
- Do not fabricate data for future or inactive months.

The map should feel like travelling through a world, but the user must remain in control. Do not hijack the browser's scroll or make normal mobile scrolling difficult.

### 6.7 Parallax and environmental movement

Use reference image 09 as the motion reference.

Build a layered environment with different depth planes:

- Background sky and distant mountains.
- Midground islands, hills, trees and buildings.
- Foreground plants, rocks, flowers and path details.
- Journey path and milestone markers.
- Floating decorative developer symbols.

As the user scrolls, move the depth layers at different subtle speeds. The camera/scene should respond naturally to scroll position without fighting the user.

Ambient motion can include:

- Slowly drifting clouds.
- Gentle vegetation sway.
- Floating/swaying developer icons.
- Subtle animated water/waterfalls.
- Small sparkles or particles.
- Glowing path segments.
- Soft active-marker pulses.
- Gentle floating-island movement.

Use CSS transforms and efficient animation techniques where possible. Keep movement restrained and intentional. Avoid a heavy particle simulation or excessive continuously animated DOM nodes.

### 6.8 Monthly chapter experience

Follow reference images 07 and 10.

Each month must open a chapter with its own title, visual treatment and real data.

Possible narrative labels include "The Beginning", "Finding Your Rhythm", "The Builder Phase", "The Growth Phase", "The Experimentation Phase", "The Expansion Phase", "The Collaboration Phase", "The Momentum Phase", "The Innovation Phase", "The Refinement Phase" and "The Celebration". These are creative labels only. Adapt the story to actual evidence; do not force a positive achievement narrative onto months with little activity.

Each chapter should include:

**Monthly introduction**
- Month and year.
- Chapter number.
- Short title and narrative.
- Appropriate illustration/theme.

**Monthly statistics**
- Contributions/commits.
- Active repositories where calculable.
- Pull requests.
- Issues.
- Reviews.
- Other reliable metrics supported by the retrieved data.

**Projects this month**
- Repositories with evidence of activity in that month.
- Description, language and available metadata.
- Relevant monthly activity.
- Clickable repository cards.
- Carousel or grid as appropriate.

**Skills and technologies**
- Technology signals with evidence.
- Repository supporting each signal.
- Expandable skill map or connected nodes.
- Clear wording: detected technology is not proof of mastery or the date it was learned.

**Key commits**
- Actual dated commit highlights only where retrieved and attributable.
- Real commit message and repository link.
- Do not invent commit messages.
- Do not infer monthly commits from annual totals.
- If the API does not provide enough data, omit the section's unsupported details or explain the limitation.

**What changed**
- Monthly activity trend.
- Comparison with previous month where both values exist.
- Repository/project activity shifts where supportable.
- No unsupported "momentum" or productivity score.

**Navigation**
- Previous month.
- Continue Journey.
- Next month.
- Chapter progress.
- Return to journey map.

Create smooth chapter transitions while preserving a clear navigation model.

### 6.9 Expandable sections

Projects, Skills gained, Key commits and What changed should support smooth expand/collapse interactions.

Use progressive disclosure to avoid a cluttered chapter. The expanded September example in reference image 10 should guide the richer skill map, commit list and comparison layout.

Every expand/collapse control must work with mouse, touch and keyboard. Communicate expanded state accessibly.

### 6.10 Repository details modal

Implement the repository modal specified in the design-reference README.

If reference image 08 is still absent, use the other supplied images and the following contract.

Selecting a repository anywhere in the experience opens a contextual modal containing:

- Repository identity/name.
- Actual description.
- Visibility where available.
- Primary language.
- Evidence-based technology stack.
- Available stars and metadata with clear time context.
- Relevant contribution/activity counts.
- Supported key moments.
- Open Repository action linking to the real GitHub repository.

The modal must animate in/out, close with its close control and Escape, work on small screens, preserve the underlying page position and remain keyboard accessible. Do not let clicks on the modal accidentally activate the background.

### 6.11 Share customization studio

Follow reference image 03.

Build a real share studio, not a decorative mockup.

**Themes**
- Classic.
- Night.
- Cyber.
- Forest.
- Sunset.

Theme changes must immediately update the live preview. Use a consistent token system and ensure readable contrast.

**Formats**
- Square.
- Vertical story.
- Landscape.

**Content choices**
- Overall Wrapped summary.
- Developer statistics.
- Skills/technologies.
- Featured projects.
- Timeline highlights.

Allow users to select which supported statistics appear.

**Live preview**
- Update immediately when theme, format, card type or visible metrics change.
- Ensure preview proportions match the exported output.
- Keep all text readable and avoid clipping.

**Export and sharing**
- Download PNG.
- Copy public report link.
- Copy caption.
- Share to X.
- Share to LinkedIn.
- Share to WhatsApp.
- Share to Facebook.
- Native device sharing where supported.

Use actual share APIs/URLs and provide fallback feedback. Do not show success messages when an operation failed.

A downloaded image itself cannot provide a clickable public-report link. Pair the exported image with the public URL and caption.

### 6.12 Public Wrapped page

Preserve and improve the existing opt-in publishing flow.

- Publishing must be explicit and opt-in.
- Public visitors should be able to explore the published report without signing in.
- The public page should render the same polished interactive experience using the stored report data.
- Use accurate social preview metadata.
- Provide a copyable public URL.
- The owner must be able to unpublish their report.
- Do not expose private repository details or secrets.
- Respect the user's visibility choices and consent.
- Handle missing, invalid, unpublished and unavailable report IDs clearly.

## 7. Motion and interaction system

Motion is part of the product, not a last-minute decoration.

Implement a consistent motion language across:

- Screen entrances and exits.
- Grand reveal.
- Journey map and scroll-linked camera.
- Parallax scenery.
- Month markers and path glow.
- Chapter transitions.
- Cards appearing with subtle stagger.
- Statistic counters.
- Accordion expansion.
- Carousels.
- Repository modal.
- Skill evidence map.
- Share studio preview changes.
- Button hover, press and tap feedback.

Motion must feel fluid, purposeful and premium. Avoid excessive bounce, distracting loops, long waits, aggressive flashes and animation that delays access to information.

Respect `prefers-reduced-motion` throughout. Provide a reduced-motion version that retains all functionality and information.

Use efficient browser rendering techniques. Avoid layout thrashing and expensive scroll handlers; use passive listeners, requestAnimationFrame, CSS transforms and IntersectionObserver where appropriate.

## 8. Data correctness and GitHub limitations

Data accuracy is a hard requirement.

The reference screenshots contain illustrative example names, counts, dates, stars, technologies and achievements. **None of those values are real user data. Never copy them into live reports.**

The current code documents important data limits:

- Contribution totals and calendar are supplied by GitHub's contribution collection.
- Contribution totals may include aggregate private/internal activity if GitHub exposes it and the user has enabled that setting; private repository details must not be fetched or displayed.
- The current implementation requests up to 100 repositories per contribution type.
- It requests up to 100 owned public repositories created in 2026.
- Current public manifests are sampled from up to 24 repositories.
- Manifest signals are current snapshots, not historical proof of when a skill was learned.
- A detected technology is evidence, not proof of proficiency or mastery.
- GitHub activity cannot represent work done outside GitHub.
- A contribution count does not prove that the person authored an entire project.

Preserve and improve these disclosures.

### Monthly data rules

The contribution calendar can support daily and monthly contribution totals. Use it as the basis for the monthly activity view.

Do not pretend the existing annual repository contribution totals provide a monthly breakdown. For month-specific repository cards, commits, PRs, issues or reviews, retrieve sufficient dated evidence through GitHub APIs and aggregate it correctly. If that data is not available, show only the supported monthly summary and clearly state the limitation.

Do not treat current repository stars as historical stars for a particular month. Label them as current stars or omit them from historical chapter claims.

Do not infer "active repositories" for a month without evidence of dated activity in that month.

Do not call a technology "gained in September" merely because it appears in a current manifest. Prefer "technology detected in these public repositories" unless historical evidence supports a date.

### AI-generated interpretation

AI may produce narrative, chapter summaries, archetype descriptions and suggested next steps, but it must receive only the bounded, permitted report data.

AI-generated interpretation must never create facts, counts, commit messages, repository details or achievements. Make narrative claims traceable to supplied evidence. If there is insufficient data, use modest wording rather than inventing a story.

Keep verified statistics, GitHub metadata and AI interpretation visually distinguishable.

## 9. Security, privacy and resilience

Preserve the existing secure server-side architecture.

- OAuth secrets and GitHub tokens must remain server-side.
- Preserve encrypted, HTTP-only session cookies and safe logout.
- Do not expose tokens in browser code, URLs, logs or public reports.
- Do not send private repository source code to AI.
- Preserve explicit consent for AI analysis.
- Keep public-profile mode separate from OAuth access.
- Validate and normalize user input server-side.
- Preserve rate limiting.
- Protect publish/unpublish operations.
- Ensure public reports only expose the data intended for public sharing.
- Handle GitHub API errors, rate limits, database failures, AI failures and network interruptions gracefully.
- Do not log sensitive data.
- Do not silently downgrade security to make a demo work.

Check current GitHub and Netlify implementation details before changing scopes, tokens, routes or database schema.

## 10. Responsive design and accessibility

The supplied designs are portrait/mobile oriented. Mobile is a first-class experience, not a desktop page squeezed into a phone.

Test at:
- 360px.
- 375px.
- 390px.
- 430px.
- Tablet widths.
- Desktop.
- Large desktop.

Mobile requirements:
- Preserve the illustrated atmosphere and visual hierarchy.
- Maintain readable text and comfortable spacing.
- Keep touch targets large enough.
- Keep the journey map navigable.
- Make chapter controls easy to reach.
- Ensure modals fit within the viewport.
- Support touch gestures where appropriate without blocking browser navigation.
- Prevent horizontal overflow.
- Keep scrolling natural.
- Avoid performance-heavy motion.

Desktop requirements:
- Use space deliberately.
- Preserve the illustrated composition.
- Do not stretch mobile cards into awkward oversized panels.
- Keep navigation and content hierarchy clear.

Accessibility requirements:
- Semantic HTML.
- Keyboard access for all controls.
- Visible focus states.
- Proper labels and accessible names.
- Dialog focus management and Escape handling.
- Contrast that remains readable across themes.
- Reduced-motion support.
- Do not communicate state through colour alone.

## 11. Implementation approach

Work in the existing repository. Do not throw away the working backend or replace the app with a screenshot prototype.

Recommended sequence:

### Step A — Audit
- Read all required docs and source files.
- Inspect every reference image.
- Map existing screens, endpoints, data and tests.
- Identify missing capabilities and technical constraints.

### Step B — Product/design system
- Define tokens for colour, typography, spacing, radii, shadows and motion.
- Define reusable components and state/navigation model.
- Plan layered scenery and responsive layout.
- Map every displayed field to a real data source or mark it as unavailable.

### Step C — Core experience
- Implement the redesigned welcome/connection screen.
- Implement repository discovery and analysis states.
- Implement the reveal.
- Implement the overview.

### Step D — Journey and chapters
- Implement the illustrated twelve-month map.
- Implement scroll-linked parallax and ambient movement.
- Implement month selection and navigation.
- Implement monthly chapters and expandable sections.
- Implement repository detail modal.

### Step E — Sharing and public experience
- Implement the customization studio.
- Implement theme/format/content controls and live preview.
- Implement exports and social actions.
- Preserve and improve public publishing and public report rendering.

### Step F — Integration and polish
- Connect every UI element to actual state and backend data.
- Remove placeholder and dead interactions.
- Handle loading, empty, error and success states.
- Verify visual consistency across screens.
- Optimise mobile and accessibility.

### Step G — Verification
- Run all automated tests and build.
- Test the real available integrations.
- Test every navigation path and visible control.
- Test all supported screen sizes and reduced motion.
- Fix all discovered regressions.

Do not stop after the design plan. Do not wait for the user to approve obvious implementation details. Use good engineering judgement while preserving the product requirements.

## 12. Test and acceptance checklist

Run:

```bash
npm test
npm run build
npm run check
```

Use browser-based end-to-end tests where available. If the environment cannot run live OAuth, Netlify Database or AI Gateway integration, state exactly what could not be tested and why. Do not claim a live integration passed when it was not exercised.

Test at minimum:

1. Landing page and both entry methods.
2. OAuth login, callback, session and logout.
3. Public profile lookup and its limitations.
4. Avatar retrieval and mascot fallback.
5. Repository discovery.
6. Analysis progress, failure and retry.
7. Grand reveal and skip/continue.
8. Overview and all statistics.
9. Journey map rendering.
10. All twelve month markers.
11. Jump-to-month navigation.
12. Scroll and parallax behaviour.
13. Monthly chapter data and navigation.
14. Expand/collapse sections.
15. Repository detail modal.
16. Theme selection.
17. Format selection.
18. Card content/stat selection.
19. Live preview.
20. PNG export.
21. Caption and link copy.
22. Social share actions.
23. Public report publish/view/unpublish.
24. Existing eight-slide story experience or its deliberate integrated successor.
25. Keyboard navigation.
26. Reduced-motion mode.
27. 360px and other responsive widths.
28. Empty, partial, unavailable and error data states.
29. GitHub API rate limits.
30. AI and database failure handling.

Acceptance requires:

- The visual experience closely follows the supplied references.
- The journey is genuinely interactive, not a static illustration.
- All twelve months are selectable.
- Monthly content is based on reliable data.
- The reveal, modals, accordions, controls and transitions work.
- GitHub identity/avatar and fallback work.
- Share customization and exports work.
- Public report links work and publishing remains opt-in.
- Existing backend/security behaviour is preserved.
- No fabricated data or misleading historical claims.
- No dead buttons, broken links, obvious console errors or horizontal overflow.
- Automated tests and build pass, or any genuine external blocker is clearly documented.

## 13. Completion report

When finished, provide a concise but specific report containing:

1. Main screens and features implemented.
2. Key frontend/backend files changed.
3. How GitHub identity, avatar and fallback work.
4. How monthly data is calculated and any data limitations.
5. How the journey map, parallax and animations work.
6. How sharing and public reports work.
7. Tests actually run and their results.
8. Any remaining issue or external configuration requirement.
9. The commit(s) containing the work.

Do not claim perfection without evidence. Do not hide incomplete integrations.

---

## Final product standard

A developer should be able to connect GitHub, watch their accessible repositories being discovered, experience a beautiful reveal, see a personal annual overview, scroll through a living January–December landscape, open each month's chapter, inspect the projects behind the story, customize their Wrapped and share both a beautiful image and a public interactive link.

**The experience should feel like travelling through a beautifully animated world that tells the story of the developer's actual year on GitHub.**

Build the complete product, not just a pretty first screen.
