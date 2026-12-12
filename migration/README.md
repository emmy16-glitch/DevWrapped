# Migration bundle

The one-time workflow in `.github/workflows/apply-netlify-migration.yml` listens for files added under `migration/payload/`. It concatenates the base64 parts, verifies the SHA-256 of the original archive, extracts the Netlify/Next.js migration, runs the full test/typecheck/lint/build suite, and commits the resulting application to this branch.

This directory is temporary and is removed by the workflow after a successful migration. The migration branch is isolated from `main`; do not merge it until the deploy preview and checks have been reviewed.
