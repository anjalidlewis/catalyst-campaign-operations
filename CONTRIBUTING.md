# Contributing to Catalyst

Start from a clean, current main branch. For changes that run alongside an existing checkout, use a separate worktree.

```sh
git fetch origin
git worktree add -b feat/market-review ../catalyst-review origin/main
cd ../catalyst-review
python3 scripts/check.py
```

Use short-lived branches such as `feat/market-review`, `fix/consent-export`, `refactor/campaign-store` or `docs/quick-start`. Keep one topic per branch and one reviewable behavior per commit. No long-lived development branch is needed.

## Before review

- Reproduce the problem using fictional data. Add a regression test near the behavior you changed.
- Update the module list in scripts/build.py only when adding or removing files. Never edit generated HTML.
- Run the checks and inspect the affected workflow on desktop and at a narrow phone width. Check keyboard focus and empty states.
- Describe the user-visible change, verification and any migration or rollback steps in the pull request.
- Review the staged diff. Exclude credentials, real contacts, campaign backups and screenshots containing identifying data.

Keep main deployable. Merge after review and successful checks. For rollback, revert the affected commit and rebuild. Check migration compatibility before reverting a database change.

By contributing, agree to the terms in LICENSE for your contributions.
