import { getChatGPTUser } from '../../chatgpt-auth';
import { validCampaign } from '../../../lib/validate-campaign.js';
import { env } from 'cloudflare:workers';
export const dynamic = 'force-dynamic';
const send = (value: unknown, status = 200) => Response.json(value, { status, headers: { 'cache-control': 'no-store, private' } });
export async function GET() {
    const user = await getChatGPTUser();
    if (!user)
        return send({ error: 'Sign-in required' }, 401);
    const db = env.DB!;
    const res = await db.prepare('SELECT campaign,revision,payload FROM catalyst_campaigns WHERE owner=? ORDER BY updated DESC').bind(user.userId).all<{
        campaign: string;
        revision: number;
        payload: string;
    }>();
    return send({ rows: res.results.map(r => ({ rev: r.revision, data: JSON.parse(r.payload) })) });
}
export async function POST(request: Request) {
    const user = await getChatGPTUser();
    if (!user)
        return send({ error: 'Sign-in required' }, 401);
    if (request.headers.get('X-Catalyst') !== '1' || !request.headers.get('content-type')?.includes('application/json'))
        return send({ error: 'Invalid format' }, 400);
    if (Number(request.headers.get('content-length')) > 1960000)
        return send({ error: 'Use a smaller campaign.' }, 413);
    const payload = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
        return send({ error: "Invalid JSON" }, 400);
    const { rev, data } = payload as {
        rev: number;
        data: Record<string, unknown>;
    };
    if (!Number.isInteger(rev) || rev < 0 || !validCampaign(data))
        return send({ error: 'Invalid campaign' }, 422);
    const body = JSON.stringify(data);
    if (new TextEncoder().encode(body).length > 1950000)
        return send({ error: 'Campaign exceeds storage limit. Back up and split the audience.' }, 413);
    const owner = user.userId, id = data.id, db = env.DB!, time = new Date().toISOString();
    const stmt = rev === 0 ? db.prepare('INSERT OR IGNORE INTO catalyst_campaigns(owner,campaign,revision,updated,payload) VALUES (?,?,1,?,?)').bind(owner, id, time, body) : db.prepare('UPDATE catalyst_campaigns SET revision=revision+1,updated=?,payload=? WHERE owner=? AND campaign=? AND revision=?').bind(time, body, owner, id, rev);
    const r = await stmt.run();
    if (r.meta.changes !== 1)
        return send({ error: 'Another copy is newer. Save a backup and refresh.' }, 409);
    return send({ rev: rev + 1, updated: time });
}
