function marketList(t) {
    return `<div class="marketList">${t.rows.map(r => `<button class="mkline" onclick="selectMarket('${r.m}')">
 <span>${flag(r.m)}<span><b>${country[r.m]}</b><small>${locale[r.m]} · v${S.proofs[r.m].version}</small></span></span>
 <b>${fmt(r.pending.length || r.count)}</b>${badge(r)}${icon('chevron-right', 15)}</button>`).join('')}</div>`;
}
function kpi(title, n, ic, c, action, caption = '') { return `<button class="panel kpi" onclick="${esc(action)}"><span class="tint ${c}">${icon(ic, 21)}</span><span class="kpinum"><span class="muted">${title}</span><span class="metric">${n}</span>${caption ? `<span class="tiny">${caption}</span>` : ''}</span></button>`; }
function rowLog(n) { return `<div class="logs">${S.log.length ? S.log.slice().reverse().slice(0, n || S.log.length).map(r => `<div class="logrow"><span class="time">${clock(r.time)}</span><div><strong>${esc(r.action)}</strong><span class="role">${esc(r.role)}</span><p>${esc(r.detail)}</p></div></div>`).join('') : '<p>No activity recorded yet.</p>'}</div>`; }
function homeView() {
    const t = totals(), left = t.held + t.ready, challenge = t.rows.find(r => r.err && r.err !== 'Shared list hold'), m = challenge?.m || 'CA', ready = productionReady(), done = !left;
    const rate = left ? Math.round(100 * t.ready / left) : 100;
    const subtitle = done ? 'Recorded' : S.minute === 900 ? 'At target' : S.minute > 900 ? 'Past target' : 'To launch';
    const msg = !ready ? 'Complete production intake' : done ? 'Release complete' : !t.held ? 'Ready for release' : challenge.err === 'Wrong destination' ? country[m] + ' link mismatch' : country[m] + ' needs review';
    const desc = !ready ? productionSummary() : done ? 'Review the final numbers and compare the original deadline with actual receipt times.' : t.held ? (challenge.err === 'Wrong destination' ? `The ${locale[m]} invitation opens ${S.proofs[m].target.split('/')[1]} sessions. ${fmt(challenge.pending.length)} invitations need a corrected proof.` : challenge.err + ' for the current proof and audience.') : 'All pending markets passed review. Record the final decision in the release desk.';
    return `<div class="stack home">
 <div class="banner"><div class="scene"><button class="overline eventplan" aria-label="View the MS-01 event plan" onclick="program()">MS-01 <i></i> Session invitations ${icon("chevron-right", 14)}</button><div class="summit">Meridian Summit</div>
 <div class="row when"><span>${icon('calendar', 16)} Mar 30, 2027</span><span>${icon('clock', 16)} 15:00 UTC</span><span>${icon('globe', 16)} 3 markets</span></div></div>
 <button class="count" onclick="clockMenu()"><span>${done ? fmt(t.sent) : Math.abs(S.minute - 900) + ' min'}</span><small>${subtitle}</small></button></div>
 <div class="grid4 kpis">
 ${kpi('Eligible', fmt(t.all.eligible), 'users', 'blue', "go('event','audience')")}
 ${kpi('Ready', fmt(t.ready), 'check-circle', 'good', "go('release')")}
 ${kpi('On hold', fmt(t.held), 'pause', 'warn', "selectMarket('" + m + "')")}
 ${kpi('Released', fmt(t.sent), 'release', 'sky', "go('report')")}</div>
 <div class="worksplit">
 <div class="panel marketpanel"><div class="row between"><h3>Market readiness</h3><button class="link" onclick="go('release')">Review all ${icon('arrow-right', 14)}</button></div>
 <div class="barstrip" aria-label="${rate}% ready"><i style="width:${100 * t.ready / (left + t.sent || 1)}%"></i><i style="width:${100 * t.held / (left + t.sent || 1)}%"></i><i style="width:${100 * t.sent / (left + t.sent || 1)}%"></i></div>
 ${marketList(t)}</div>
 <article class="panel attention"><div class="row between"><h3>${t.held ? 'Needs attention' : 'Next step'}</h3><span class="pill ${t.held ? 'warn' : 'blue'}">${t.held ? 'I-01' : 'MS-01'}</span></div>
 <div class="tinyart">${icon(t.held ? 'alert-triangle' : 'check-circle', 20)}<b>${esc(msg)}</b></div>
 <p>${esc(desc)}</p><div class="owner"><div class="row"><span class="dotavatar">${done ? 'PL' : 'PC'}</span>${done ? 'Program lead' : 'Production coordinator'}</div></div>
 <button class="wide" onclick="${!ready ? "go('production')" : done ? "go('report')" : "selectMarket('" + m + "')"}">${!ready ? 'Open request' : done ? 'Review campaign' : t.held ? 'Inspect proof' : 'Confirm launch'} ${icon('arrow-right', 16)}</button></article>
 </div>
 <div class="worksplit"><article class="panel"><div class="row between"><h3>Recent activity</h3><button class="link" onclick="go('report')">View log ${icon('arrow-right', 14)}</button></div>${rowLog(3)}</article>
 <article class="panel"><div class="row between"><h3>Audience audit</h3><button class="link" onclick="go('event','mapping')">Field map</button></div>
 <div class="row donutrow"><div class="donut" style="--v:${100 * t.all.eligible / t.all.unique}%"><div><strong>${(100 * t.all.eligible / t.all.unique).toFixed(1)}%</strong><small>Eligible</small></div></div>
 <div class="stack small" style="gap:9px;flex:1"><div class="row between">Unique <b>${fmt(t.all.unique)}</b></div><div class="row between">Excluded <b>${fmt(t.all.excluded)}</b></div><div class="row between">Unmatched <b>${fmt(t.all.unmatched)}</b></div></div></div>
 <button class="wide" onclick="go('event','exceptions')">Open exceptions ${icon('arrow-right', 16)}</button></article></div>
 </div>`;
}
function metrics() {
    const t = totals(), den = S.cutoff || Object.fromEntries(t.rows.map(r => [r.m, r.ids])), d = Object.values(den).flat(), ot = d.filter(id => S.receipts[id]?.time <= 900).length;
    const timing = markets.map(m => {
        const r = den[m].map(id => S.receipts[id]).filter(Boolean), n = r.filter(x => x.time <= 900).length;
        return { m, n, total: den[m].length, onTime: n === den[m].length && n > 0, last: r.length ? Math.max(...r.map(x => x.time)) : null };
    });
    return { t, ot, d: d.length, rate: d.length ? +(ot * 100 / d.length).toFixed(2) + '%' : 'N/A', timing, pass: timing.filter(x => x.onTime).length };
}
function incidentText() {
    const { t, ot, d, rate, pass } = metrics(), r = S.log.at(-1);
    return `At ${clock()} UTC we have recorded ${fmt(t.sent)} unique MS-01 receipts. ${S.cutoff ? fmt(ot) + ' of ' + fmt(d) + ' eligible people at cutoff received an on-time invitation (' + rate + '). ' + pass + ' of 3 markets met the deadline.' : 'The 15:00 UTC deadline is still ahead.'}

${fmt(t.held)} invitations are held and ${fmt(t.ready)} are ready. ${productionSummary()}. ${t.held ? 'The coordinator will verify destinations, consent and fresh sign-off before releasing affected audiences.' : t.ready ? 'The program lead can record the release decision.' : 'The program lead will reconcile exceptions and review the incident.'}

${r ? 'Latest record at ' + clock(r.time) + ' UTC • ' + r.action + '. ' + r.detail : ''}
Next checkpoint • ${clock(Math.min(1439, S.minute + 15))} UTC. Independent simulation.`;
}
function exportLog() { download('MS-01-Evidence.json', JSON.stringify({ simulation: true, metrics: metrics().timing, atCutoff: S.cutoff, proofs: S.proofs, receipts: S.receipts, events: S.log, draft: S.draft }, null, 2), 'application/json'); }
function reportView() {
    const { t, ot, d, rate, timing, pass } = metrics();
    const ca = timing.find(row => row.m === 'CA');
    return `<div class="stack">
 <div class="row between"><div class="row"><span class="pill blue">MS-01</span>Meridian Summit · ${clock()} UTC</div><span class="small muted">${S.cutoff ? 'Eligibility frozen at the 15:00 cutoff' : 'Pre-launch preview · Deadline 15:00 UTC'}</span></div>
 <div class="grid4 kpis">
 ${kpi('On-time reach', S.cutoff ? rate : 'Pending', 'clock', 'blue', "showTiming()", fmt(ot) + ' / ' + fmt(d))}
 ${kpi('Markets on time', S.cutoff ? pass + ' / 3' : 'Pending', 'globe', 'sky', "showTiming()")}
 ${kpi('Unique receipts', fmt(t.sent), 'mail', 'good', "viewReceipts()")}
 ${kpi('Still unsent', fmt(t.held + t.ready), 'pause', 'warn', "go('release')")}</div>
 <div class="panel"><div class="row between"><h3>Delivery by market</h3><button class="sm" onclick="viewReceipts()">Inspect receipts</button></div>
 <div class="tablewrap mt delivery" tabindex="0"><table><thead><tr><th>Market</th><th>At cutoff</th><th>On time</th><th>Released</th><th>Latest UTC</th><th>Timing</th></tr></thead><tbody>${timing.map((r, i) => `<tr><td>${flag(r.m)} &nbsp; ${country[r.m]}</td><td>${S.cutoff ? fmt(r.total) : 'Pending'}</td><td>${fmt(r.n)}</td><td>${fmt(t.rows[i].count)}</td><td>${r.last ? clock(r.last) : '—'}</td><td>${r.last > 900 ? (r.last - 900) + ' min late' : r.onTime ? 'On time' : S.minute > 900 ? 'Missed' : 'Pending'}</td></tr>`).join('')}</tbody></table></div>
 <div class="row between mt"><span class="muted small">Each MS-01 recipient can receive one invitation. Changes after cutoff do not revise the original denominator.</span><button class="link" onclick="showTiming()">How it's calculated</button></div></div>
 <div class="grid3"><article class="panel"><div class="label">Source duplicates</div><h2 class="mt">1.00%</h2><p>100 older copies in 10,000 registration rows.</p></article>
 <article class="panel"><div class="label">CRM match rate</div><h2 class="mt">${((t.all.unique - t.all.unmatched) * 100 / t.all.unique).toFixed(2)}%</h2><p>${fmt(t.all.unique - t.all.unmatched)} of ${fmt(t.all.unique)} matched. Permission checked separately.</p></article>
 <article class="panel"><div class="label">Canadian recovery</div><h2 class="mt">${ca.last ? ca.last - 860 + ' min' : 'Open'}</h2><p>${ca.last ? 'Detected at 14:20 UTC. Final receipt ' + Math.max(0, ca.last - 900) + ' minutes after target.' : 'Tracked from the initial 14:20 UTC review.'}</p></article></div>
 <div class="worksplit"><section class="panel"><div class="row between"><h3>Decision log</h3><span class="pill">${S.log.length} events</span></div>${rowLog()}</section>
 <div class="stack"><div class="panel"><h3>Stakeholder update</h3><p class="small">Editable draft based on your recorded decisions. Review before using. Nothing is sent.</p>
 <textarea id="summaryDraft" class="wide mt" style="height:270px" aria-label="Update draft" maxlength="5000" oninput="S.draft=this.value;S.draftTime=S.minute;save()">${esc(S.draft || incidentText())}</textarea>
 <div id="printDraft"></div><div class="row mt"><button onclick="newSummary()">Regenerate</button><button class="primary" onclick="download('MS-01-Update.txt',$('summaryDraft').value)">Save text</button></div>${S.draft ? `<p class="small">Saved draft from ${clock(S.draftTime)} UTC. Regenerate to include later changes.</p>` : ''}</div>
 <div class="panel"><h3>Next improvement</h3><p>Check the localized path when a brief is accepted. Compare first-pass errors and time spent reviewing matched groups of briefs. Separate missing requirements from operator errors.</p><button class="link" onclick="go('playbooks','coaching')">Practice a proof review ${icon('arrow-right', 14)}</button></div></div></div></div>`;
}
function newSummary() { if (S.draft && !confirm('Replace your saved draft with a fresh summary?'))
    return; S.draft = ''; refresh('Draft refreshed'); }
