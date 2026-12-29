# How a campaign moves through Catalyst

The workspace keeps one campaign record with its brief, markets, audience, tasks, proofs, sessions and release history. The training application has an independent data model. The build embeds both in a portable offline file.

```mermaid
flowchart TD
  Brief[Campaign brief] --> Proof[Market proofs]
  Brief --> Tasks[Required tasks]
  Proof --> Gate[Eligibility check]
  Tasks --> Gate
  Audience[Consent and prior exports] --> Gate
  Gate --> Ready[Release manifest]
  Gate --> Held[Held for review]
  Gate --> Excluded[Suppressed]
  Ready --> History[Preparation record]
```

## Where to change behavior

- [Campaign store](../apps/workspace/src/core/campaign-store.js) serializes saves. A stale revision is rejected instead of silently replacing a newer copy.
- [Audience](../apps/workspace/src/features/audience) handles import review and permission changes. [Production](../apps/workspace/src/features/production) owns proof versions, checks and approvals.
- [Release](../apps/workspace/src/features/release) combines readiness, permission and prior preparation records. A new export cannot include a withdrawn contact.
- [Timeline](../apps/workspace/src/features/timeline) derives deadlines and scheduling conflicts from current records. Its calendar file excludes rosters. Importing it does not create continuous sync.
- [Events](../apps/workspace/src/features/events) manages seat capacity, waitlists and attendance.
- [Firebase board](../apps/workspace/src/integrations/firebase-board.js) observes summaries and sends updates only for selected active campaigns after a confirmed primary save.

## Runtime boundaries

| Mode | Primary data | Network |
| --- | --- | --- |
| Offline | Browser IndexedDB, with a visible session-only fallback | None required |
| Private hosted | Authenticated campaign API with per-owner SQL records | Same origin |
| Connected board | Primary storage stays unchanged | Firebase Auth and Firestore summaries |

The assembler orders classic browser scripts explicitly. Shared UI and campaign state initialize before feature modules. The app entry point starts last. Generated files go to dist. Tests load the same assembled JavaScript users run.
