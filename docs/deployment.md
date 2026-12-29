# Private deployment

The default build is offline. The public repository includes code and fixtures only. It contains no production tenant, database, identity adapter or live campaign data.

## Campaign API

Mount [the route](../services/campaigns/app/api/campaigns/route.ts) at /api/campaigns in a compatible Next.js and Cloudflare Workers environment. Provide app/chatgpt-auth.ts in the service with a trusted server-side getChatGPTUser function that returns a stable authenticated userId or null. Enforce private access at the host. Never accept a user ID from the request body.

Bind a compatible database as DB and apply the [initial migration](../services/campaigns/migrations/0001_campaigns.sql) once to a new database. Back up existing databases before making changes. Verify unauthenticated rejection and owner isolation before use.

## Optional Firebase summaries

1. Register your own Firebase web app and configure Google sign-in. Authorize the exact hostname serving Catalyst.
2. Create Firestore in production mode. Replace the placeholder in [firestore.rules](../infra/firebase/firestore.rules) with your verified owner address in a private copy. Keep the public template unchanged. Deploy the private rules and verify denial for a different account.
3. Set CATALYST_HOSTED=1 and provide CATALYST_WEB_CONFIG as a JSON environment variable with public web configuration fields host, projectId, authDomain, appId and apiKey. The host is the bare hostname. Never supply an admin key or a service account.
4. Run `python3 scripts/build.py` and serve the generated index.html and training.html behind authenticated access. Review outbound content policy for Firebase modules and Google authentication.
5. Connect with Google and sync a synthetic campaign first. Check that only its name, deadline, counts, revision and server timestamp appear. Confirm that another account cannot read it. Disconnect to stop listening. Stored summaries remain until removed.

The cloud configuration is optional. Check your provider quotas before use. Run local checks in a separate checkout because scripts/check.py generates the offline edition.
