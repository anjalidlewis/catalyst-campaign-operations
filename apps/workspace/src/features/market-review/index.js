let reviewId = '', reviewOwner = '', marketView = 'all', reviewMode = 'proof', holdOrder = [];
function selectedReview() {
    const c = C(), summary = rollup(c), rows = summary.rows;
    if (reviewOwner !== active) {
        reviewOwner = active;
        marketView = 'all';
        reviewId = '';
        reviewMode = 'proof';
        holdOrder = [...rows].sort((x, y) => (y.status === 'Held') - (x.status === 'Held')).map(r => r.id);
    }
    const shown = rows.filter(r => marketView === 'all' || r.status === marketView).sort((x, y) => (holdOrder.indexOf(x.id) < 0 ? 1e4 : holdOrder.indexOf(x.id)) - (holdOrder.indexOf(y.id) < 0 ? 1e4 : holdOrder.indexOf(y.id)));
    if (!shown.length) {
        marketView = 'all';
        return selectedReview();
    }
    const r = shown.find(m => m.id === reviewId) || shown[0];
    reviewId = r.id;
    return { c, ...summary, shown, r, i: rows.indexOf(r), a: c.assets.find(x => x.region === r.id) };
}
function selectProof(id) {
    selectedReview();
    reviewId = id;
    marketView = 'all';
    reviewMode = 'proof';
    go('overview');
}
function setReview(id) {
    reviewId = id;
    reviewMode = 'proof';
    redrawReview('market-' + id);
}
function redrawReview(focusId) {
    const scroll = $('queueRows').scrollLeft || 0;
    $('studioContent').innerHTML = home();
    if ($('queueRows'))
        $('queueRows').scrollLeft = scroll;
    if (focusId)
        $(focusId)?.focus({ preventScroll: true });
    const current = $('market-' + reviewId);
    if (current && window.innerWidth <= 810) {
        const sc = $('queueRows');
        if (current.offsetLeft < sc.scrollLeft || current.offsetLeft + current.offsetWidth > sc.clientWidth + sc.scrollLeft)
            sc.scrollLeft = current.offsetLeft - 4;
    }
}
function switchReview(mode) { reviewMode = mode; redrawReview('rt-' + mode); }
function queueFilter() {
    const { rows } = rollup();
    const choices = ['all', ...new Set(rows.map(r => r.status))];
    modal('Filter markets', `<div class="toolGrid">${choices.map((k, i) => `<button class="menurow" data-filter="${esc(k)}" onclick="filterReview(this.dataset.filter)">${marketView === k ? icon('check-circle') : icon('globe')}<span>${k === 'all' ? 'All markets' : k}</span><b>${k === 'all' ? rows.length : rows.filter(x => x.status === k).length}</b></button>`).join('')}</div>`);
}
function filterReview(type) {
    marketView = type;
    reviewMode = 'proof';
    closeModal();
    redrawReview('filterMarket');
}
function dots(r) {
    const state = r.ready ? 'good' : r.status === 'Held' ? 'warn' : r.status === 'Prepared' ? 'blue' : '';
    return `<span class="signal ${state}"><i></i>${r.list.length ? num(r.list.length) + ' ' + (r.ready ? 'ready' : 'held') : r.status === 'Prepared' ? num(r.prepared) + ' prepared' : r.status}</span>`;
}
function countsRow(summary) {
    const { c, ready, held, suppressed, prepared } = summary, n = c.people.length;
    let items = [['Ready', ready, '#19a681'], ['Held', held, '#ec973b'], ['Suppressed', suppressed, '#a8afc2'], ['Prepared', prepared, '#6860ed']].filter(([k, v]) => v || k !== 'Prepared');
    if (!n)
        return `<div class="introSmall"><h3>Build your audience</h3><p>Import a CSV or add a contact with a unique ID.</p><button class="sm" onclick="go('audience')">${icon('users')} Add contacts</button></div>`;
    return `<div class="totals"><div class="row between"><h3>Audience</h3><button class="link" onclick="Audience.jumpTo()">${num(n)} contacts</button></div>
 <div class="distribution" aria-hidden="true">${items.filter(([k, v]) => v).map(([k, v, color]) => `<i style="flex:${v};background:${color}"></i>`).join('')}</div>
 ${items.map(([k, v, color]) => `<button class="statline" onclick="Audience.jumpTo('','${k}')" ${!v ? 'disabled' : ''}><i style="background:${color}"></i>${k}<b>${num(v)}</b></button>`).join('')}</div>`;
}
function proofArt(a, r, expanded = false) {
    if (!a)
        return '';
    return `<div class="showproof ${expanded ? 'fullproof' : ''}">${sculpture(r)}
 <div class="proofcopy"><div class="proofmeta">${icon('mail', 16)}${esc(r.locale)} <i></i> Version ${a.version}</div>
 <h3 dir="auto">${esc(a.subject)}</h3><div dir="auto" class="creativeBody">${esc(a.body)}</div></div>
 ${expanded ? '' : `<button class="glass" onclick="expandProof()" title="Open full proof" aria-label="Open full proof">${icon('expand', 17)}</button>`}
 </div>`;
}
function expandProof() {
    const { a, r, i } = selectedReview();
    if (!a)
        return;
    modal(r.label + ' · Proof v' + a.version, `<div class="stack">${proofArt(a, r, true)}<div class="dest"><span>Proof destination</span><code>${esc(a.target)}</code></div><p>Preview styling stays in Catalyst. The handoff includes the subject, copy and destination as text.</p><button onclick="Work.edit(${i})">${icon('edit')} Revise proof</button></div>`);
}
function detailMenu() {
    const { a, i, r } = selectedReview();
    modal('Market actions', `<div class="toolGrid"><button class="menurow" onclick="Work.edit(${i})">${icon('edit')}${a ? 'Revise proof' : 'Create proof'}</button>
 ${a ? `<button class="menurow" onclick="Work.history(${i})">${icon('history')} Version history</button>${!a.returned ? `<button class="menurow" onclick="Work.review(${i},'return')">${icon('refresh-cw')} Return for changes</button>` : ''}` : ''}
 <button class="menurow" onclick="closeModal();Audience.jumpTo('${r.id}')">${icon('users')} View contacts</button>
 <button class="menurow" onclick="editor('edit')">${icon('settings')} Edit requirements</button></div>`);
}
function destinationCard({ r, a, i }) {
    const wrong = a.target !== r.path, open = r.gate.reason.startsWith('Required'), outdated = a.expectedPath !== r.path || r.locale !== a.locale;
    const revise = wrong || outdated || a.returned || r.gate.reason === 'Incomplete proof';
    const action = revise ? ['Revise proof', `Work.edit(${i})`, 'pencil'] : !a.qa ? ['Review QA', `Work.review(${i},'qa')`, 'checkList'] : !a.approval ? ['Sign off', `Work.review(${i},'approve')`, 'check-circle'] : open ? ['View tasks', "go('work','tasks')", 'production'] : r.ready ? ['Review release', "go('desk')", 'release'] : r.prepared ? ['Handoff history', "go('desk')", 'history'] : ['View audience', `Audience.jumpTo('${r.id}')`, 'users'];
    const title = wrong ? 'Destination mismatch' : outdated ? 'Requirements changed' : a.returned ? 'Returned for changes' : open ? 'Required work open' : !a.qa ? 'Ready for QA' : !a.approval ? 'Sign-off required' : r.ready ? 'Ready for release' : r.prepared ? 'Handoff prepared' : 'Proof approved';
    const count = r.list.length;
    const desc = count ? num(count) + (count === 1 ? ' contact ' : ' contacts ') + (r.ready ? 'ready' : 'held') : '';
    return `<div class="compare ${revise || open ? 'issue' : 'clear'}">
 <div class="compareTitle"><span class="noticeicon">${icon(revise || open ? 'alert-triangle' : a.approval ? 'check-circle' : 'checkList', 18)}</span><div><h3>${title}</h3><div class="countReason">${desc || esc(gateText(r))}${!desc ? '' : r.suppressed ? ' · ' + num(r.suppressed) + ' suppressed' : ''}</div></div>
 <button id="proofAction" class="primary" onclick="${action[1]}">${icon(action[2], 16)}${action[0]}</button></div>
 <div class="destinations">${wrong ? `<div class="dest"><span>Current link</span><code>${esc(a.target)}</code></div>` : ''}<div class="dest"><span>${wrong ? 'Approved link' : 'Approved destination'}</span><code>${esc(r.path)}</code></div></div>
 ${a.returned || a.reset ? `<p class="small">${esc(a.returned || a.reset)}</p>` : ''}</div>`;
}
function auditTrail({ r, a, i, c }) {
    const tasks = c.tasks.filter(t => t.region === 'all' || t.region === r.id), list = [];
    for (const v of [...(a?.history || []), ...(a ? [a] : [])])
        for (const note of v.changes)
            list.push({ ...note, summary: 'Proof v' + v.version });
    for (const t of tasks)
        for (const note of t.history)
            list.push({ ...note, summary: t.title });
    for (const receipt of c.releases.filter(x => x.region === r.id))
        list.push({ summary: 'Release desk', action: num(receipt.ids.length) + ' IDs prepared', reason: receipt.reason, by: receipt.owner, at: receipt.at });
    return `<div class="trail">${list.reverse().sort((p, q) => Date.parse(q.at) - Date.parse(p.at)).map(l => `<div class="timelineItem"><i></i><div><span>${esc(l.summary)} · ${when(l.at)}</span><h3>${esc(l.action)} · ${esc(l.by)}</h3><p>${esc(l.reason)}</p></div></div>`).join('') || '<p>Proof revisions and task history will appear here.</p>'}</div>${a ? `<button class="sm" onclick="Work.history(${i})">Compare versions</button>` : ''}`;
}
function stage(d) {
    const { c, a, r, i } = d;
    const step = (title, passed, pending) => `<div class="step ${passed ? 'complete' : ''}">${passed ? icon('check-circle') : icon('clock')}<span><b>${title}</b><small>${esc(passed || pending)}</small></span></div>`;
    const body = reviewMode === 'activity' ? auditTrail(d) : reviewMode === 'details' ? `<div class="stack marketDetails"><div><h3>Campaign objective</h3><p>${esc(c.objective)}</p></div><div class="dest"><span>Required destination</span><code>${esc(r.path)}</code></div><div><h3>Contact breakdown</h3><p>${num(r.total)} total · ${num(r.list.length)} ${r.ready ? 'ready' : 'held'} · ${num(r.suppressed)} suppressed · ${num(r.prepared)} prepared</p></div><div class="row"><button onclick="Audience.jumpTo('${r.id}')">View contacts</button><button onclick="editor('edit')">Edit brief</button></div></div>` :
        a ? `${proofArt(a, r)}${destinationCard(d)}
 <div class="signSteps">${step('Proof owner', a.owner, 'Unassigned')}${step('Quality review', a.qa?.by, 'Pending')}${step('Sign-off', a.approval?.by, 'Pending')}</div>` :
            `<div class="zeroProof"><div class="zeroIcon">${icon('file-text', 28)}</div><h3>${r.total ? 'Create the first proof' : 'Start with your audience'}</h3><p>${r.total ? 'Add the subject, copy and destination for ' + esc(r.label) + '.' : 'Import IDs, market and consent from a CSV, or create a proof first.'}</p>
 <div class="row">${r.total ? '' : `<button class="primary" onclick="go('audience');Audience.openImport()">${icon('upload')} Import CSV</button>`}<button class="${r.total ? 'primary' : ''}" onclick="Work.edit(${i})">${icon('plus')} Create proof</button></div></div>`;
    return `<article class="stage"><header class="stageTop"><div class="row activeMarket">${flag(r)}<h2>${esc(r.label)}</h2></div>
 <div class="stageTools"><div class="stageTabs">${[['proof', 'Proof'], ['details', 'Details'], ['activity', 'Activity']].map(([id, label]) => `<button id="rt-${id}" onclick="switchReview('${id}')" aria-pressed="${reviewMode === id}">${label}</button>`).join('')}</div>
 <button class="ghost square" onclick="detailMenu()" aria-label="Market actions">${icon('more', 19)}</button></div></header>
 <div class="stageContent">${body}</div></article>`;
}
function home() {
    const d = selectedReview(), { c, shown, r, rows } = d;
    return `<div class="workbench"><aside class="sideQueue"><div class="queueTitle"><h2>Markets <small>${shown.length}</small></h2><button id="filterMarket" class="ghost" onclick="queueFilter()" aria-label="Filter markets" title="Filter markets">${marketView === 'all' ? '' : esc(marketView)}${icon('settings', 18)}</button></div>
 <div class="marketlist ${shown.length < 4 ? 'compactMarkets' : ''}" id="queueRows">${shown.map(m => `<button class="marketItem" aria-label="${esc(m.label)} · ${num(m.total)} contacts · ${m.list.length ? num(m.list.length) + ' ' : ''}${m.status}" id="market-${m.id}" onclick="setReview('${m.id}')" aria-pressed="${r.id === m.id}">${flag(m)}<span class="place"><b><span class="full-name">${esc(m.label)}</span><span class="short-name" aria-hidden="true">${esc(m.label === "United States" ? "US" : m.label === "United Kingdom" ? "UK" : m.label)}</span></b><small>${esc(m.locale)} · ${num(m.total)} ${m.total === 1 ? 'contact' : 'contacts'}</small></span>${dots(m)}</button>`).join('')}</div>
 <div class="desktopOnly">${countsRow(d)}</div></aside>
 ${stage(d)}
 <div class="mobileOnly summaryNarrow">${countsRow(d)}</div></div>`;
}
