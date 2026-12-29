function target(m) { return '/' + locale[m] + '/sessions'; }
function stampOf(m) { let p = S.proofs[m]; return p.version + '.' + p.rev; }
function issue(m) {
    const p = S.proofs[m];
    if (!productionReady())
        return 'Work order pending';
    if (p.target !== target(m))
        return 'Wrong destination';
    if (p.qa !== stampOf(m))
        return 'QA required';
    if (p.approval !== stampOf(m))
        return 'Approval required';
    return '';
}
function lockDenominator() { if (!S.cutoff)
    S.cutoff = Object.fromEntries(markets.map(m => [m, eligibleIds(m)])); }
function totals() {
    let sent = Object.keys(S.receipts).length, all = eventCounts(), ready = 0, held = 0;
    let rows = markets.map(m => {
        let ids = eligibleIds(m), pending = ids.filter(id => !Object.hasOwn(S.receipts, id)), count = Object.values(S.receipts).filter(r => r.market === m).length;
        return { m, ids, pending, count, err: pending.length ? issue(m) : '' };
    });
    let common = !S.isolated && rows.some(r => r.err);
    for (let r of rows) {
        if (common && r.pending.length && !r.err)
            r.err = 'Shared list hold';
        if (r.err)
            held += r.pending.length;
        else
            ready += r.pending.length;
    }
    return { rows, sent, all, ready, held, common };
}
function flag(m) {
    const d = { US: '<rect width="30" height="20" fill="#fff"/><path d="M0 1H30M0 4H30M0 7H30M0 10H30M0 13H30M0 16H30M0 19H30" stroke="#cf3e51" stroke-width="1.7"/><path fill="#34468b" d="M0 0h14v11H0z"/><path d="M2 2h10M2 5h10M2 8h10" stroke="white" stroke-dasharray="1,2"/>', GB: '<rect width="30" height="20" fill="#233775"/><path d="M0 0l30 20M30 0L0 20" stroke="white" stroke-width="5"/><path d="M0 0l30 20M30 0L0 20" stroke="#cf2343" stroke-width="2"/><path d="M15 0v20M0 10h30" stroke="white" stroke-width="7"/><path d="M15 0v20M0 10h30" stroke="#cf2343" stroke-width="4"/>', CA: '<rect width="30" height="20" fill="white"/><path fill="#e13942" d="M0 0h7v20H0zM23 0h7v20H23zM15 2l2 4 2-1-1 4 3-1-1 2 2 1-4 3 1 1h-3v3h-2v-3h-3l1-1-4-3 2-1-1-2 3 1-1-4 2 1z"/>' };
    return `<svg class="flag" width="24" height="16" viewBox="0 0 30 20" aria-hidden="true">${d[m]}</svg>`;
}
function badge(r) { const a = !r.pending.length ? (r.count ? 'Released' : 'Empty') : r.err ? 'On hold' : 'Ready'; return `<span class="pill ${r.err ? 'warn' : r.pending.length ? 'good' : 'blue'}"><i class="simdot"></i>${a}</span>`; }
function checkLists() {
    const ids = markets.flatMap(m => eligibleIds(m));
    return new Set(ids).size === ids.length && ids.length === eventCounts().eligible;
}
function isolate(value) {
    if (Object.keys(S.receipts).length || S.cutoff && S.releaseDone)
        return;
    S.isolated = !!value && checkLists();
    logEvent('Data steward', S.isolated ? 'Separate lists verified' : 'Shared batch selected', 'Reviewed by attendee ID and delivery boundary.');
    refresh();
}
function launch(action) {
    let t = totals();
    if (!productionReady()) {
        toast('Complete the work order and receipt first.');
        return;
    }
    if (action === 'release' && (!t.ready || !checkLists()))
        return toast('Review the held records before release.');
    const sets = t.rows.filter(r => !r.err && r.pending.length);
    let msg = action === 'hold' ? t.common ? 'The shared batch cannot isolate the failed proof. Hold all unsent records.' : 'Wait for all localized approvals before releasing any further invitations.' :
        `${t.held ? 'Market lists are independent. ' : ''}Current reviews and permission checks passed for ${sets.map(r => r.m).join(', ')}. ${t.held ? fmt(t.held) + ' remain on hold.' : 'No unresolved blockers remain.'}`;
    modal(action === 'hold' ? 'Hold remaining invitations' : 'Confirm simulated release', `<div class="stack"><div class="inset"><div class="label">Program lead · ${clock(Math.max(900, S.minute))} UTC</div><h2>${action === 'hold' ? 'Hold ' + fmt(t.ready + t.held) : 'Release ' + fmt(t.ready)} invitations</h2><p>${action === 'hold' ? 'All remaining markets stay unsent.' : sets.map(r => country[r.m] + ' · ' + fmt(r.pending.length)).join(' / ')}</p></div>
 <label class="field">Decision rationale<textarea maxlength="800" id="rationale">${esc(msg)}</textarea></label>
 <p class="small">${S.minute < 900 ? 'The clock advances to the 15:00 deadline. Any unanswered repair assignment will escalate when due. ' : ''}No messages are sent.</p>
 <button class="primary" id="confirmLaunch" onclick="commitLaunch('${action}')">${action === 'hold' ? 'Record hold' : 'Confirm release'}</button></div>`);
}
function commitLaunch(action) {
    if (!$('dialog').open || !$('rationale'))
        return;
    const why = $('rationale').value.trim();
    if (!why) {
        $('rationale').focus();
        return;
    }
    if (!productionReady() || !checkLists())
        return;
    if (issue('CA') === 'Wrong destination' && !S.production.repair)
        assignRepair();
    advance(900);
    lockDenominator();
    let t = totals(), n = 0;
    if (action === 'release')
        for (const r of t.rows) {
            if (r.err)
                continue;
            const p = S.proofs[r.m];
            for (const id of r.pending) {
                if (Object.hasOwn(S.receipts, id))
                    continue;
                S.receipts[id] = { market: r.m, time: S.minute, version: p.version, rev: p.rev };
                n++;
            }
        }
    logEvent('Program lead', action === 'release' ? fmt(n) + ' invitations released' : 'Release paused', why);
    S.releaseDone = true;
    S.receiptTotal = t.sent + n;
    const remaining = totals().rows.find(a => a.pending.length && a.err && a.err !== 'Shared list hold');
    if (remaining)
        S.selected = remaining.m;
    closeModal();
    refresh(action === 'hold' ? 'Hold recorded' : fmt(n) + ' simulated receipts added');
    window.scrollTo(0, 0);
    if (remaining)
        showProof();
}
function retry() {
    const pending = totals();
    if (pending.ready)
        return launch('release');
    logEvent('Program lead', 'Retry · 0 new receipts', fmt(pending.sent) + ' prior receipts excluded. ' + fmt(pending.held) + ' held.');
    refresh('Retry complete. No new receipts.');
}
function showProof() { if (innerWidth <= 800)
    document.getElementById('proofEditor')?.scrollIntoView({ block: 'start' }); }
