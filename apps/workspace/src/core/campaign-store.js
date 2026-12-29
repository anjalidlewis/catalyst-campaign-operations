const num = fmt, now = () => new Date().toISOString(), uid = () => 'a' + Array.from(crypto.getRandomValues(new Uint8Array(10)), x => x.toString(16).padStart(2, '0')).join('');
const when = s => s && Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'No date';
const localTime = d => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function validPath(v) {
    if (typeof v !== 'string' || !v || v.length > 1024 || /[\s\\<>"'\x00-\x1f]/.test(v) || !/^https:\/\/[^/]|^\/(?!\/)/i.test(v))
        return false;
    try {
        let u = new URL(v, 'https://example.org');
        return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password;
    }
    catch {
        return false;
    }
}
function toCSV(rows) {
    let protect = value => { let s = String(value ?? ''); if (/^\s*[-+=@＝＋－＠]|^[\t\r\n]/.test(s))
        s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    return rows.map(r => r.map(protect).join(',')).join('\r\n') + '\r\n';
}
function csvFile(name, rows) {
    download(name, '\uFEFF' + toCSV(rows), 'text/csv;charset=utf-8');
}
const storeName = 'campaigns', endpoint = '/api/campaigns', hosted = /*HOSTED*/false && location.protocol.startsWith('http') && !document.getElementById('offline-build');
let db, mode = 'starting', data = [], active = '', page = 'overview', working = 0, saveChain = Promise.resolve(), previous = '', fatal = '', archiveView = false;
const revisions = new Map(), failures = new Map(), C = () => data.find(c => c.id === active);
function makeCampaign(fields) {
    const at = now();
    return { id: uid(), demo: false, archived: false, created: at, updated: at, people: [], assets: [], tasks: [], sessions: [], releases: [], logs: [], ...fields };
}
function sample() {
    let d = new Date();
    d.setDate(d.getDate() + 5);
    d.setHours(15, 0, 0, 0);
    let c = makeCampaign({ id: 'a00000000000000000001', name: 'Meridian Summit', code: 'MS-01', demo: true, owner: 'Program lead', objective: 'Prepare session invitations across three markets. Resolve the Canada link before including that audience.', channel: 'Multichannel', due: localTime(d), regions: ['United States', 'United Kingdom', 'Canada'].map((label, i) => { const locale = ['en-US', 'en-GB', 'fr-CA'][i]; return { id: uid(), label, locale, path: '/' + locale + '/sessions' }; }) });
    c.people = Array.from({ length: 48 }, (_, i) => ({ id: uid(), key: 'M' + String(i + 1).padStart(5, '0'), region: c.regions[i < 22 ? 0 : i < 37 ? 1 : 2].id, consent: [20, 35, 43].includes(i) ? 'no' : [15, 40].includes(i) ? 'unknown' : 'yes' }));
    Work.seed(c);
    Events.seed(c);
    c.logs = [{ at: now(), title: 'Example prepared', detail: '48 synthetic contacts, three regional proofs and one session.' }];
    return c;
}
function openLocal() {
    return new Promise((ok, fail) => {
        const r = indexedDB.open('Catalyst-Operations-2', 1);
        r.onupgradeneeded = () => r.result.createObjectStore(storeName, { keyPath: 'id' });
        r.onerror = () => fail(r.error);
        r.onsuccess = () => { db = r.result; const q = db.transaction(storeName).objectStore(storeName).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error); };
    });
}
function saveLocal(c, rev) {
    return new Promise((ok, fail) => {
        const t = db.transaction(storeName, 'readwrite'), s = t.objectStore(storeName), q = s.get(c.id);
        let reason = 'Browser storage is full or unavailable.';
        q.onsuccess = () => { if ((q.result?.rev || 0) !== rev) {
            reason = 'Another tab has newer changes.';
            t.abort();
            return;
        } s.put({ id: c.id, data: c, rev: rev + 1 }); };
        t.oncomplete = () => ok(rev + 1);
        t.onabort = () => fail(Error(reason));
    });
}
async function persist(c) {
    const rev = revisions.get(c.id) || 0;
    if (mode === 'cloud') {
        let r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Catalyst': '1' }, body: JSON.stringify({ rev, data: c }), signal: AbortSignal.timeout(22000) });
        if (!r.ok)
            throw Error(r.status === 409 ? 'Another copy has newer changes.' : r.status === 413 ? 'Campaign too large.' : r.status === 401 ? 'Sign in again.' : 'Storage unavailable.');
        const saved = await r.json();
        if (saved.rev !== rev + 1)
            throw Error('Save could not be confirmed.');
        revisions.set(c.id, saved.rev);
    }
    else if (mode === 'local')
        revisions.set(c.id, await saveLocal(c, rev));
    else
        throw Error('Storage unavailable.');
}
function showSave() {
    const label = failures.size ? 'Unsaved changes' : working ? 'Saving…' : mode === 'cloud' ? 'Saved privately' : mode === 'local' ? 'On this device' : 'Session only';
    if ($('saveStatus')) {
        $('saveStatus').textContent = label;
        $('saveStatus').className = 'pill ' + (failures.size || mode === 'memory' ? 'bad' : working ? 'warn' : 'good');
    }
    $('storage').textContent = mode === 'cloud' ? 'Private · Signed-in storage' : mode === 'local' ? 'Browser storage · Back up before moving devices' : 'Session only · Back up before closing';
    if ($('warnings'))
        $('warnings').innerHTML = Array.from(failures, ([id, why]) => `<div class="notice row between"><span><b>${esc(data.find(c => c.id === id)?.name)} is unsaved.</b> ${esc(why)} Back up your work before refreshing.</span><div class="row"><button onclick="backup('${id}')">Back up</button><button onclick="retry('${id}')">Retry save</button></div></div>`).join('') + (fatal ? `<div class="notice">${esc(fatal)}</div>` : '');
}
function enqueue(c) {
    const snapshot = JSON.parse(JSON.stringify(c));
    working++;
    showSave();
    saveChain = saveChain.then(async () => { try {
        await persist(snapshot);
        failures.delete(c.id);
        void Live.publish(snapshot, revisions.get(c.id));
    }
    catch (e) {
        failures.set(c.id, e.message);
    }
    finally {
        working--;
        showSave();
    } });
    return saveChain;
}
function retry(id) { enqueue(data.find(c => c.id === id)); }
function invalidate(id, reason) { Work.invalidate(C(), id, reason); }
function commit(title, detail) {
    const c = C();
    c.updated = now();
    c.logs.unshift({ at: c.updated, title, detail: String(detail || '') });
    let raw = JSON.stringify(c);
    if (new TextEncoder().encode(raw).length > 1949000 || !validCampaign(c)) {
        if (previous && JSON.parse(previous).id === c.id)
            data[data.indexOf(c)] = JSON.parse(previous);
        else {
            data.splice(data.indexOf(c), 1);
            active = data.find(x => !x.archived)?.id;
            page = active ? 'overview' : 'list';
        }
        closeModal();
        refresh();
        modal('Change could not be saved', `<p>${new TextEncoder().encode(raw).length > 1949000 ? 'This campaign exceeds 1.95 MB. Split the list across campaigns.' : 'Some records are incomplete or inconsistent. Review your last entry.'} Your previous version is intact.</p>`);
        return false;
    }
    closeModal();
    refresh();
    enqueue(c);
    toast(title);
    return true;
}
function backup(id = active) {
    const c = data.find(x => x.id === id);
    if (c)
        download(c.code + '-backup.json', JSON.stringify({ format: 'catalyst-ops-2', campaign: c }), 'application/json');
}
let restoring;
$('backupfile').onchange = async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file)
        return;
    try {
        if (file.size > 2e6)
            throw Error();
        const b = JSON.parse(await file.text());
        if (b.format !== 'catalyst-ops-2' || !validCampaign(b.campaign))
            throw Error();
        restoring = b.campaign;
        modal('Restore a copy', `<div class="stack"><h3>${esc(restoring.name)}</h3><p>${num(restoring.people.length)} contacts · ${num(restoring.releases.length)} preparation records</p><p>The original stays intact. Restoring preserves past exports and resets proof approvals so you can verify the imported list. Cross-campaign duplicates are possible. Use only your own trusted backups.</p><button class="primary" onclick="restoreCopy()">Restore as new campaign</button></div>`);
    }
    catch {
        modal('Unable to restore', '<p>Choose a valid Catalyst Workspace JSON backup under 2 MB. The training lab uses a separate file format. Your campaigns are unchanged.</p>');
    }
};
function freeCode(prefix) { let n = 1; while (data.some(x => x.code === prefix.slice(0, 16) + '-' + n))
    n++; return prefix.slice(0, 16) + '-' + n; }
