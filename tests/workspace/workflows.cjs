'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const target = path.resolve(process.argv[2] || 'dist/combined.js');
let source = fs.readFileSync(target, 'utf8');
if (/\.html?$/i.test(target)) {
    const script = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x => x[1]).find(s => s.includes('function validCampaign('));
    assert(script, 'Find the bundled workspace script');
    source = script;
}
source = source.replace(/^\s*init\(\)\.catch\(.*$/m, '');
const ui = new Map();
function node(id = '') {
    const classes = new Set(), attrs = new Map();
    return { id, open: false, value: '', checked: false, scrollTop: 0, textContent: '', innerHTML: '', style: { setProperty() { }, removeProperty() { } }, dataset: {}, children: [],
        focus() { }, blur() { }, scrollIntoView() { }, scrollTo() { }, showModal() { this.open = true; }, close() { this.open = false; }, remove() { }, append() { }, select() { },
        setAttribute(k, v) { attrs.set(k, v); }, getAttribute(k) { return attrs.get(k); }, removeAttribute(k) { attrs.delete(k); },
        addEventListener() { }, removeEventListener() { }, querySelector: () => null, querySelectorAll: () => [],
        classList: { add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k), toggle(k, on) { if (on ?? !classes.has(k)) {
                classes.add(k);
                return true;
            } classes.delete(k); return false; } } };
}
const doc = { body: node(), documentElement: node(), querySelector() { return null; }, querySelectorAll() { return []; }, createElement: node, addEventListener() { }, removeEventListener() { }, getElementById(id) { if (!ui.has(id))
        ui.set(id, node(id)); return ui.get(id); } };