function viewReceipts() {
    const all = Object.keys(S.receipts);
    modal('Release ledger', `<div class="stack"><div class="row between"><b>${fmt(all.length)} unique campaign contacts</b><button class="sm" onclick="exportLog()">Export evidence</button></div>
 <label class="field">Filter by attendee ID or market<input id="ledgerSearch" type="search" placeholder="M07501 or CA" oninput="ledgerRows()"></label><div id="ledger"></div></div>`);
    ledgerRows();
}
function ledgerRows() {
    const key = $('ledgerSearch').value.trim().toUpperCase();
    let rs = Object.entries(S.receipts).filter(([id, r]) => id.includes(key) || r.market === key);
    $('ledger').innerHTML = `<p>Showing ${Math.min(rs.length, 20)} of ${fmt(rs.length)} records</p>${rs.slice(0, 20).map(([id, r]) => `<div class="row between"><button class="link" onclick="MSData.trace('${esc(id)}')">${esc(id)}</button><span>${esc(r.market)} · v${esc(r.version)} · Snapshot ${esc(r.rev)}</span>${clock(r.time)} UTC</div>`).join('')}`;
}
function showTiming() { modal('Delivery measures', `<div class="stack"><p>At 15:00 UTC, freeze eligible IDs per market. Count only IDs with a receipt by that minute. Divide those receipts by the frozen audience for on-time reach. A market meets target when every eligible person in its frozen list receives a timely invitation.</p><p>Later eligibility changes affect future releases only. The ledger keeps original times. The latest receipt measures lateness from 15:00, while incident duration starts when the mismatch was found at 14:20.</p></div>`); }
function tour(i = 0) {
    const s = [
        ['Choose a route', 'You own a three-market invitation. The Canadian proof opens a US page. Can the other invitations go out on time?', 'Guided review starts at 14:20 UTC. Operator practice starts with an incomplete brief.', 'home', ''],
        ['Review the handoff', 'Check the missing input and the corrected brief. Open Handoffs to review the producer’s original receipt.', 'Practice mode requires acceptance and acknowledgement before release.', 'production', 'brief'],
        ['Trace the audience', '10,000 rows include 100 older copies. Separate 100 missing CRM matches from 200 opt-outs. Search M07501 to inspect the Canadian proof.', 'An opt-out removes the person and cancels prior market approval.', 'event', 'audience'],
        ['Decide what can go out', 'Keep independent lists checked for the split. Confirm 7,200 at 15:00. The unanswered repair goes to a backup. For a shared batch, hold all 9,600.', 'Acknowledge the repair, correct the path, pass QA, approve v3 and release the remainder.', 'release', 'CA'],
        ['Explain the outcome', 'Inspect the 15:00 denominator. Two markets were on time in the split run. The corrected release at 15:20 stayed late. Retry once and verify that no receipts were added.', 'Review the draft, export evidence and return to the scenario menu to compare the alternative.', 'report', ''],
        ['Teach the correction', 'Use the Growth Lab to weigh bookings against opt-outs. Diagnose a training need and try a new locale in the coaching assessment.', 'Training uses separate examples. It never changes a live simulation decision.', 'playbooks', 'sop']
    ][i];
    modal('Project tour · ' + (i + 1) + ' / 6', `<div class="stack"><div class="tourvisual"><div class="overline">Meridian Summit</div><h2>${s[0]}</h2></div><p>${s[1]}</p><div class="inset">${s[2]}</div><div class="row between"><button onclick="go('${s[3]}','${s[4]}')">Open ${routes[s[3]]}</button><div class="row">${i ? `<button aria-label="Previous" onclick="tour(${i - 1})">${icon('arrow-left')}</button>` : ''}<button class="primary" onclick="${i < 5 ? 'tour(' + (i + 1) + ')' : 'closeModal()'}">${i < 5 ? 'Next' : 'Finish'}</button></div></div>${i === 0 ? '<button class="ghost" onclick="caseMenu()">Choose a new scenario</button>' : ''}</div>`);
}
function about() {
    modal('About Catalyst', `<div class="stack"><div class="tourvisual"><div class="overline">Anjali D. Lewis</div><h2>Marketing operations portfolio</h2></div>
 <p>This independent project was built with AI-assisted design, code and testing. It does not represent Google or Google Operations Center. Meridian Summit, people, companies, campaign actions and all results are simulated.</p>
 <div class="inset">The hypothetical event has 120,000 prospects, a 50,000 attendee goal, 15 markets, 200 speakers, 75 campaigns, 300 assets, five teams and a fictional $10M envelope. MS-01 models one invitation across three markets and a companion media proof.</div>
 <p>Local rules generate the data and status summaries. No accounts, external requests or paid services. Use only invented data and load only your own backups. This practice tool uses simulated roles without access controls.</p></div>`);
}
function printReport() {
    if ($('printDraft'))
        $('printDraft').textContent = $('summaryDraft').value;
    window.print();
}
window.onbeforeprint = () => { if ($('printDraft'))
    $('printDraft').textContent = $('summaryDraft').value; };
