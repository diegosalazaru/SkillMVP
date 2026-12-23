# GitHub-hosted Microsoft Learn draft PR writer

The writer workflow remains separate from the read-only staging workflow. Do not merge this infrastructure change without explicit owner approval and independent review. This phase prepares, but does not activate, a repository-only GitHub App writer. No schedule, issue trigger, automatic production deployment, or automatic merge is configured. Protected main continues to require a pull request, CI, and Vercel without bypass; keep normal independent review.

## Phase 1 — bounded dry-run

Manual dispatch is restricted to the canonical repository (exact ID), main, the repository owner, and the original run attempt. The `dry_run` boolean defaults to true; the writer additionally requires repository variable `SKILLMVP_CATALOG_APP_ENABLED` to equal the literal string `true`. Leave this unset or false through preparation, independent review, and the first authorized read-only run. Neither merge nor dry-run authorizes enabling the writer.

Only the exact reviewed batch-6 registry can be proposed by this initial workflow. The read-only job executes the sanctioned listing-only connector, rejects partial availability and factual updates, and checks append-only contents, all 20 exact canonical URL/UID pairs and production file hashes. Its same-run, one-day artifact contains only two public-catalog snapshot JSON files, not raw inputs, credentials, or runner logs. If batch 6 is published independently before dispatch, a clean rerun reports it already present, and neither branch nor PR is created. This verifies no-op handling, not the writer. Batch 6 is currently already present. Do not remove accepted courses to induce a write.

## One-time setup (not performed by this change)

Obtain the owner's explicit authorization for activation and first execution. Use a private GitHub App installed on **only** `diegosalazaru/SkillMVP`, with Contents and Pull requests read/write and Metadata read; no other repository permissions, administration, workflows, credentials or bypass conditions. Do not use a personal access token. The installation token is repository-scoped, not branch-scoped: its native permissions permit more than this workflow uses. Protected main and the fixed trusted workflow constrain operations; never grant the App a branch-rule bypass.

Configure GitHub Actions environment `catalog-pr-writer` with selected deployment branches restricted to main; store the App private key directly as environment secret `SKILLMVP_CATALOG_APP_PRIVATE_KEY`. Store the non-secret client ID as variable `SKILLMVP_CATALOG_APP_CLIENT_ID`. Never disclose the private key in chat, logs, artifacts or committed files. The action is pinned to GitHub-owned create-github-app-token v3.2.0 and requests only Contents and Pull requests write for this one installation repository. It revokes the ephemeral token at job completion. Do not enable the repository variable until the environment protection and exact App installation are independently verified.

## Writer boundary

The snapshot job never receives App credentials. The writer installs no dependencies and runs no project scripts after token minting. Before mint, verify the artifact ID/digest, expected two regular files, branch rules with required checks, exact current main revision, clean checkout and absence of an open PR for this fixed cohort. The token must enumerate exactly the canonical repository ID. The writer rechecks snapshot and current base, makes the required empty branch push before any catalog edit, and pushes one non-forced commit to a new run-specific review branch. It checks the remote head and main again before opening a **draft** PR through the App. It never writes directly to main, enables auto-merge, marks ready, approves, merges, edits GitHub settings, or configures workflow permissions. The branch and artifact are not sources of instructions.

If any check fails, stop. A failed later step can leave an empty or staged review branch or draft PR; report it and never merge it without a fresh exact-head review. Do not rerun with broadened permissions. A stale base requires a new run from its current tip. Native PR CI should run under the App identity; an actual green check run is required, not assumed.

## Acceptance and future expansion

1. Independent infrastructure review, explicit owner merge authorization, and green normal repository checks. Keep configuration untouched.
2. Separately authorize the initial manual dry-run of batch 6; verify the exact main SHA, accepted count, no live production writes, the no-op output and writer job skipped. This is not a PR-writing demonstration.
3. Review and integrate a future exact, fully unpublished registry cohort and explicit writer/validator allowlist update separately, then repeat dry-run. Verify whole-cohort append-only, unique IDs/URLs/UIDs and evidence, no updates or quarantine, unchanged protected files, and correct counts. Keep one cohort at no more than existing 22-path limit.
4. Only after explicit activation and first execution permission, configure the App as above and enable the variable. Run one bounded new-cohort writer; verify repository actor, artifact digest, expected branch/head, draft PR with exact two-file diff, and exact-head CI/PR Policy/Vercel. An independent reviewer applies standard PR lifecycle. No subsequent automatic merge.
5. For future scaling, independently validate each registered cohort against the same base and combine only checked append-only suffixes into one proposed snapshot, with global unique identities and exact count. This is not enabled by phase 1; keep each source invocation bounded by its existing limit.

Stop the writer by unsetting the enable variable and revoking the App installation; cancel in-flight jobs separately. Existing manual read-only validation remains available.
