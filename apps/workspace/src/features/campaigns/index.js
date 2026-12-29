const field = (id, label, v = '', max = 80, type = 'text') => `<label class="field">${label}<input id="${id}" type="${type}" maxlength="${max}" value="${esc(v)}" required></label>`;
const get = id => $(id).value.trim();
const inlineError = s => { $('formError').textContent = s; $('formError').focus(); };
const errorBox = '<div id="formError" class="badtxt" role="alert" tabindex="-1"></div>';
function regionInputs(r, existing) {
    let locked = existing && ['assets', 'tasks', 'people', 'releases'].some(k => C()[k].some(x => x.region === r.id));
    return `<div class="inset stack regionEdit" data-id="${r.id}"><div class="grid2"><label class="field">Market name<input maxlength="44" class="market-label" placeholder="Canada" value="${esc(r.label)}" required></label><label class="field">Locale<input maxlength="22" class="market-locale" placeholder="en-CA" value="${esc(r.locale)}" required></label></div><label class="field">Approved destination<input maxlength="400" class="market-path" placeholder="https://example.org/register or /register" value="${esc(r.path)}" required></label>${locked ? '<span class="small muted">Used by linked records</span>' : '<button type="button" class="link sm" onclick="removeRegion(this)">Remove market</button>'}</div>`;
}
function removeRegion(button) { if ($('regions').children.length > 1)
    button.closest('.regionEdit').remove();
else
    inlineError('Keep at least one market.'); }