function selectMarket(m) { S.selected = m; go('release'); showProof(); }
function replaceProof(correct) {
    let m = S.selected, p = S.proofs[m];
    if (!productionReady())
        return;
    if (m === 'CA' && correct && !repairReceived()) {
        assignRepair();
        receiveRepair();
    }
    if (correct && m === 'CA' && p.version === 2)
        advance(910);
    p.history.push({ version: p.version, rev: p.rev, target: p.target, qa: p.qa, approval: p.approval, at: S.minute });
    p.version += 1;
    p.target = correct ? target(m) : target(m === 'US' ? 'GB' : 'US');
    p.qa = null;
    p.approval = null;
    logEvent('Producer', m + ' v' + p.version + ' created', p.target + ' · Previous checks cleared.');
    refresh('New proof requires QA and sign-off.');
}
function qa(m) {
    if (!productionReady())
        return;
    const p = S.proofs[m];
    if (p.target !== target(m)) {
        p.qa = null;
        p.approval = null;
        logEvent('Coordinator', m + ' QA failed', p.target + ' should be ' + target(m));
        refresh('Destination mismatch. Correct the proof first.');
        return;
    }
    p.qa = stampOf(m);
    logEvent('Coordinator', m + ' QA passed', 'v' + p.version + ' · Audience ' + p.rev + ' · Destination matches ' + target(m));
    refresh('QA recorded. Marketing approval required.');
}
function approve(m) {
    const p = S.proofs[m];
    if (!productionReady() || p.target !== target(m) || p.qa !== stampOf(m))
        return toast('Current QA required');
    if (m === 'CA' && p.version === 3)
        advance(920);
    p.approval = stampOf(m);
    logEvent('Marketing lead', m + ' approved', 'v' + p.version + ' · Audience ' + p.rev);
    refresh('Sign-off recorded.');
    if (innerWidth <= 800)
        window.scrollTo(0, 0);
}
function review(m) {
    const p = S.proofs[m], ok = p.target === target(m), checked = ok && p.qa === stampOf(m), signed = checked && p.approval === stampOf(m), ca = m === 'CA', blocked = !productionReady();
    let action = '';
    if (blocked)
        action = `<button class="primary" onclick="go('production','${S.production.accepted ? 'handoff' : 'brief'}')">Complete work order</button>`;
    else if (!ok) {
        if (ca && !S.production.repair)
            action = `<button id="assignFix" class="primary" onclick="assignRepair();refresh('Repair assigned')">Assign CA repair${S.minute < 865 ? ' at 14:25' : ''}</button>`;
        else if (ca && !repairReceived())
            action = `<button class="primary" id="ackFix" onclick="receiveRepair();refresh('Receipt recorded')">Acknowledge repair</button>`;
        else
            action = `<button class="primary" id="fixProof" onclick="replaceProof(true)">Correct link · v${p.version + 1}${ca && p.version === 2 && S.minute < 910 ? ' at 15:10' : ''}</button>`;
    }
    else if (!checked)
        action = `<button class="primary" id="doQA" onclick="qa('${m}')">Pass destination QA</button>`;
    else if (!signed)
        action = `<button class="primary" id="doApprove" onclick="approve('${m}')">Approve as marketing lead${ca && p.version === 3 && S.minute < 920 ? ' at 15:20' : ''}</button>`;
    else
        action = `<span class="pill good">${icon('check', 15)} Current sign-off</span>`;
    const heading = ca ? 'Choisissez vos séances' : 'Choose your Meridian sessions';
    return `<article class="panel" id="proofEditor"><div class="row between"><h2>Proof review</h2><span class="pill">v${p.version} · Audience ${p.rev}</span></div>
 <div class="row tabs mt">${markets.map(k => `<button class="${m === k ? 'active' : ''}" onclick="S.selected='${k}';refresh()">${flag(k)} ${k} ${issue(k) ? icon('alert-triangle', 15) : icon('check', 15)}</button>`).join('')}</div>
 <div class="proofmail mt"><div class="row between"><span>Meridian Summit</span><span>${locale[m]}</span></div><h2>${heading}</h2><button class="sm" onclick="previewPath()">${ca ? 'Réserver une place' : 'Reserve a seat'} ${icon('arrow-up-right', 14)}</button></div>
 <div class="stack mt" style="gap:9px"><div class="row between"><span class="muted small">Required path</span><code>${target(m)}</code></div>
 <div class="row between"><span class="muted small">Button opens</span><code class="${ok ? 'oktxt' : 'badtxt'}">${esc(p.target)}</code></div></div>
 ${!ok ? `<div class="notice mt">The ${locale[m]} invitation opens the wrong session page. ${ca && !repairReceived() ? 'Send the fix to production before creating a new version.' : ''}</div>` : ''}
 <div class="row mt">${action}${!ok && !blocked ? `<button onclick="qa('${m}')">Test link</button>` : ''}
 ${ok && !blocked && eligibleIds(m).some(k => !S.receipts[k]) ? `<button onclick="replaceProof(false)">Simulate link error</button>` : ''}</div>
 <div class="sep"></div><div class="row between"><span class="small muted">Review history</span><button class="link" onclick="historyProof()">Inspect versions ${icon('chevron-right', 14)}</button></div>
 </article>`;
}
function historyProof() { let m = S.selected, p = S.proofs[m]; modal(country[m] + ' proof history', `<div class="stack">${[...p.history, p].reverse().map((r, i) => `<div class="inset"><div class="row between"><b>v${r.version} · Audience ${r.rev}</b><span class="pill">${i ? 'Archived' : 'Current'}</span></div><p>${esc(r.target)}</p>QA ${r.qa ? 'passed' : 'missing'} · Approval ${r.approval ? 'recorded' : 'missing'}</div>`).join('')}<p>Only the current version and audience can be approved. The activity log retains prior review decisions.</p></div>`); }
function previewPath() {
    let p = S.proofs[S.selected], fr = p.target.includes('fr-CA');
    modal('Local link preview', `<div class="stack"><div class="proofmail"><span>MERIDIAN SUMMIT</span><h2>${fr ? 'Programme des séances' : 'Session schedule'}</h2><div>${fr ? 'Consulter les places disponibles' : 'View available seats'}</div></div><code>${esc(p.target)}</code><div class="notice">${p.target === target(S.selected) ? 'This destination matches the requested locale.' : 'Destination mismatch. Return the proof to production.'}</div></div>`);
}
function releaseView(m) {
    if (markets.includes(m))
        S.selected = m;
    const t = totals(), done = !t.ready && !t.held;
    return `<div class="worksplit"><div class="stack">
 <section class="panel"><div class="row between"><div><div class="label">MS-01 · Session invitations</div><h2 style="margin-top:6px">${done ? 'Release reconciled' : fmt(t.ready) + ' ready to release'}</h2></div><span class="pill ${done ? 'good' : 'blue'}">${clock()} UTC</span></div>
 <p>Target 15:00 UTC · ${fmt(t.sent)} recorded · ${fmt(t.held)} held</p>
 ${marketList(t)}
 <div class="inset mt"><label class="row small"><input id="separate" type="checkbox" ${S.isolated ? 'checked' : ''} ${t.sent || S.releaseDone ? 'disabled' : ''} onchange="isolate(this.checked)"><b>Independent market lists</b></label>
 <p class="small">${S.isolated ? 'Separate delivery paths. Only approved lists can proceed.' : 'Shared delivery path. A single error holds the entire batch.'}</p><button class="link" onclick="inspectIsolation()">Verify list boundaries ${icon('arrow-right', 14)}</button></div>
 <div class="row mt">${done ? `<button class="primary" onclick="go('report')">View results ${icon('arrow-right')}</button><button id="retry" onclick="retry()">Retry release</button>` :
        `<button id="launch" class="primary" onclick="launch('release')" ${!t.ready ? 'disabled' : ''}>${t.ready ? 'Release ' + fmt(t.ready) + (S.minute < 900 ? ' at 15:00' : '') : 'Release blocked'}</button><button id="hold" onclick="launch('hold')" ${!productionReady() ? 'disabled' : ''}>Hold all unsent</button>`}</div>
 <p class="small mt">${done ? 'Each attendee ID has one simulated receipt. Retry to check duplicate prevention.' : !productionReady() ? 'Review the campaign request and confirm its receipt.' : t.common ? 'Hold all unsent invitations or clear every failed review.' : t.held ? 'For the split run, release approved markets at 15:00 before correcting the link.' : 'Every unsent segment is verified. Confirm to record your decision.'}</p></section>
 <div class="panel"><div class="row between"><h3>Production handoff</h3><button class="link" onclick="go('production','incident')">Open I-01 ${icon('arrow-right', 15)}</button></div><p>${esc(productionSummary())}</p></div></div>
 <div class="stack">${review(S.selected)}</div></div>`;
}
function inspectIsolation() {
    const ids = markets.flatMap(m => eligibleIds(m));
    modal('Audience boundaries', `<div class="stack"><div class="grid2"><div class="inset"><div class="label">Unique IDs</div><h2>${fmt(new Set(ids).size)}</h2></div><div class="inset"><div class="label">Overlap</div><h2>${fmt(ids.length - new Set(ids).size)}</h2></div></div><p>${checkLists() ? 'All eligible records belong to exactly one list.' : 'Conflicting assignments found. Release blocked.'} Delivery paths are ${S.isolated ? 'separate' : 'shared'} in this run. Disjoint IDs alone cannot prove separate delivery paths.</p><button onclick="go('event','audience')">View audience records</button></div>`);
}
