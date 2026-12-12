# Migration bundle

The Netlify + Next.js migration archive is committed in this folder on branch `migration/netlify-nextjs-ui`.

- Archive: `devwrapped-netlify-migration.tar.xz`
- Expected SHA-256: `8a94b5ad941d67c2992c3ffc0f1b1f89abdb78b137699b15ec1d870151c9a865`

The repository workflow now watches this README and the archive path. This update triggers the one-time migration workflow, which verifies the archive, checks its paths, extracts the migration, installs dependencies, runs the project's validation script and commits the migrated source only if all checks pass.

The migration remains isolated on `migration/netlify-nextjs-ui`. Do not merge it into `main` until the automated checks and a Netlify deploy preview have been reviewed.
