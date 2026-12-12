# One-time migration upload

Upload the supplied `devwrapped-netlify-migration.tar.xz` file into this folder on branch `migration/netlify-nextjs-ui`.

Expected SHA-256:

`8a94b5ad941d67c2992c3ffc0f1b1f89abdb78b137699b15ec1d870151c9a865`

After the archive is committed, the branch's one-time GitHub Actions workflow will verify it, extract the migrated Next.js + Netlify project, run tests/typecheck/lint/production build, and commit the resulting source files to this branch. The workflow removes the temporary archive and then removes itself.

Do not upload this archive to `main`; use the migration branch only.