function addRegion() {
    $('regions').insertAdjacentHTML('beforeend', regionInputs({ id: uid(), label: '', locale: '', path: '' }, false));
    $('regions').lastElementChild.querySelector('input').focus();
}
function editor(kind = 'new') {
    const edit = kind === 'edit', copy = kind === 'copy', c = edit || copy ? C() : null;
    let d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(12, 0, 0, 0);
    modal(edit ? 'Campaign settings' : copy ? 'Reuse this brief' : 'New campaign', `<form id="brief" onsubmit="saveBrief(event,${edit})" class="stack">
 ${copy ? '<div class="notice">Only the brief and market requirements carry over. Contacts, tasks, approvals and results start empty.</div>' : ''}
 ${field('cname', 'Campaign name', copy ? c.name.slice(0, 70) + ' · Copy' : c?.name)}
 <div class="grid2">${field('ccode', 'Campaign code', edit ? c.code : freeCode(copy ? c.code : 'CP'), 22)}
 <label class="field">Channel<select id="channel">${['Email', 'Event', 'Media', 'Multichannel'].map(x => `<option ${x === c?.channel ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
 <div class="grid2">${field('owner', 'Campaign owner', c?.owner)}${field('due', 'Due · local time', edit ? c.due : localTime(d), 30, 'datetime-local')}</div>
 <label class="field">Objective<textarea rows="2" id="objective" maxlength="500" placeholder="What should this campaign achieve?" required>${esc(c?.objective)}</textarea></label>
 <div><h3>Markets and destinations</h3><p class="small">The audience file uses the market name or locale. Each must identify one market.</p></div>
 <div class="stack" id="regions">${(c?.regions || [{ id: uid(), label: 'United States', locale: 'en-US', path: '' }]).map(r => regionInputs(copy ? { ...r, id: uid() } : r, edit)).join('')}</div>
 <button type="button" onclick="addRegion()">${icon('plus')} Add market</button>
 ${edit ? '<span class="small muted">Brief changes reset all proof reviews. Market changes reset only the affected review. Existing exports stay on file.</span>' : ''}
 ${errorBox}<div class="row"><button class="primary" id="createCampaign">${edit ? 'Save changes' : 'Create campaign'}</button><button type="button" onclick="closeModal()">Cancel</button></div></form>`);
}
function saveBrief(e, edit) {
    e.preventDefault();
    const c = edit ? C() : null, code = get('ccode').toUpperCase(), name = get('cname'), owner = get('owner'), objective = get('objective'), channel = get('channel'), due = get('due');
    if (!/^[A-Z0-9][A-Z0-9_-]{0,21}$/.test(code) || data.some(x => x !== c && x.code === code))
        return inlineError('Use a unique code with letters, numbers, underscores or hyphens.');
    if (!name || !owner || !objective || !Number.isFinite(Date.parse(due)))
        return inlineError('Complete the campaign brief.');
    const regions = Array.from($('regions').children, x => ({ id: x.dataset.id, label: x.querySelector('.market-label').value.trim(), locale: x.querySelector('.market-locale').value.trim(), path: x.querySelector('.market-path').value.trim() }));
    const unique = new Set();
    for (const r of regions) {
        if (!r.label || !validPath(r.path) || !(/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(r.locale)))
            return inlineError('Use a market name, locale such as en-US, and a valid HTTPS address or site path.');
        for (const k of new Set([r.label.toLowerCase(), r.locale.toLowerCase()])) {
            if (unique.has(k))
                return inlineError('A market name or locale appears in another market.');
            unique.add(k);
        }
    }
    const brief = { name, owner, objective, code, due, channel };
    if (!edit)
        return start(makeCampaign({ ...brief, regions }), 'Campaign created', code + ' · ' + owner + ' · ' + regions.length + ' markets');
    const all = Object.keys(brief).some(k => c[k] !== brief[k]);
    for (const r of regions)
        if (all || JSON.stringify(r) !== JSON.stringify(c.regions.find(x => x.id === r.id)))
            invalidate(r.id, 'Campaign requirements changed.');
    Object.assign(c, brief, { regions });
    commit('Brief updated', code + ' · ' + owner + ' · ' + regions.length + ' markets');
}
function toggleArchive(id) {
    active = id;
    const c = C();
    c.archived = !c.archived;
    page = 'list';
    archiveView = c.archived;
    commit(c.archived ? 'Campaign archived' : 'Campaign reactivated', c.code);
    if (c.archived)
        active = data.find(x => !x.archived)?.id;
    refresh();
}
function openCampaign(id) { active = id; go('overview'); }
function listView() {
    return `<div class="directory"><div class="row between sectionhead"><div><h1>Campaigns</h1><p>Manage campaign briefs, production and release decisions.</p></div><div class="row"><button onclick="restoreDialog()">${icon('upload', 16)} Restore backup</button><button class="primary" id="newCampaign" onclick="editor()">${icon('plus', 17)} New campaign</button></div></div>
 <div id="liveStrip">${Live.strip()}</div>
 ${!archiveView && !data.some(c => !c.archived && !c.demo) ? `<section class="launchStart"><div><p class="label">Campaign studio</p><h2>Plan your first launch</h2><p>Start with a deadline and a market. Import a CSV when you’re ready to check permissions and review proofs.</p><button class="primary" onclick="editor()">${icon('plus')} Create a brief</button></div><div class="launchArt" aria-hidden="true">${spin}</div></section>` : ''}
 <div class="row between filters"><div class="tabs"><button class="${archiveView ? '' : 'active'}" onclick="archiveView=false;refresh()">Active · ${data.filter(c => !c.archived && !c.demo).length}</button><button class="${archiveView ? 'active' : ''}" onclick="archiveView=true;refresh()">Archived · ${data.filter(c => c.archived && !c.demo).length}</button></div><label class="searchPlace">${icon('search')}<input type="search" aria-label="Search campaigns" placeholder="Search campaigns" oninput="listCards(this.value)"></label></div>
 <div id="cards" class="directoryList"></div></div>`;
}
function listCards(q = '') {
    $('cards').innerHTML = data.filter(c => !c.demo && c.archived === archiveView && [c.name, c.code, c.owner].some(s => s.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.updated.localeCompare(a.updated)).map(c => {
        const { ready, held } = rollup(c);
        return `<article class="fileRow">${cover(c)}<div class="fileTitle"><button class="link" onclick="${c.archived ? `toggleArchive('${c.id}')` : `openCampaign('${c.id}')`}">${esc(c.name)}</button><small>${esc(c.code)} · ${c.demo ? 'Example · ' : ''}${esc(c.owner)} · ${esc(c.channel)}</small></div><div><b>${num(c.people.length)} contacts</b><small>${num(ready)} ready · ${num(held)} held</small></div><div><b>Due ${shortDate(c.due, true)}</b><small>${c.regions.length} market${c.regions.length === 1 ? '' : 's'}</small></div><div class="row">
 ${c.archived ? `<button class="sm" onclick="toggleArchive('${c.id}')">Reactivate</button>` : `<button class="sm" onclick="openCampaign('${c.id}')">Open</button>`}
 <button title="Back up campaign" class="square ghost" aria-label="Back up ${esc(c.name)}" onclick="backup('${c.id}')">${icon('download')}</button>${c.archived ? '' : `<button class="sm ghost" onclick="archivePrompt('${c.id}')">Archive</button>`}
 </div></article>`;
    }).join('') || (q || archiveView ? '<div class="inset">No matching campaigns.</div>' : '');
    const examples = data.filter(c => c.demo && c.archived === archiveView && c.name.toLowerCase().includes(q.toLowerCase()));
    if (examples.length)
        $('cards').innerHTML += '<div class="practiceLabel">Practice · Example data</div>' + examples.map(c => `<div class="row between practiceLine"><b>${esc(c.name)}</b><button class="sm" onclick="${c.archived ? 'toggleArchive' : 'openCampaign'}('${c.id}')">${c.archived ? 'Reactivate' : 'Open example'}</button></div>`).join('');
}
function archivePrompt(id) {
    const target = data.find(c => c.id === id);
    modal('Archive campaign', `<div class="stack"><p>Move <b>${esc(target.name)}</b> to Archived? All campaign records will be preserved. You can reactivate it from the campaign list.</p><div class="row"><button class="primary" onclick="toggleArchive('${target.id}')">Archive campaign</button><button onclick="closeModal()">Cancel</button></div></div>`);
}
function more() {
    const controls = [['boxes', 'All campaigns', "go('list')"], ['plus', 'New campaign', 'editor()']];
    if (Live.enabled())
        controls.push(['cloud', 'Firebase launch board', 'Live.open()']);
    if (C())
        controls.push(['edit', 'Edit brief', "editor('edit')"], ['file-text', 'Reuse this brief', "editor('copy')"], ['download', 'Back up campaign', 'backup()']);
    controls.push(['upload', 'Restore a backup', 'restoreDialog()'], ['play', 'Training lab', 'training()'], ['cloud', 'Storage and backup', 'utilities()'], ['info', 'How it works', 'help()']);
    modal('Workspace tools', `<div class="toolGrid">${C() ? `<div class="routeGrid">${Object.entries(routes).slice(0, 6).map(([k, [title, ico]]) => `<button class="${page === k ? 'current' : ''}" onclick="go('${k}')">${icon(ico, 16)} ${title}</button>`).join('')}</div>` : ''}
 ${controls.map(([i, t, cmd]) => `<button class="menurow" onclick="${cmd}">${icon(i)}${t}</button>`).join('')}</div>`);
}
function help() {
    modal('How to use Catalyst', `<div class="stack">
 <div><h3>1 · Create a brief</h3><p>Use New campaign to start empty. Set an owner, deadline and approved link for each market. Deadlines use your device’s local clock.</p></div>
 <div><h3>2 · Import your audience</h3><p>Use anonymous contact IDs like M0042, a market and explicit consent. Keep names, addresses and your ID lookup in your own separate system.</p></div>
 <div><h3>3 · Prepare and review</h3><p>In Production, assign tasks, record receipts and review each market’s proof. QA compares destination text. Verify the actual page and copy yourself. Names record responsibility in this single-user workspace.</p></div>
 <div><h3>4 · Prepare a handoff</h3><p>Release desk exports eligible IDs and approved copy. Check consent again in your sending platform. No email is sent here. Report only confirmed results. Backups and CSVs contain project data, so store them privately.</p></div>
 <div><h3>5 · Track participation</h3><p>Use Events for booking, attendance and follow-up lists. Reports separates recorded attendance from manual delivery totals.</p></div>
 <div class="inset"><b>Storage</b><p>${mode === 'cloud' ? 'Saved to your private account after each confirmed change. Reload to see edits from another device. Work in one tab at a time.' : 'This browser keeps offline data separately. Export a backup before moving, clearing or renaming your file.'} Training lab uses its own simulation and browser storage.</p></div>
 </div>`);
}
function restoreDialog() {
    modal('Restore a backup', `<div class="stack"><p>Choose a Catalyst Workspace JSON backup or paste the entire backup below. Restoring always creates a separate campaign.</p><button onclick="$('backupfile').click()">Choose JSON file</button>
 <label class="field">Backup text<textarea spellcheck="false" rows="7" id="backupText"></textarea></label>
 <button class="primary" onclick="readBackupText()">Review pasted backup</button></div>`);
}
function readBackupText() {
    const file = new Blob([$('backupText').value], { type: 'application/json' });
    $('backupfile').onchange({ target: { value: '', files: [file] } });
}