const loc = { protocol: 'file:', hash: '', pathname: '/workspace.html', href: 'file:///workspace.html' };
const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
Object.assign(globalThis, { window: globalThis, document: doc, localStorage: storage, sessionStorage: storage, location: loc, addEventListener() { }, removeEventListener() { }, scrollTo() { }, requestAnimationFrame(fn) { fn(); }, matchMedia() { return { matches: false, addEventListener() { } }; }, innerWidth: 1400, innerHeight: 1000, history: { pushState() { }, replaceState() { } }, fetch() { throw Error('Network disabled in local tests'); } });
async function exercise() {
    const output = [], committed = [], revision = new Map(), act = { preventDefault() { }, stopPropagation() { } };
    const set = (fields, prefix = '') => Object.entries(fields).forEach(([k, v]) => { const el = $(prefix + k); if (typeof v === 'boolean')
        el.checked = v;
    else
        el.value = v; });
    const tset = fields => set(fields, 'wk-');
    const current = () => JSON.stringify(C());
    let steps = 0;
    const check = (desc, fn) => { try {
        fn();
        steps++;
        console.log('PASS ' + desc);
    }
    catch (e) {
        console.error('FAILED ' + desc);
        throw e;
    } };
    saveLocal = async (c, rev) => { assert.equal(revision.get(c.id) || 0, rev); revision.set(c.id, rev + 1); committed.push(structuredClone(c)); return rev + 1; };
    download = (name, txt, type) => output.push({ name, txt, type });
    const initCampaign = sample(), seedBefore = JSON.stringify(initCampaign);
    data.push(initCampaign);
    active = initCampaign.id;
    mode = 'local';
    const whenDue = '2028-03-20T15:00';
    const markets = [{ id: uid(), label: 'United States', locale: 'en-US', path: '/us/sessions' }, { id: uid(), label: 'Canada', locale: 'fr-CA', path: '/ca/seances' }];
    const marketNode = market => ({ dataset: { id: market.id }, querySelector: s => ({ value: market[s.replace('.market-', '')] }) });
    check('workspace routes and tools open without changing campaign', () => {
        for (const key of ['list', 'overview', 'audience', 'work', 'events', 'desk', 'report']) {
            go(key);
            assert.equal(page, key);
            assert($('main').innerHTML.length > 160, key);
        }
        go('work', 'tasks');
        go('work', 'proofs');
        go('overview');
        for (const invoke of [more, help, restoreDialog, () => editor('copy'), () => editor('edit')]) {
            invoke();
            assert($('dialog').open);
            assert($('dialog').innerHTML.length > 110);
            closeModal();
        }
        assert.equal(current(), seedBefore);
    });
    editor();
    set({ cname: 'Summit <Pilot> & Launch', ccode: 'pilot-27', owner: 'Program operator', objective: 'Invite partner audiences to the spring launch.', channel: 'Multichannel', due: whenDue });
    check('reject ambiguous market aliases and invalid destinations', () => {
        const bad = [markets[0], { ...markets[1], locale: 'en-US' }];
        $('regions').children = bad.map(marketNode);
        saveBrief(act, false);
        assert.equal(data.length, 1);
        $('regions').children = [{ ...markets[0], path: 'http://invalid.example' }].map(marketNode);
        saveBrief(act, false);
        assert.equal(data.length, 1);
    });
    $('regions').children = markets.map(marketNode);
    saveBrief(act, false);
    const c = C();
    check('create a separate two-market campaign and escape the campaign name', () => {
        assert.equal(data.length, 2);
        assert(!c.demo);
        assert.equal(c.code, 'PILOT-27');
        assert.equal(c.regions.length, 2);
        assert.deepEqual(c.people, []);
        assert.equal(rollup().prepared, 0);
        assert(!$('main').innerHTML.includes('Summit <Pilot>'));
        assert(validCampaign(c));
    });
    const csv = 'contact_id,market,consent\r\nM001,en-US,yes\r\nM002,United States,yes\r\nM003,fr-CA,yes\r\nM004,Canada,unknown\r\nm002,en-US,no\r\nM005,United States,yes\r\nM006,Canada,yes';
    go('audience');
    check('a malformed file never commits and an edited preview requires another review', () => {
        Audience.openImport();
        set({ auPaste: 'contact_id,market,consent\nM007,Canada,yes\nM008,Spain,yes' });
        Audience.preview();
        Audience.apply();
        assert.equal(c.people.length, 0);
        set({ auPaste: csv });
        Audience.preview();
        set({ auPaste: csv + '\nM007,United States,yes' });
        Audience.apply();
        assert.equal(c.people.length, 0);
    });
    check('apply six unique IDs with restrictive consent, then replay safely', () => {
        set({ auPaste: csv });
        Audience.preview();
        Audience.apply();
        assert.equal(c.people.length, 6);
        assert.equal(c.people.find(p => p.key === 'M002').consent, 'no');
        assert.equal(rollup().suppressed, 2);
        assert.equal(rollup().held, 4);
        const before = current();
        Audience.openImport();
        set({ auPaste: csv });
        Audience.preview();
        Audience.apply();
        assert.equal(current(), before);
        closeModal();
    });
    const proof = (i, target) => { Work.edit(i); tset({ subject: i ? 'Choisissez votre séance' : 'Choose a session', body: i ? 'Découvrez le programme.' : 'Explore the agenda, "Spring Edition".', owner: 'Production lead', due: whenDue, target, change: 'Correct market-specific link.' }); Work.saveProof(i); };
    const decision = (i, kind, version, checked = true) => { Work.review(i, kind); tset({ by: kind === 'qa' ? 'QA lead' : 'Campaign owner', reason: 'Verified the copy, language and destination.', confirm: checked }); Work.decide(i, kind, version); };
    go('work', 'proofs');
    check('proof QA blocks stale versions, unchecked review and approval before QA', () => {
        proof(0, markets[0].path);
        decision(0, 'approve', 1);
        decision(0, 'qa', 1, false);
        decision(0, 'qa', 2);
        assert.equal(c.assets[0].qa, null);
        assert.equal(c.assets[0].approval, null);
        assert.equal(rollup().ready, 0);
        decision(0, 'qa', 1);
        decision(0, 'approve', 1);
        assert.equal(rollup().ready, 2);
    });
    check('a mismatched Canada proof stays held until a revised proof passes its own QA', () => {
        proof(1, '/ca/old');
        decision(1, 'qa', 1);
        assert.equal(c.assets[1].qa, null);
        assert.equal(rollup().held, 2);
        proof(1, markets[1].path);
        assert.equal(c.assets[1].version, 2);
        assert.equal(c.assets[1].history.length, 1);
        decision(1, 'qa', 2);
        decision(1, 'approve', 2);
        assert.equal(rollup().ready, 4);
    });
    go('work', 'tasks');
    const taskAction = (k) => { Work.act(0, k); tset({ reason: 'Verified with event host.', backup: 'Backup owner' }); Work.saveAction(0, k); };
    check('required task blocks only Canada, escalation resets receipt, completion needs acknowledgement', () => {
        Work.editTask();
        tset({ title: 'Validate French invitation', owner: 'Localization lead', backup: 'Backup owner', due: whenDue, notes: 'Final host confirmation', region: markets[1].id, required: true });
        Work.saveTask(-1);
        assert.equal(c.tasks.length, 1);
        assert.equal(rollup().ready, 2);
        taskAction('ack');
        taskAction('block');
        taskAction('finish');
        assert.equal(c.tasks[0].status, 'blocked');
        taskAction('escalate');
        assert.equal(c.tasks[0].ack, null);
        assert.equal(c.tasks[0].owner, 'Backup owner');
        taskAction('unblock');
        taskAction('finish');
        assert.equal(c.tasks[0].status, 'open');
        assert.equal(rollup().held, 2);
        closeModal();
    });
    go('desk');
    document.querySelectorAll = s => s.includes('releasePick') ? markets.map(r => ({ value: r.id })) : [];
    assert.equal(picks().length, 1);
    confirmExport();
    set({ operator: 'Release owner', why: 'First eligible wave', verified: false });
    await prepareFile(act);
    assert.equal(c.releases.length, 0);
    assert.equal(output.length, 0);
    set({ verified: true });
    await prepareFile(act);
    check('release includes exactly two eligible US IDs and escapes CSV content', () => {
        assert.equal(output.length, 1);
        assert.equal(c.releases.length, 1);
        assert.equal(c.releases[0].region, markets[0].id);
        const file = output[0].txt;
        assert(file.includes('M001'));
        assert(file.includes('M005'));
        assert(!/M00[2346]/.test(file));
        assert(file.includes('""Spring Edition""'));
        assert.equal(rollup().prepared, 2);
        assert.equal(rollup().ready, 0);
        assert.equal(rollup().covered, 0);
        assert.equal(rollup().delivered, 0);
    });
    check('reject impossible delivery totals, record results and reconcile corrections', () => {
        outcome(0);
        set({ delivered: '3', evidence: 'External results' });
        record(act, 0);
        assert(!c.releases[0].result);
        set({ delivered: '2' });
        record(act, 0);
        assert.equal(rollup().delivered, 2);
        assert.equal(rollup().covered, 2);
        outcome(0);
        set({ delivered: '1', evidence: 'Correction after reconciliation' });
        record(act, 0);
        assert.equal(rollup().delivered, 1);
        assert.equal(rollup().covered, 2);
    });
    go('work', 'tasks');
    taskAction('ack');
    taskAction('finish');
    assert.equal(rollup().ready, 2);
    go('desk');
    confirmExport();
    set({ operator: 'Release owner', why: 'Canada confirmed', verified: true });
    await prepareFile(act);
    await prepareFile(act);
    check('completing the blocker unlocks Canada without repeating any prior ID', () => {
        assert.equal(output.length, 2);
        assert.equal(c.releases.length, 2);
        assert.equal(rollup().prepared, 4);
        assert.equal(rollup().covered, 2);
        assert.equal(new Set(c.releases.flatMap(r => r.ids)).size, 4);
        assert.equal(picks().length, 0);
        assert(output[1].txt.includes('M003'));
        assert(output[1].txt.includes('M006'));
        assert(!/M00[1245]/.test(output[1].txt));
    });
    go('audience');
    Audience.openImport();
    set({ auPaste: 'contact_id,market,consent\nM003,Canada,no' });
    Audience.preview();
    Audience.apply();
    await repeatExport(0);
    assert.equal(output.length, 2);
    go('work', 'proofs');
    decision(1, 'qa', 2);
    decision(1, 'approve', 2);
    await repeatExport(0, true);
    await repeatExport(0);
    check('post-release withdrawal protects re-exports while preserving original receipts', () => {
        assert.equal(c.releases[0].ids.length, 2);
        assert.equal(output.length, 3);
        assert(!output.at(-1).txt.includes('M003'));
        assert(output.at(-1).txt.includes('M006'));
        assert(!$('csvView').value.includes('M003'));
        assert($('csvView').value.includes('M006'));
        assert.equal(rollup().prepared, 4);
    });
    closeModal();
    go('report');
    reportCSV();
    backup();
    const original = current(), json = output.at(-1).txt, broken = JSON.parse(json);
    const upload = async (text) => await $('backupfile').onchange({ target: { files: [new Blob([text])] } });
    broken.campaign.releases[0].ids.push(broken.campaign.releases[1].ids[0]);
    await upload(JSON.stringify(broken));
    check('reject a corrupted backup without changing the original', () => { assert.equal(data.length, 2); assert.equal(current(), original); assert(!restoring); });
    await upload(json);
    assert.equal(data.length, 2);
    restoreCopy();
    check('restore creates an independent campaign, retains receipts, resets sign-offs, keeps originals', () => {
        assert.equal(data.length, 3);
        assert.notEqual(C().id, c.id);
        assert.notEqual(C().code, c.code);
        assert.equal(C().people.length, 6);
        assert(C().assets.every(x => !x.approval && !x.qa));
        assert.equal(rollup().prepared, 4);
        assert.equal(rollup().delivered, 1);
        assert.equal(JSON.stringify(c), original);
        assert.equal(JSON.stringify(initCampaign), seedBefore);
    });
    await saveChain;
    check('all writes are serial, valid, isolated and free of save errors', () => {
        assert.equal(failures.size, 0);
        assert.equal(working, 0);
        assert(committed.length >= 17);
        assert(committed.every(row => validCampaign(row)));
        assert.equal(revision.size, 2);
        assert(!revision.has(initCampaign.id));
        assert.equal(JSON.stringify(committed.at(-1)), current());
    });
    console.log('Passed ' + steps + ' workflow checks · ' + committed.length + ' snapshots · ' + output.length + ' exports. Storage and downloads were stubbed.');
}
new Function('assert', source + '\n;return (' + exercise.toString() + ')().finally(()=>{if(typeof toastTimer!=="undefined")clearTimeout(toastTimer)})')(assert).catch(e => { console.error(e); process.exitCode = 1; });
