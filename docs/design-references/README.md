# DevWrapped 2026 — Approved Design References

These ten images are the approved visual reference set for DevWrapped 2026. They define the visual direction and intended experience. The current GitHub reference commit tracks images 01–07, 09 and 10. The separately supplied image 08 was inspected during the migration; the modal is implemented from that visual reference and the written specification, but the image file itself is not required by the application. Study every image before implementing UI.

> **Important:** These are visual concept references, not a source of real user data. Any names, repository details, counts, stars, commit totals, user numbers, dates, skill claims, and other metrics visible in the mockups are illustrative placeholders. The application must calculate and display only data supported by the connected or public GitHub data it actually retrieves.

## Reference asset status

Nine reference PNGs are currently tracked in the repository. The repository-modal reference was supplied separately and inspected locally; it is not a runtime asset.

## Image index

| File | Screen / purpose | What the implementation should reproduce |
|---|---|---|
| `01-public-wrapped-summary.png` | Public Wrapped summary | Shareable developer identity, avatar, year stats, timeline highlights, featured repositories, archetype, and entry to the full journey. |
| `02-grand-reveal-curtain-opening.png` | Grand reveal | The post-analysis reveal moment: opening curtains, particles/confetti, a clear “journey ready” message, and a working Begin Journey action. |
| `03-share-customization-studio.png` | Share customization | Theme and format selection, live preview, selectable stats, public-link generation, export, and real social-share actions. |
| `04-welcome-github-connection.png` | Welcome / onboarding | DevWrapped branding, Connect GitHub OAuth, and the alternative public GitHub profile URL input. |
| `05-github-analysis-and-repository-discovery.png` | Import / analysis | Connected identity/avatar, discovered repository list, real analysis stages, meaningful progress, and loading states. |
| `06-interactive-january-december-journey-map.png` | Full-year journey map | The illustrated winding January–December path, clickable month milestones, jump-to-month navigation, layered scenery, and active-month state. |
| `07-month-chapter-april-builder-phase.png` | Monthly chapter example | Month title and narrative, monthly stats, project cards, expandable Skills / Key commits / What changed sections, and previous/next navigation. |
| `08-repository-details-pooltrace-modal.png` | Repository detail modal | A contextual modal over the journey map with repository summary, stack, key moments, close action, and Open Repository link. |
| `09-scrolling-parallax-journey-map.png` | Journey map motion state | Scroll-driven camera movement, layered parallax scenery, drifting clouds, swaying/floating developer icons, glowing path, and active-month tooltip. |
| `10-month-chapter-september-momentum-phase.png` | Expanded monthly chapter | Rich expanded skill map, commit highlights, month-over-month activity comparisons, and interactive data sections. |

## Product and interaction contract

1. **Rebuild the UI as real components.** Do not use these screenshots as flattened page backgrounds. Recreate their layouts, cards, buttons, typography, illustrations, visual effects, and responsive behavior.
2. **GitHub identity is data-driven.** After OAuth, display the user's actual GitHub avatar and profile information throughout the product. Use the DevWrapped mascot as the fallback if no usable avatar is available. Public-profile mode must work without OAuth and clearly disclose that private data is unavailable.
3. **Repositories and metrics must be real.** Repository cards, languages, commits, pull requests, issues, stars, monthly activity, and project details must come from actual GitHub API responses. Do not copy the example values shown in the images.
4. **The journey map must be interactive.** Every month node is selectable, the camera/scene responds to scrolling, Jump to Month works, and selecting a month opens its corresponding chapter.
5. **Chapter content must work.** Project cards and expandable sections must respond to interaction. Previous Month, Continue Journey, and Next Month navigation must work and preserve the selected year/month context.
6. **Repository modals must work.** Selecting a repository opens its details; close and Open Repository actions work; the modal remains usable on mobile.
7. **Sharing must be functional.** Theme and format changes update the preview immediately. Users can choose visible statistics, export share images, create a public link, and use working share/copy actions. Public reports must respect the owner's visibility choices.
8. **Motion is part of the product.** Use purposeful entrance/reveal transitions, scroll-linked movement, parallax, floating/swaying ambient objects, glowing trails, spring interactions, counters, modal transitions, and satisfying micro-interactions. Respect reduced-motion preferences and optimise for mid-range phones.
9. **Do not fabricate.** The screenshots contain illustrative names, numbers, dates, and project claims. Never present them as facts about a real user. Explain or omit metrics that GitHub does not expose reliably.
10. **Preserve the existing application.** Inspect its architecture and current functionality before changing it. Integrate the design into the existing codebase rather than replacing working systems without justification.

## Recommended implementation review

Before coding, produce a screen-by-screen design breakdown, interaction inventory, user flow, data mapping, animation plan, and implementation sequence. Compare the finished UI against all ten references at mobile and desktop sizes. Test every visible control; no decorative or dead buttons.