function restoreCopy() {
    if (!restoring)
        return;
    let c = restoring;
    restoring = null;
    c.id = uid();
    c.archived = false;
    c.code = freeCode(c.code);
    c.name = (c.name.slice(0, 69) + ' · Restored');
    c.regions.forEach(r => Work.invalidate(c, r.id, 'Restored from backup'));
    start(c, 'Backup restored', 'New campaign copy · ' + c.code);
}
function start(c, title, detail) { data.unshift(c); active = c.id; page = 'overview'; archiveView = false; commit(title, detail); window.scrollTo(0, 0); }
window.addEventListener('beforeunload', e => { if (working || failures.size) {
    e.preventDefault();
    e.returnValue = '';
} });
async function init() {
    $('main').innerHTML = '<div class="panel">Opening Catalyst…</div>';
    let rows = [];
    if (hosted) {
        try {
            const r = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(13000) });
            if (!r.ok)
                throw Error();
            rows = (await r.json()).rows;
            if (!Array.isArray(rows))
                throw Error();
            mode = 'cloud';
        }
        catch {
            fatal = 'Private storage could not be reached. This device is using a separate offline workspace. Refresh after signing in. Local changes never sync automatically.';
        }
    }
    if (mode !== 'cloud') {
        try {
            rows = await openLocal();
            mode = 'local';
        }
        catch {
            mode = 'memory';
            fatal = 'Browser storage is unavailable. Export a backup before closing this tab.';
        }
    }
    for (const row of rows) {
        if (!validCampaign(row.data)) {
            fatal = 'A saved record needs review and has been left unchanged.';
            continue;
        }
        data.push(row.data);
        revisions.set(row.data.id, row.rev);
    }
    if (!rows.some(r => r.data?.id === 'a00000000000000000001')) {
        const demo = sample();
        if (rows.length)
            demo.updated = '2000-01-01T00:00:00.000Z';
        data.push(demo);
    }
    data.sort((a, b) => b.updated.localeCompare(a.updated));
    active = data.find(x => !x.archived && !x.demo)?.id;
    page = 'list';
    refresh();
}
