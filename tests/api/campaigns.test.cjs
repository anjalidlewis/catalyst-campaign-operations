'use strict';
// Offline contract tests only. Calls actual GET/POST functions with local Request
// objects. No HTTP server/network. DB schema comes straight from Drizzle SQL.
const { readFileSync, readdirSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const { DatabaseSync } = require('node:sqlite');
const { AsyncLocalStorage } = require('node:async_hooks');
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const site = 'services/campaigns';
const userScope = new AsyncLocalStorage();
const db = new DatabaseSync(':memory:');
for (const f of readdirSync(site + '/migrations').filter(n => n.endsWith('.sql')).sort()) {
    db.exec(readFileSync(site + '/migrations/' + f, 'utf8'));
}
after(() => db.close());
let dbAccess = 0;
const env = { DB: { prepare(sql) {
            dbAccess++;
            const stmt = db.prepare(sql);
            return { bind(...args) {
                    return { all: async () => ({ results: stmt.all(...args) }), run: async () => ({ meta: { changes: stmt.run(...args).changes } }) };
                } };
        } } };
const route = readFileSync(site + '/app/api/campaigns/route.ts', 'utf8');
const auth = async () => userScope.getStore() ? { userId: userScope.getStore() } : null;
const source = readFileSync(site + '/lib/validate-campaign.js', 'utf8').replace('export function', 'function') + '\n' + stripTypeScriptTypes(route, { mode: 'transform' }).replace(/^import .*;$/gm, '').replace(/^export /gm, '');
const { GET, POST } = new Function('getChatGPTUser', 'env', source + '\nreturn {GET,POST}')(auth, env);
const alice = 'Alpha', bob = 'Beta';
const baseHeaders = { 'content-type': 'application/json; charset=utf-8', 'X-Catalyst': '1' };
const local = 'https://local.invalid/api/campaigns';
const key = n => 'a' + n.toString(16).padStart(16, '0');
const sample = (n, name = 'Meridian Summit') => {
    const id = key(n), region = key(2200 + n);
    return { id, name, code: 'SUMMIT', owner: 'Campaign lead', objective: 'Registrations', channel: 'Email', due: '2027-04-30T15:00', regions: [{ id: region, label: 'USA', locale: 'en-US', path: '/en-US/sessions' }], people: [], assets: [], tasks: [], sessions: [], releases: [], logs: [], archived: false, demo: false, created: "2027-01-01T00:00:00Z", updated: "2027-01-01T00:00:00Z" };
};
const get = who => userScope.run(who, () => GET());
const send = (who, body, headers = baseHeaders) => userScope.run(who, () => POST(new Request(local, { method: 'POST', headers, body })));
const post = (who, data, rev = 0, headers) => send(who, JSON.stringify({ rev, data }), headers);
const result = async (response, status) => {
    const r = await response;
    assert.equal(r.status, status);
    const cc = r.headers.get('cache-control') || '';
    assert.match(cc, /no-store/);
    assert.match(cc, /private/);
    const body = await r.json();
    if (status >= 400)
        assert.ok(body.error);
    return body;
};
const rows = async (who) => (await result(get(who), 200)).rows;
const count = () => db.prepare('SELECT COUNT(*) AS n FROM catalyst_campaigns').get().n;
const row = (owner, id) => db.prepare('SELECT revision,payload FROM catalyst_campaigns WHERE owner=? AND campaign=?').get(owner, id);
const delay = () => new Promise(r => setTimeout(r, 5));
test('anonymous read returns 401 before database access', async () => {
    const before = dbAccess;
    await result(get(null), 401);
    assert.equal(dbAccess, before);
});
test('anonymous write returns 401 before database access', async () => {
    const before = dbAccess;
    await result(post(null, sample(1)), 401);
    assert.equal(dbAccess, before);
});
test('signed-in empty account returns no campaigns', async () => assert.deepEqual(await rows(alice), []));
test('request format is checked before any insert', async () => {
    for (const h of [{}, { 'content-type': 'application/json' }, { 'X-Catalyst': '1', 'content-type': 'text/plain' }])
        await result(post(alice, sample(1), 0, h), 400);
    assert.equal(count(), 0);
});
test('new campaign creates revision 1 with a timestamp and a full JSON round trip', async () => {
    const a = sample(1, 'Conférence — Marchés 🇨🇦');
    const r = await result(post(alice, a), 200);
    assert.equal(r.rev, 1);
    assert.ok(Number.isFinite(Date.parse(r.updated)));
    assert.deepEqual(await rows(alice), [{ rev: 1, data: a }]);
    assert.equal(count(), 1);
});
test('overlapping creation does not replace an existing campaign', async () => {
    const before = row(alice, key(1));
    await result(post(alice, sample(1, 'Duplicate')), 409);
    assert.deepEqual(row(alice, key(1)), before);
});
test('a second account has an independent empty list', async () => assert.deepEqual(await rows(bob), []));
test('update without previous local revision fails without creating a row', async () => {
    const before = row(alice, key(1));
    await result(post(bob, sample(1, 'New title'), 1), 409);
    assert.deepEqual(row(alice, key(1)), before);
    assert.equal(count(), 1);
});
test('two accounts may use the same campaign ID independently', async () => {
    const a = row(alice, key(1));
    const b = sample(1, 'Beta private');
    await result(post(bob, b), 200);
    assert.deepEqual(await rows(bob), [{ rev: 1, data: b }]);
    assert.deepEqual(row(alice, key(1)), a);
});
test('current revision updates exactly one campaign for its owner', async () => {
    const a = sample(1, 'Revised title'), before = row(bob, key(1));
    a.tasks.push({ id: key(100), title: 'QA', owner: 'Lead', due: a.due, region: 'all', status: 'open', initialDue: a.due, required: true, ack: null, backup: '', blocker: '', notes: '', escalated: false, history: [] });
    const r = await result(post(alice, a, 1), 200);
    assert.equal(r.rev, 2);
    assert.deepEqual(await rows(alice), [{ rev: 2, data: a }]);
    assert.deepEqual(row(bob, key(1)), before);
});
test('stale and future writes return 409 without replacing the saved result', async () => {
    const before = row(alice, key(1));
    for (const rev of [1, 3])
        await result(post(alice, sample(1), rev), 409);
    assert.deepEqual(row(alice, key(1)), before);
});
test('two simultaneous updates from the same revision yield exactly one winner', async () => {
    const choices = [sample(1, 'Left'), sample(1, 'Right')];
    const out = await Promise.all(choices.map(x => post(alice, x, 2)));
    assert.deepEqual(out.map(r => r.status).sort(), [200, 409]);
    const winner = out.findIndex(r => r.status === 200);
    assert.deepEqual(await rows(alice), [{ rev: 3, data: choices[winner] }]);
});
test('two simultaneous creates yield exactly one winner', async () => {
    const choices = [sample(2, 'First'), sample(2, 'Second')];
    const out = await Promise.all(choices.map(x => post(alice, x, 0)));
    assert.deepEqual(out.map(r => r.status).sort(), [200, 409]);
    assert.deepEqual(JSON.parse(row(alice, key(2)).payload), choices[out.findIndex(r => r.status === 200)]);
});
test('GET orders recent changes first and preserves other campaigns', async () => {
    const prior = row(alice, key(2));
    await delay();
    const updated = sample(1, 'Latest');
    await result(post(alice, updated, 3), 200);
    assert.deepEqual((await rows(alice)).map(({ data }) => data.id), [key(1), key(2)]);
    assert.deepEqual(row(alice, key(2)), prior);
});
test('invalid revisions and required campaign fields are rejected', async () => {
    const before = count();
    for (const rev of [-1, 0.25, '0', null])
        await result(post(alice, sample(3), rev), 422);
    for (const patch of [{ id: 'x' }, { id: 'a' + '0'.repeat(41) }, { name: ' ' }, { name: null }, { regions: [] }, { people: {} }, ...['tasks', 'assets', 'sessions', 'releases', 'logs'].map(k => ({ [k]: null }))])
        await result(post(alice, { ...sample(3), ...patch }), 422);
    assert.equal(count(), before);
});
test('exact 12,000-person boundary accepted and 12,001 rejected', async () => {
    const a = sample(4);
    const person = i => ({ id: key(3000 + i), key: 'M' + i, region: a.regions[0].id, consent: 'yes' });
    a.people = Array.from({ length: 12000 }, (_, i) => person(i));
    await result(post(alice, a), 200);
    a.people.push(person(12000));
    await result(post(alice, a, 1), 422);
    const saved = row(alice, a.id);
    assert.equal(saved.revision, 1);
    assert.equal(JSON.parse(saved.payload).people.length, 12000);
});
test('oversized declared request returns 413 without accessing database', async () => {
    const before = dbAccess;
    await result(post(alice, sample(5), 0, { ...baseHeaders, 'content-length': '1960001' }), 413);
    assert.equal(dbAccess, before);
});
test('exact UTF-8 campaign storage cap accepted and one byte above rejected', async () => {
    const c = sample(5);
    c.logs = [{ at: '2027-01-01T00:00:00Z', title: 'Note', detail: 'é'.repeat(250000) }];
    const size = () => Buffer.byteLength(JSON.stringify(c), 'utf8');
    c.logs[0].detail += 'a'.repeat(1950000 - size());
    assert.equal(size(), 1950000);
    await result(post(alice, c), 200);
    c.logs[0].detail += 'b';
    assert.equal(size(), 1950001);
    await result(post(alice, c, 1), 413);
    assert.equal(row(alice, c.id).revision, 1);
});
for (const body of ['', '{', 'null']) {
    test('invalid JSON body ' + JSON.stringify(body) + ' gives a controlled client error', async () => {
        const before = count();
        const res = await send(alice, body);
        assert.ok([400, 422].includes(res.status));
        assert.equal(count(), before);
    });
}
test('reject incomplete tasks, orphan records and mismatched approvals', async () => {
    for (const patch of [{ tasks: [{ id: key(900), title: 'No owner' }] }, { people: [{ id: key(990), key: 'T1', region: key(404), consent: 'yes' }] }, { assets: [{ region: key(2208), id: key(80), qa: { version: 1 }, version: 2 }] }])
        await result(post(alice, { ...sample(8), ...patch }), 422);
});