function program() {
    const rows = [
        ['D−90', 'Jan 30', 'Define the event', 'Record the attendance objective, owners and constraints.', 'production', 'brief'],
        ['D−60', 'Mar 1', 'Rehearse registration', 'Map contacts, deduplicate rows and validate permission.', 'event', 'mapping'],
        ['D−31', 'Mar 30', 'Issue session invitations', 'Launch MS-01 with an independent approval for each market.', 'release', 'CA'],
        ['D−7', 'Apr 23', 'Prepare the rooms', 'Check seats and promote attendees in queue order.', 'event', 'sessions'],
        ['D0', 'Apr 30', 'Count attendance', 'Import check-ins and quarantine unmatched badges.', 'event', 'attendance'],
        ['D+2', 'May 2', 'Choose the next message', 'Split the checked-in and no-show journeys, then suppress ineligible IDs.', 'playbooks', 'journey']
    ];
    modal('Meridian Summit · Event plan', `<div class="stack"><div class="tourvisual"><div class="overline">Program context · Simulation</div><h2>April 30, 2027</h2></div>
 <p>The fictional program targets 50,000 attendees across 15 markets. Its $10M planning envelope covers 200 speakers, 75 campaigns, 300 assets and five teams. This workspace follows one campaign across three markets and one companion video brief. Real spend is $0.</p>
 <p class="small">Choose a milestone to inspect it. Each exercise uses a local snapshot. The campaign clock stays on March 30.</p>
 ${rows.map(([d, date, title, body, r, tab]) => menuBtn('calendar', d + ' · ' + date + ' · ' + title, body, "go('" + r + "','" + tab + "')")).join('')}</div>`);
}
let mediaURL;
function filmFile() {
    if (!mediaURL) {
        const raw = atob($('masterVideo').textContent.trim()), bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++)
            bytes[i] = raw.charCodeAt(i);
        mediaURL = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
    }
    return mediaURL;
}
function watchFilm() {
    modal('Meridian Summit · MS-V01', `<div class="stack"><video id="film" style="width:100%;border-radius:10px;background:#161233;aspect-ratio:16/9" controls muted playsinline aria-label="Meridian Summit invitation"><source src="${filmFile()}" type="video/mp4"></video>
 <div class="row between"><span class="small muted" id="filmDetails">Silent master · 15 seconds</span><button onclick="saveFilm()">Save MP4</button></div>
 <p class="small">Meridian Summit · The next horizon. Choose your sessions. Explore the summit program. Reserve a seat. Join us on April 30.</p></div>`);
    const el = $('film');
    el.onloadedmetadata = () => $('filmDetails').textContent = el.videoWidth + ' × ' + el.videoHeight + ' · ' + Math.round(el.duration) + 's · Silent';
    el.onerror = () => $('filmDetails').textContent = 'Save the MP4 for your device player.';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el.play().catch(() => { });
}
function saveFilm() { const a = document.createElement('a'); a.download = 'MS-V01.mp4'; a.href = filmFile(); document.body.append(a); a.click(); a.remove(); }
$('dialog').addEventListener('close', () => { if ($('film'))
    $('film').pause(); });
