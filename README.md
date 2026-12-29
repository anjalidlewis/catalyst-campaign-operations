# Catalyst · Campaign operations

Plan a multi-market launch, resolve incorrect destinations, review consent and prepare a release file. Catalyst keeps a history of approvals and separates contacts ready for handoff from those held for review or suppressed. No messages are sent.

## Start locally

Use Python 3.10+ and a modern browser. There are no required paid services, credentials or package installs for the offline build.

```sh
python3 build.py
```

Open the generated **index.html** in your browser. For a consistent local storage origin, run `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000. Records stay in browser storage. Export backups before clearing data.

## Try a launch

1. Open the Meridian Summit example. Canada has a destination mismatch. Nine contacts are held and two are suppressed.
2. Revise the proof, apply the approved path and complete QA and sign-off. With no previous exports, eligibility changes from 34 to 43. Five contacts stay excluded.
3. In Production → Timeline, filter for work needing attention. Export a calendar file for a one-time import. The file includes titles and dates, never guest lists.
4. Start a new campaign for your own work. Import only pseudonymous IDs with permission states. Keep real backups and exports out of public repositories.

## Source map

The browser modules cover production, audience, release, event operations, timeline and reporting. The lab-* files and original sample video provide a separate fictional training exercise. MEDIA.md explains how to regenerate the video. The build combines the modules without a bundler.

## Verify

Use Node.js 24+ from this directory after building locally.

```sh
node workflow.cjs
node integration.cjs
node feature-test.cjs
node --test campaigns.test.cjs
```

The checks use synthetic records, browser stubs and an in-memory database. They do not exercise Google authentication. Calendar imports are snapshots. Confirm dates and consent separately before acting.

## Optional private deployment

The hosted edition needs an authenticated same-origin backend. The included route.ts, validate-campaign.js and schema.sql illustrate the API contract. Place the route at app/api/campaigns/route.ts and the validator under lib. Provide a trusted server-side getChatGPTUser adapter at app/chatgpt-auth.ts returning the signed-in user's stable ID, a compatible SQL binding named DB and private access controls. Never accept an owner ID from the client. Do not deploy the API without authentication.

Build with CATALYST_HOSTED=1 only after provisioning the backend. For an optional launch board, configure your own Firebase web app, Google sign-in, authorized hostname and an owner-restricted Firestore database. Replace the placeholder in firestore.rules with the verified owner's email and publish those rules before use. Supply CATALYST_WEB_CONFIG as a JSON environment variable containing only the public host, projectId, authDomain, appId and apiKey. Never use service account credentials. Serve index.html and training.html on your private origin.

Sign in and opt into sync per campaign. The board transmits only campaign names, deadlines, counts, revisions and sync times. Disconnecting ends listening. Remove stored summaries separately. Your own services may have quotas or costs. The offline build uses no cloud services.

## License

Copyright © 2026 Anjali D. Lewis. [Catalyst No-Charge Source License 1.0](LICENSE). Source available for free use, modification and sharing under the included terms. Selling copies or charging for access requires prior written permission. This is a custom source-available license. DM Sans is covered by [the SIL Open Font License](OFL.txt). Optional Firebase SDKs remain subject to their own terms.
