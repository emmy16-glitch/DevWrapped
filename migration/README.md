# Migration bundle

Upload the supplied `devwrapped-netlify-migration.tar.xz` archive into this folder on branch `migration/netlify-nextjs-ui`.

Expected SHA-256:

`8a94b5ad941d67c2992c3ffc0f1b1f89abdb78b137699b15ec1d870151c9a865`

After the archive is committed, the one-time workflow will verify it, extract the Next.js + Netlify migration, run tests, typecheck, lint and a production build, then commit the migrated source to this branch. The workflow removes the temporary archive and its own installer file after a successful run.

Do not upload the archive to `main`. Keep the migration isolated until its deploy preview and checks have been reviewed.
