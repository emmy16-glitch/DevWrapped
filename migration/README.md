# Migration bundle

The Netlify + Next.js migration archive is committed in this folder on branch `migration/netlify-nextjs-ui`.

- Archive: `devwrapped-netlify-migration.tar.xz`
- Expected SHA-256: `8a94b5ad941d67c2992c3ffc0f1b1f89abdb78b137699b15ec1d870151c9a865`

The repository workflow verifies the archive checksum and paths, extracts the migration, applies the audited React/Next.js lint corrections identified by the first CI run, installs dependencies, and runs tests, typechecking, lint and the production build. It commits the migrated source only when every validation step passes.

The migration remains isolated on `migration/netlify-nextjs-ui`. Do not merge it into `main` until automated checks and a Netlify deploy preview have been reviewed.
