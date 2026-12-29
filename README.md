# Catalyst

**Campaign operations for multi-market launches.** Review localized creative, check who can receive it, and prepare an auditable handoff without sending a message.

[Quick start](#quick-start) · [Architecture](docs/architecture.md) · [Deployment](docs/deployment.md) · [Contributing](CONTRIBUTING.md) · [License](LICENSE)

## Quick start

Run the offline edition with Python 3.10 or later and a current browser. It uses the standard library and requires no cloud account.

```sh
git clone https://github.com/anjalidlewis/catalyst-campaign-operations.git
cd catalyst-campaign-operations
python3 scripts/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). You can also open the generated `dist/index.html` directly. Use a consistent browser and origin to retain local records. Export a backup before clearing storage.

## Walk through a release

Open **Meridian Summit** in Practice. The Canadian proof sends visitors to the US sessions page. Eleven contacts belong to that market, but only nine can become eligible after the link is corrected.

| Release state | Ready | Held | Suppressed |
| --- | ---: | ---: | ---: |
| Destination mismatch | 34 | 9 | 5 |
| Revised, checked and approved | 43 | 0 | 5 |

These are synthetic records before any export. Changing the link cannot change consent.

1. Inspect the Canadian proof and compare its destination with the approved path.
2. Revise the link, record quality review and sign off on the corrected version.
3. Open **Production → Timeline** to review dependencies and export dates to a calendar.
4. Check the release manifest. A prepared file records a handoff, not delivery.

For your own work, create a campaign brief. Keep private exports out of version control. Use synthetic IDs when reporting issues.

## Find the implementation

| Area | Responsibility |
| --- | --- |
| [Workspace](apps/workspace/src) | Campaign state, navigation, shared controls and feature modules |
| [Training](apps/training) | Independent practice flows with fictional records |
| [Campaign service](services/campaigns) | Authenticated route, validation and schema migration |
| [Firebase](infra/firebase) | Access rules for the optional owner-only board |
| [Assets](assets/fonts) | Local fonts and redistribution terms |
| [Build tools](scripts) | Offline assembly and verification |
| [Tests](tests) | Workflow, calendar, export and API contracts |

## Verify a checkout

With Node.js 24+ and Python installed, run `python3 scripts/check.py`. Tests use an in-memory SQL database and synthetic data. They do not sign in to Google or write to production.

## Distribution

Copyright © 2026 Anjali D. Lewis. The [Catalyst No-Charge Source License](LICENSE) allows free use, modification and redistribution. Selling copies or charging for hosted access requires written permission. DM Sans is distributed under the [SIL Open Font License](assets/fonts/OFL.txt).
