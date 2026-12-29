function gates(c = C()) {
    const prepared = new Set(c.releases.flatMap(x => x.ids)), index = new Map(c.regions.map(r => [r.id, { ...r, list: [], suppressed: 0, prepared: 0, total: 0, gate: Work.ready(c, r.id) }]));
    for (const p of c.people) {
        const row = index.get(p.region);
        row.total++;
        if (prepared.has(p.id))
            row.prepared++;
        else if (p.consent !== 'yes')
            row.suppressed++;
        else
            row.list.push(p);
    }
    let rows = [...index.values()];
    for (const r of rows) {
        r.ready = r.gate.ok && r.list.length > 0;
        r.status = !r.list.length ? (r.prepared ? 'Prepared' : r.total ? 'Suppressed' : 'No contacts') : r.ready ? 'Ready' : 'Held';
    }
    return rows;
}
function rollup(c = C()) {
    const rows = gates(c), sum = fn => rows.reduce((n, r) => n + fn(r), 0), prepared = sum(r => r.prepared), ready = sum(r => r.ready ? r.list.length : 0), held = sum(r => r.ready ? 0 : r.list.length), suppressed = sum(r => r.suppressed);
    const reported = c.releases.filter(r => r.result), delivered = reported.reduce((n, r) => n + r.result.delivered, 0), covered = reported.reduce((n, r) => n + r.ids.length, 0);
    return { rows, ready, held, suppressed, prepared, delivered, covered };
}
const badge = r => `<span class="pill ${r.ready ? 'good' : r.status === 'Held' ? 'warn' : r.status === 'Prepared' ? 'blue' : ''}">${r.status}</span>`;
const gateText = r => r.list.length ? r.gate.reason : r.prepared ? 'No new eligible contacts' : 'No unprepared opt-ins';
const sumCard = (label, n) => `<div class="inset"><div class="label">${label}</div><div class="metric">${num(n)}</div></div>`;
const cdFlag = r => typeof flag === 'function' ? flag(r) : `<span class="cd-code">${esc(r.locale)}</span>`;
const cdCount = (n, singular, plural = singular + 's') => num(n) + ' ' + (n === 1 ? singular : plural);
function cdRow(r, c) {
    const p = c.assets.find(a => a.region === r.id);
    const task = r.gate.reason.startsWith('Required ');
    const info = r.ready ? `Proof v${p.version} · Signed off by ${esc(p.approval.by)}`
        : r.list.length ? esc(r.gate.reason) : r.prepared ? cdCount(r.prepared, 'ID') + ' prepared'
            : r.total ? 'No eligible opt-ins' : 'No contacts yet';
    const action = task ? "go('work','tasks')" : `selectProof('${r.id}')`;
    const fix = task ? 'Review tasks' : !p ? 'Create proof' : r.gate.reason === 'Destination mismatch' ? 'Fix link' : 'Review proof';
    return `<div class="cd-market ${r.ready ? 'cd-eligible' : ''}">
 <label class="cd-pick">
 <input type="checkbox" class="releasePick" value="${r.id}" ${r.ready ? 'checked' : 'disabled'} onchange="countSelected()">
 ${cdFlag(r)}
 <span><strong>${esc(r.label)}</strong><small>${info}</small></span>
 <span class="cd-size">${num(r.list.length)}<small>${r.ready ? 'eligible' : r.status === 'Held' ? 'held' : 'eligible'}</small></span>
 </label>
 ${r.list.length && !r.ready ? `<button class="link" aria-label="${fix} · ${esc(r.label)}" onclick="${action}">${fix}</button>` : !r.total || !r.list.length && !r.prepared ? `<button class="link" onclick="go('audience')">${r.total ? 'Check consent' : 'Add contacts'}</button>` : badge(r)}
 </div>`;
}
function cdBatch(rows, selected) {
    const sum = key => rows.reduce((acc, r) => acc + r[key], 0);
    const count = selected.reduce((n, r) => n + r.list.length, 0);
    const eligible = rows.reduce((n, r) => n + (r.ready ? r.list.length : 0), 0);
    const other = rows.reduce((n, r) => n + (!r.ready ? r.list.length : 0), 0);
    const parts = [['On hold', other], ['Suppressed', sum('suppressed')], ['Already prepared', sum('prepared')], ['Unselected', eligible - count]].filter(([, n]) => n);
    return `<div class="cd-batchtitle"><strong>${num(count)}</strong> ${count === 1 ? 'contact' : 'contacts'}</div>
 <p>${selected.length ? cdCount(selected.length, 'market') + ' selected' : eligible ? 'Select a market to continue.' : sum('total') ? 'No new IDs ready for export.' : 'Start by adding contacts.'}</p>
 <dl class="cd-breakdown"><div><dt>Total audience</dt><dd>${num(sum('total'))}</dd></div>
 ${parts.map(([label, n]) => `<div><dt>${label}</dt><dd>−${num(n)}</dd></div>`).join('')}</dl>`;
}
function cdHistory(row, i) {
    const n = row.ids.length;
    return `<article class="cd-receipt">
 <div class="cd-record">
 <div class="row"><h3>${esc(row.label)} · v${num(row.proof.version)}</h3>
 <span class="pill ${row.result ? 'good' : 'blue'}">${row.result ? num(row.result.delivered) + ' of ' + num(n) + ' delivered' : 'Awaiting result'}</span></div>
 <p>${cdCount(n, 'ID')} · ${esc(row.owner)} · ${when(row.at)}</p>
 <p>${esc(row.reason)}</p>
 ${row.result ? `<p><b>Reported ${when(row.result.at)}</b> · ${esc(row.result.notes)}</p>` : ''}
 </div>
 <div class="row"><button class="sm ghost" onclick="repeatExport(${i},true)">View CSV</button>
 <button class="sm" aria-label="Download CSV again · ${esc(row.label)}" title="Download again" onclick="repeatExport(${i})">${icon('download', 16)} CSV</button>
 <button class="sm" onclick="outcome(${i})">${row.result ? 'Correct result' : 'Record delivery'}</button></div></article>`;
}
function desk() {
    const c = C(), { rows, ready } = rollup(), selected = rows.filter(r => r.ready);
    return `<div class="cd-area stack">
 <section class="panel cd-shell cd-compose">
 <div class="cd-left">
 <div class="row between"><h2>Choose markets</h2>
 ${selected.length > 1 ? '<button class="link" id="cd-select" onclick="cdToggle()">Clear selection</button>' : ''}</div>
 <p class="cd-intro">Each market needs a signed proof and completed required tasks. Only new opt-ins qualify.</p>
 <div class="cd-markets">${rows.map(r => cdRow(r, c)).join('')}</div>
 </div>
 <aside class="cd-aside">
 <h3>${icon('file-text', 19)} Handoff summary</h3>
 <div id="cd-selection" aria-live="polite" aria-atomic="true">${cdBatch(rows, selected)}</div>
 <button class="primary" id="prepare" onclick="confirmExport()" ${ready ? '' : 'disabled'}>Review ${cdCount(ready, 'contact')}</button>
 <p class="cd-fine">Exports a CSV. No messages are sent.</p>
 </aside></section>
 <section class="panel cd-shell cd-history"><div class="row between"><h2>Handoff history</h2>
 ${c.releases.length ? `<button class="link" onclick="go('report')">View results</button>` : ''}</div>
 ${c.releases.length ? `<p class="cd-intro">Record confirmed counts from your sending platform. Downloads recheck current eligibility.</p>${c.releases.map(cdHistory).join('')}` : `<div class="cd-empty">${icon('clock', 20)}<span>After your first export, return here to record delivery or download the file again.</span></div>`}
 </section></div>`;
}
function picks() { const selected = new Set([...document.querySelectorAll('.releasePick:checked')].map(el => el.value)); return gates().filter(r => r.ready && selected.has(r.id)); }
function cdToggle() {
    const eligible = [...document.querySelectorAll('.releasePick:enabled')], all = eligible.every(x => x.checked);
    eligible.forEach(x => x.checked = !all);
    countSelected();
}
function countSelected() {
    const selected = picks(), rows = gates(), n = selected.reduce((s, r) => s + r.list.length, 0);
    $('prepare').disabled = !n;
    $('prepare').textContent = 'Review ' + cdCount(n, 'contact');
    if ($('cd-selection'))
        $('cd-selection').innerHTML = cdBatch(rows, selected);
    if ($('cd-select'))
        $('cd-select').textContent = rows.filter(r => r.ready).length === selected.length ? 'Clear selection' : 'Select all eligible';
}
function confirmExport() {
    const rows = picks(), c = C();
    if (!rows.length)
        return;
    const n = rows.reduce((s, r) => s + r.list.length, 0);
    modal('Review handoff', `<form class="stack cd-confirm" onsubmit="prepareFile(event)">
 <div><h3>${cdCount(n, 'contact')} · ${cdCount(rows.length, 'market')}</h3>
 <p>${c.demo ? 'Example campaign. ' : ''}These IDs will be marked as prepared and excluded from future batches. Recheck consent before sending through your platform.</p></div>
 <div>${rows.map(r => {
        const p = c.assets.find(a => a.region === r.id);
        return `<div class="cd-check">
 <div class="row">${cdFlag(r)} <strong>${esc(r.label)}</strong><span>${cdCount(r.list.length, 'ID')} · v${p.version}</span></div>
 <p>${esc(p.subject)}</p><code>${esc(p.target)}</code></div>`;
    }).join('')}</div>
 ${field('operator', 'Prepared by', c.owner)}${field('why', 'Reason for handoff', '', 300)}
 <label class="cd-attest"><input type="checkbox" id="verified" required><span>I checked the selected markets, proofs and audience.</span></label>${errorBox}
 <button class="primary" id="issue">${icon('download')} Record and export CSV</button></form>`);
}
async function prepareFile(e) {
    e.preventDefault();
    const c = C(), rows = picks(), owner = get('operator'), reason = get('why'), at = now();
    if (!owner || !reason || !rows.length || !$('verified').checked)
        return inlineError('Complete the handoff review.');
    if (mode === 'memory' || failures.has(c.id))
        return inlineError('Resolve storage first to keep the handoff history intact.');
    const receipts = rows.map(r => {
        const { version, body, subject, target } = c.assets.find(a => a.region === r.id);
        return { id: uid(), region: r.id, label: r.label, locale: r.locale, at, owner, reason, proof: { version, subject, body, target }, ids: r.list.map(p => p.id) };
    });
    c.releases.unshift(...receipts);
    if (!commit('Handoff prepared', rows.map(r => r.label + ' · ' + r.list.length).join(' / ') + ' · ' + owner + ' · ' + reason))
        return;
    await saveChain;
    if (failures.has(c.id))
        return toast('File held until the handoff can be saved.');
    if (C() !== c)
        return toast('Download saved handoffs from Release desk.');
    exportRows(receipts, c);
}
function exportRows(records, c, view = false) {
    const people = new Map(c.people.map(p => [p.id, p])), out = [['campaign', 'handoff_id', 'prepared_at', 'contact_id', 'market', 'locale', 'proof_version', 'subject', 'body', 'destination', 'operator', 'reason']];
    let excluded = 0;
    for (const r of records) {
        const proof = c.assets.find(a => a.region === r.region), reg = c.regions.find(x => x.id === r.region);
        const ok = Work.ready(c, r.region).ok && reg.label === r.label && reg.locale === r.locale && Object.keys(r.proof).every(k => proof?.[k] === r.proof[k]);
        for (const id of r.ids) {
            const p = people.get(id);
            if (!ok || p?.region !== r.region || p.consent !== 'yes') {
                excluded++;
                continue;
            }
            out.push([c.code, r.id, r.at, p.key, r.label, r.locale, r.proof.version, r.proof.subject, r.proof.body, r.proof.target, r.owner, r.reason]);
        }
    }
    if (view && out.length > 1) {
        modal('Handoff CSV', `<div class="stack"><p>${num(out.length - 1)} current IDs · ${num(excluded)} excluded after review. Save or copy the contents as a CSV file.</p><textarea id="csvView" aria-label="Approved CSV" rows="9" readonly></textarea><div class="row"><button onclick="$('csvView').select()">Select all</button><button class="primary" id="downloadCurrent">Download CSV</button></div></div>`);
        $('csvView').value = toCSV(out);
        $('downloadCurrent').onclick = () => csvFile(c.code + '-approved.csv', out);
        return;
    }
    if (out.length > 1)
        csvFile(c.code + '-handoff-' + records[0].id.slice(-8) + '.csv', out);
    toast(num(out.length - 1) + ' IDs exported.' + (excluded ? ' ' + num(excluded) + ' held after consent, work or proof changes.' : ' No messages sent.'));
}
async function repeatExport(i, view = false) {
    const c = C(), r = c.releases[i];
    await saveChain;
    if (failures.has(c.id) || mode === 'memory')
        return toast('Save this campaign before downloading again.');
    if (c === C())
        exportRows([r], c, view);
}
function outcome(i) {
    const r = C().releases[i];
    modal('Record delivery', `<form class="stack" onsubmit="record(event,${i})"><div><h3>${esc(r.label)} · ${num(r.ids.length)} prepared</h3><p>Use the confirmed count from your sending platform. A correction replaces the total and keeps the prior count in activity.</p></div>
 ${field('delivered', 'Delivered IDs', r.result?.delivered ?? '', 8, 'number')}${field('evidence', 'Source or reconciliation note', r.result?.notes, 300)}${errorBox}<button class="primary">Save result</button></form>`);
    $('delivered').min = 0;
    $('delivered').max = r.ids.length;
}
function record(e, i) {
    e.preventDefault();
    const r = C().releases[i], delivered = Number(get('delivered')), notes = get('evidence'), prior = r.result?.delivered;
    if (!notes || !Number.isSafeInteger(delivered) || delivered < 0 || delivered > r.ids.length)
        return inlineError('Enter a valid delivery count and source.');
    r.result = { at: now(), delivered, notes };
    commit('Delivery recorded', r.label + ' · ' + (prior !== undefined ? prior + ' corrected to ' : '') + delivered + ' of ' + r.ids.length + ' · ' + notes);
}
const cdSegments = ['Ready', 'Held', 'Suppressed', 'Prepared'];
const cdValues = r => [r.ready ? r.list.length : 0, r.ready ? 0 : r.list.length, r.suppressed, r.prepared];
const cdPct = (x, n) => n ? 100 * x / n : 0;
const cdRate = (x, n) => n ? Number(cdPct(x, n).toFixed(1)).toLocaleString('en-US') + '%' : '—';
function cdChart(rows) {
    const ceiling = rows.reduce((max, r) => Math.max(max, r.total), 0);
    const height = rows.map(r => {
        const values = cdValues(r), name = esc(r.label);
        const summary = cdCount(r.total, 'contact') + ' · ' + cdSegments.map((s, i) => s + ' ' + num(values[i])).join(', ');
        return `<div class="cd-chartrow" role="img" aria-label="${name} · ${summary}" title="${summary}">
    <div class="cd-mark">${cdFlag(r)}<b>${name}</b></div>
    <div class="cd-track" aria-hidden="true">${values.map((v, i) => v ? `<span class="cd-tone-${i}" style="width:${cdPct(v, ceiling)}%">${cdPct(v, ceiling) > 16 ? `<span>${num(v)}</span>` : ''}</span>` : '').join('')}</div>
    <strong>${num(r.total)}</strong></div>`;
    }).join('');
    return `<div class="cd-chart" id="cd-chart">
 ${height}
 <div class="cd-axis" aria-hidden="true"><span>0</span>${ceiling > 1 && ceiling % 2 === 0 ? `<span>${num(Math.round(ceiling / 2))}</span>` : ''}<span>${num(ceiling)}</span></div></div>
 <div id="cd-data" class="tablewrap" tabindex="0" hidden><table aria-label="Current audience by market and handoff status">
 <thead><tr><th scope="col">Market</th><th scope="col">Contacts</th>${cdSegments.map(s => `<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>
 ${rows.map(r => `<tr><th scope="row">${esc(r.label)}</th><td>${num(r.total)}</td>${cdValues(r).map(v => `<td>${num(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function cdView(table) {
    $('cd-chart').hidden = table;
    $('cd-data').hidden = !table;
    for (const [id, on] of [['cd-bars', !table], ['cd-table', table]]) {
        $(id).classList.toggle('active', on);
        $(id).setAttribute('aria-pressed', String(on));
    }
}
function cdOutcome(label, completed, total, details, action, route) {
    return `<div class="cd-line">
 <div class="cd-line-label"><h3>${label}</h3><strong>${cdRate(completed, total)}</strong></div>
 ${total ? `<div class="cd-progress" role="img" aria-label="${label} · ${num(completed)} of ${num(total)}"><i style="width:${cdPct(completed, total)}%"></i></div>` : ''}
 <p>${details}</p>
 <button class="link" onclick="${route}">${action}</button>
 </div>`;
}
function report() {
    const c = C(), { rows, ready, held, suppressed, prepared, covered, delivered } = rollup();
    const booked = new Set(c.sessions.flatMap(s => s.booked)), checked = new Set(c.sessions.flatMap(s => s.checked));
    const done = c.tasks.filter(t => t.status === 'done'), onTime = done.filter(t => Date.parse(t.completedAt) <= Date.parse(t.initialDue)).length;
    const timely = c.releases.filter(r => Date.parse(r.at) <= Date.parse(c.due)).reduce((n, r) => n + r.ids.length, 0);
    const pending = prepared - covered, total = c.people.length;
    const message = covered ? `${num(delivered)} of ${num(covered)} IDs with results were delivered.${pending ? ' ' + num(pending) + ' awaiting results.' : ''}`
        : prepared ? `Awaiting results for ${cdCount(pending, 'prepared ID')}.` : 'Delivery appears after an export and a confirmed result.';
    const progress = c.tasks.length ? `${num(done.length)} of ${cdCount(c.tasks.length, 'task')} complete. ${num(onTime)} met the original deadline.` : 'Create a task to track completion and deadlines.';
    const attendance = booked.size ? `${num(checked.size)} of ${cdCount(booked.size, 'unique booked ID')} checked in.` : 'Attendance appears once a session has bookings.';
    return `<div class="cd-area cd-report stack">
 <section class="panel cd-shell">
 <div class="row between"><h2>Audience by market</h2><div class="row cd-no-print">
 <button class="sm" onclick="window.print()">Print report</button>
 <button class="sm" onclick="reportCSV()">${icon('download', 16)} Export CSV</button></div></div>
 ${total ? `<div class="cd-keyline">
  <ul class="cd-legend">${[ready, held, suppressed, prepared].map((n, i) => `<li><i class="cd-tone-${i}"></i>${cdSegments[i]} <strong>${num(n)}</strong></li>`).join('')}</ul>
  <div class="tabs cd-mode" role="group" aria-label="Display audience as">
   <button class="sm active" id="cd-bars" aria-pressed="true" onclick="cdView(false)">Chart</button>
   <button class="sm" id="cd-table" aria-pressed="false" onclick="cdView(true)">Table</button>
  </div>
 </div>
 ${cdChart(rows)}
 <div class="cd-caption"><b>${cdCount(total, 'contact')} across ${cdCount(rows.length, 'market')}</b><span>Grouped by current market. Prepared IDs stay in that count after consent changes.</span></div>`
        : `<div class="cd-empty">${icon('users', 20)}<span>Add contacts to compare readiness across markets.</span><button class="link" onclick="go('audience')">Open audience</button></div>`}
 </section>
 <section class="panel cd-shell cd-results">
 <div class="row between"><h2>Campaign outcomes</h2>${prepared ? `<span class="small muted">${num(timely)} of ${cdCount(prepared, 'ID')} prepared by the current deadline</span>` : ''}</div>
 <div class="cd-lines">
 ${cdOutcome('Reported delivery', delivered, covered, message, pending ? 'Record results' : 'View handoffs', "go('desk')")}
 ${cdOutcome('Task completion', done.length, c.tasks.length, progress, 'Review tasks', "go('work','tasks')")}
 ${cdOutcome('Attendance', checked.size, booked.size, attendance, 'View sessions', "go('events')")}
 </div></section>
 <section class="panel cd-shell cd-audit">
 <div class="row between"><h2>Activity <span>${num(c.logs.length)}</span></h2><div class="row">
 <label class="cd-lookup">${icon('search', 16)}<input type="search" aria-label="Search activity" id="cd-search" placeholder="Search activity" oninput="activity(this.value)"></label>
 <button class="sm" onclick="csvFile(C().code+'-activity.csv',[['time','action','detail'],...C().logs.map(l=>[l.at,l.title,l.detail])])">${icon('download', 15)} Export all</button>
 </div></div>
 <div id="logs"></div></section></div>`;
}
function activity(q = '', offset = 0) {
    const term = q.trim().toLowerCase();
    const list = C().logs.filter(l => (l.title + ' ' + l.detail).toLowerCase().includes(term)), limit = 10;
    $('logs').innerHTML = list.slice(offset, offset + limit).map(l => `<div class="cd-log">
 <time datetime="${esc(l.at)}">${when(l.at)}</time>
 <span><b>${esc(l.title)}</b><span>${esc(l.detail)}</span></span>
 </div>`).join('') + (list.length > limit ? `<div class="row between cd-folio"><span role="status">${num(offset + 1)}–${num(Math.min(offset + limit, list.length))} of ${num(list.length)}</span>
 <div class="row"><button class="sm" onclick="activity($('cd-search').value,${offset - limit})" ${offset === 0 ? 'disabled' : ''}>Previous</button>
 <button class="sm" onclick="activity($('cd-search').value,${offset + limit})" ${offset + limit >= list.length ? 'disabled' : ''}>Next</button></div></div>` : !list.length ? `<p role="status" class="cd-empty">${term ? 'No activity matches this search.' : 'No activity recorded yet.'}</p>` : '');
}
function reportCSV() {
    const c = C(), { rows } = rollup();
    csvFile(c.code + '-report.csv', [['campaign', 'market_at_present', 'all_contacts', 'ready', 'held', 'suppressed', 'prepared_current_ids', 'prepared_by_original_market', 'reported_delivered_by_original_market', 'pending_results_by_original_market', 'current_proof_status'], ...rows.map(r => { const ledger = c.releases.filter(x => x.region === r.id); return [c.code, r.label, r.total, r.ready ? r.list.length : 0, r.ready ? 0 : r.list.length, r.suppressed, r.prepared, ledger.reduce((n, x) => n + x.ids.length, 0), ledger.filter(x => x.result).reduce((n, x) => n + x.result.delivered, 0), ledger.filter(x => !x.result).reduce((n, x) => n + x.ids.length, 0), r.gate.reason]; })]);
}
