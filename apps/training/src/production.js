// Production / MS-01 work orders, service levels and media proofs.
;
(() => {
    const expected = { outcome: 'Session bookings within 48 hours', channel: 'Email', markets: 'US, GB, CA', audience: 'Confirmed registrants with opt-in', asset: 'MS-01 / Session invitation', us: '/en-US/sessions', gb: '/en-GB/sessions', ca: '/fr-CA/sessions', deadline: '15:00', approver: 'Marketing lead' };
    const labels = { outcome: 'Goal', channel: 'Channel', markets: 'Markets', audience: 'Audience', asset: 'Asset', us: 'US destination', gb: 'UK destination', ca: 'Canada destination', deadline: 'Due time (UTC)', approver: 'Approver' };
    const draft = { ...expected, ca: '' };
    const videoSpec = { format: '1920 × 1080', path: '/en-US/sessions', tag: 'MS01-US-VID', owner: 'Media coordinator' };
    const producers = ['Manila studio', 'Bengaluru studio', 'Dublin studio'];
    const tabs = { brief: 'Campaign brief', handoff: 'Handoffs', incident: 'Incident I-01', media: 'Media proof' };
    const get = () => S.production;
    const issueList = d => Object.keys(expected).filter(k => d[k] !== expected[k]).map(k => d[k] ? labels[k] + ' must match “' + expected[k] + '”.' : labels[k] + ' is missing.');
    const assignment = (at, producer, backup, estimate, ack = null) => ({ at, producer, backup, estimate, ack, due: at + 15, escalated: false, forecast: at + estimate });
    const P = window.Prod = {};
    window.productionInit = (practice = false) => ({
        tab: practice ? 'brief' : 'incident', accepted: !practice, draft: { ...(practice ? draft : expected) },
        revisions: practice ? [] : [{ at: 787, fields: { ...draft }, issues: issueList(draft) }, { at: 790, fields: { ...expected }, issues: [] }],
        initial: practice ? null : assignment(795, producers[0], producers[1], 35, 804),
        repair: null, notifications: [], warned: false, updates: [], message: null,
        media: { ...videoSpec, format: '1080 × 1080', path: '/en-GB/sessions' }, history: [], frame: 0
    });
    const acked = h => !!h && Number.isInteger(h.ack);
    window.productionReady = () => !!get().accepted && acked(get().initial) && !issueList(get().draft).length;
    window.repairReceived = () => acked(get().repair);
    const hasCA = () => Object.values(S.receipts).some(r => r.market === 'CA');
    const who = h => h.escalated ? h.backup : h.producer;
    const message = (role, action, detail, at = S.minute) => {
        get().notifications.push({ role, action, detail, at });
        logEvent(role, action, detail);
        // A single clock step may cross several service boundaries. Preserve each effective time.
        if (at !== S.minute && S.log.at(-1)?.action === action) {
            S.log.at(-1).time = at;
            S.log.sort((a, b) => a.time - b.time);
        }
    };
    const time = (t) => esc(clock(t));
    const local = t => new Date(Date.UTC(2027, 2, 30, 0, t)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago', timeZoneName: 'short' });
    const stamp = t => `${time(t)} UTC · ${esc(local(t))}`;
    window.productionSummary = () => {
        let p = get(), r = p.repair;
        if (!p.accepted)
            return 'Complete the campaign brief';
        if (!p.initial)
            return 'Assign the campaign brief';
        if (!productionReady())
            return p.initial.escalated ? 'Backup receipt needed' : 'Awaiting producer receipt';
        if (!r)
            return 'Canadian proof needs a producer';
        if (!acked(r))
            return r.escalated ? 'Late handoff · ' + r.backup : 'Receipt due ' + clock(r.due) + ' UTC';
        return hasCA() ? 'Canadian market released' : 'Repair accepted · ' + who(r);
    };
    window.productionTick = () => {
        let p = get();
        if (!p)
            return;
        const jobs = [];
        if (S.minute >= 870 && !p.warned && !hasCA())
            jobs.push([870, () => {
                    p.warned = true;
                    message('Coordinator', '30-minute warning', 'Program lead notified in the simulation at 14:30 UTC. Canada has no release receipt. Check the proof and market isolation.', 870);
                }]);
        for (const [name, h] of [['Campaign', p.initial], ['CA repair', p.repair]])
            if (h && !acked(h) && !h.escalated && S.minute > h.due)
                jobs.push([h.due + 1, () => {
                        h.escalated = true;
                        h.forecast = Math.max(920, h.due + 15);
                        message('Intake coordinator', name + ' escalated', h.producer + ' missed the ' + clock(h.due) + ' UTC deadline. ' + h.backup + ' owns the work from ' + clock(h.due + 1) + ' UTC. New forecast ' + clock(h.forecast) + ' UTC.', h.due + 1);
                    }]);
        jobs.sort((a, b) => a[0] - b[0]).forEach(j => j[1]());
    };
    window.assignRepair = () => {
        const p = get();
        if (!productionReady())
            return false;
        if (p.repair)
            return true;
        if (S.minute < 865)
            advance(865);
        p.repair = assignment(S.minute, p.initial.producer, p.initial.backup, 30);
        message('Coordinator', 'CA repair assigned', `${p.repair.producer} must replace the US link with /fr-CA/sessions. Acknowledge by ${clock(p.repair.due)} UTC.`);
        return true;
    };
    function receipt(h, name) {
        if (!h || acked(h))
            return;
        productionTick();
        h.ack = S.minute;
        h.forecast = Math.max(h.forecast, h.ack + 5);
        message(who(h), name + ' acknowledged', `Received at ${clock()} UTC. Original deadline ${clock(h.due)} UTC. ${h.escalated ? 'Late receipt retained.' : 'Receipt target met.'}`);
    }
    window.receiveRepair = () => { if (!assignRepair())
        return false; receipt(get().repair, 'CA repair'); return true; };
    P.tab = k => { if (tabs[k]) {
        get().tab = k;
        refresh();
    } };
    P.review = () => {
        const p = get();
        if (p.accepted)
            return;
        const fields = Object.fromEntries(Object.keys(expected).map(k => [k, $('prod-' + k).value.trim()]));
        const issues = issueList(fields);
        p.draft = fields;
        p.revisions.push({ at: S.minute, fields: { ...fields }, issues });
        p.accepted = !issues.length;
        logEvent('Intake coordinator', p.accepted ? 'Brief accepted' : 'Brief returned', 'MS-01 v' + p.revisions.length + ' · ' + (issues.join(' ') || 'Three verified target paths. Production assignment available.'));
        if (p.accepted)
            p.tab = 'handoff';
        refresh(p.accepted ? 'Brief accepted. Assign a producer.' : 'Returned to marketing for correction.');
    };
    P.edit = (key, value) => { if (!get().accepted && Object.hasOwn(expected, key))
        get().draft[key] = value; save(); };
    P.fill = () => { if (!get().accepted) {
        for (const k of Object.keys(expected))
            $('prod-' + k).value = expected[k];
        get().draft = { ...expected };
        save();
        $('prod-review').focus();
        toast('Requirements filled. Review to create a new version.');
    } };
    P.assign = () => {
        const p = get();
        if (!p.accepted || p.initial)
            return;
        const a = $('prod-primary').value, b = $('prod-backup').value, n = Number($('prod-estimate').value);
        if (a === b || ![a, b].every(x => producers.includes(x)))
            return toast('Choose different primary and backup studios.');
        if (!Number.isInteger(n) || n < 5 || n > 90)
            return toast('Estimate 5 to 90 whole minutes.');
        p.initial = assignment(S.minute, a, b, n);
        message('Intake coordinator', 'Campaign assigned', `Brief v${p.revisions.length} to ${a} • backup ${b} • ${n} min estimate • receipt due ${clock(p.initial.due)} UTC.`);
        refresh('Work order assigned.');
    };
    P.ack = () => { receipt(get().initial, 'Campaign'); refresh('Producer receipt logged.'); };
    P.assignRepair = () => { if (assignRepair())
        refresh('Repair assigned.'); };
    P.receive = () => { if (receiveRepair())
        refresh('Repair acknowledged.'); };
    P.jump = t => { if (t > S.minute && Number.isInteger(t)) {
        advance(t);
        refresh('Clock advanced to ' + clock() + ' UTC.');
    } };
    P.note = () => { const p = get(), body = $('prod-note').value.trim(); if (!body)
        return toast('Enter a status update first.'); p.updates.push({ at: S.minute, body }); p.message = null; message('Coordinator', 'Stakeholder update', body); refresh('Update recorded in the simulated queue.'); };
    const pill = (t, c = 'blue') => `<span class="pill ${c}">${esc(t)}</span>`;
    const nav = (k, label, primary = false) => `<button class="${primary ? 'primary' : ''}" onclick="Prod.tab('${k}')">${esc(label)} ${icon('arrow-right', 15)}</button>`;
    const style = `<style>
 .pr-split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:start;gap:16px}
 .pr-split>*{min-width:0}.pr-list{display:grid;gap:0;min-width:0}.pr-line{padding:11px 0;border-bottom:1px solid #e8e9f2;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:5px 14px;font-size:13px}
 .pr-line:last-child{border:0}.pr-line strong{overflow-wrap:anywhere;min-width:0}.pr-line .muted{font-size:13px}
 .pr-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(187px,100%),1fr));gap:13px}
 .pr-fields>*{min-width:0}.pr-fields input,.pr-fields select{min-width:0;max-width:100%}
 .pr-stamp{font-size:12px;letter-spacing:.025em;font-variant-numeric:tabular-nums;color:#676c86}
 .pr-timeline{padding:4px 0 0 9px}.pr-entry{padding:0 0 14px 18px;position:relative;border-left:1px solid #dcddf0;overflow-wrap:anywhere;font-size:14px}.pr-entry:before{content:"";position:absolute;border-radius:50%;width:9px;height:9px;background:#6863c4;left:-5px;top:5px;box-shadow:0 0 0 3px white}.pr-entry:last-child{padding-bottom:0;border-color:transparent}.pr-entry p{font-size:13px}
 .pr-alert{margin:0;padding-left:20px;font-size:14px}.pr-cover{border-radius:14px;overflow:hidden;color:white;background:#211849;position:relative}.pr-cover svg{width:100%;height:auto;display:block}.pr-frames{display:flex;gap:4px;padding:8px;background:#f2f3fb;border-radius:12px;margin-top:12px}.pr-frames button{flex:1;font-size:12px;min-width:0;padding:7px 4px}
 .pr-meter{margin:15px 0;background:#eeedf9;border-radius:5px;height:6px;overflow:hidden}.pr-meter span{height:100%;display:block;background:#645bd2;border-radius:5px}.pr-note{width:100%;min-height:106px;max-width:100%;resize:vertical}
 @media(max-width:830px){.pr-split{grid-template-columns:minmax(0,1fr)}}
 </style>`;
    const fields = (pairs) => `<div class="pr-list">${pairs.map(([k, v]) => `<div class="pr-line"><span class="muted">${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}</div>`;
    const issues = a => a.length ? `<div class="notice mt"><strong>Changes required</strong><ul class="pr-alert">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    const briefInfo = r => fields(Object.entries(labels).map(([k, v]) => [v, r[k] || 'Missing']));
    P.inspect = (i) => { const r = get().revisions[i]; if (r)
        modal('MS-01 · Brief v' + (i + 1), style + `<p>${stamp(r.at)}</p>${issues(r.issues)}${briefInfo(r.fields)}`); };
    function brief() {
        const p = get(), last = p.revisions.at(-1);
        return `<div class="pr-split">
  <article class="panel"><div class="row between"><h2>Session invitations</h2>${pill(p.accepted ? 'Accepted' : last ? 'Returned' : 'Intake draft', p.accepted ? 'good' : 'warn')}</div>
  <p>MS-01 · Meridian Summit · 30 March 2027</p>
  ${p.accepted ? briefInfo(p.draft) + `<div class="row mt">${nav('handoff', 'View producer receipt', true)}</div>` :
            `<p class="mt">Review marketing’s request against the launch requirements. Missing or mismatched fields send the brief back for revision.</p>
  ${last ? issues(last.issues) : ''}
  <div class="pr-fields mt">${Object.entries(labels).map(([k, l]) => `<label class="field">${l}<input maxlength="100" id="prod-${k}" oninput="Prod.edit('${k}',this.value)" value="${esc(p.draft[k])}" placeholder="${esc(expected[k])}" ${k === 'deadline' ? 'type="time"' : ''}></label>`).join('')}</div>
  <div class="row mt"><button class="primary" id="prod-review" onclick="Prod.review()">Review brief</button>${last ? '<button id="prod-fill" onclick="Prod.fill()">Use required values</button>' : ''}</div>`}</article>
  <div class="stack"><article class="panel"><div class="row between"><h3>Revision history</h3>${pill(p.revisions.length + ' saved')}</div>
  ${p.revisions.length ? p.revisions.map((r, i) => `<div class="pr-line"><div><strong>v${i + 1} · ${r.issues.length ? 'Returned' : 'Accepted'}</strong><div class="pr-stamp">${stamp(r.at)}</div></div><button class="sm" aria-label="View brief version ${i + 1}" onclick="Prod.inspect(${i})">Inspect</button></div>`).reverse().join('') : '<p>Review the draft to preserve the first version.</p>'}
  </article><article class="panel"><h3>Creative requirements</h3><p>Use “Choose your Meridian sessions” and a “Reserve a seat” button. Localize for French Canadian registrants and use a neutral greeting for missing names.</p>
  ${fields([['US', expected.us], ['UK', expected.gb], ['Canada', expected.ca], ['Response window', '15 minutes'], ['Release target', '15:00 UTC · 10:00 CDT']])}
  <p class="small">Require current consent. Suppress previous recipients and hold all unsent lists if an error cannot be isolated.</p></article></div></div>`;
    }
    const crew = (id, label, sel) => `<label class="field">${label}<select id="${id}">${producers.map((n, i) => `<option ${i === sel ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const jumps = h => {
        let stops = [...new Set([870, ...(h && !acked(h) ? [h.due, h.due + 1] : []), 900, 910, 920])].filter(t => t > S.minute).sort((a, b) => a - b);
        return stops.length ? `<div class="mt"><div class="label">Advance the case clock · UTC</div>
  <div class="row" style="margin-top:8px">${stops.map(t => `<button class="sm" onclick="Prod.jump(${Number(t)})">${time(t)}${h && t === h.due ? ' · Due' : h && t === h.due + 1 ? ' · Late' : t === 870 ? ' · Warning' : t === 900 ? ' · Launch' : ''}</button>`).join('')}</div></div>` : '';
    };
    function service(h, repair) {
        const mins = h.due - S.minute, elapsed = (acked(h) ? h.ack : S.minute) - h.at, status = acked(h) ? h.escalated ? 'Received late' : 'Received on time' : h.escalated ? 'Escalated' : mins === 0 ? 'Due now' : mins + ' min remaining';
        return `<div class="row between"><h3>${repair ? 'Repair handoff' : 'Production handoff'}</h3>${pill(status, h.escalated ? 'bad' : acked(h) ? 'good' : 'warn')}</div>
  <div class="pr-meter"><span style="width:${Math.min(100, Math.max(0, elapsed * 100 / 15))}%;${h.escalated ? 'background:#b73454' : ''}"></span></div>
  <p class="small">${elapsed} min elapsed · 15 min acknowledgement target</p>
  ${fields([['Owner', who(h)], ['Assigned', clock(h.at) + ' UTC · ' + local(h.at)], ['Receipt due', clock(h.due) + ' UTC · ' + local(h.due)], ['Backup', h.backup], ['Received', acked(h) ? clock(h.ack) + ' UTC · ' + local(h.ack) : 'Pending'], ['Initial estimate', h.estimate + ' min'], ['Latest forecast', clock(h.forecast) + ' UTC'], ['Launch deadline', '15:00 UTC']])}
  ${h.escalated ? `<div class="notice mt">The original studio missed its deadline. ${esc(h.backup)} took over at ${time(h.due + 1)} UTC. The missed receipt stays in the service record.</div>` : ''}
  ${acked(h) ? '' : `<div class="row mt"><button class="primary" id="${repair ? 'prod-ack-repair' : 'prod-ack'}" onclick="Prod.${repair ? 'receive' : 'ack'}()">Acknowledge as ${esc(who(h))}</button></div>`}
  ${acked(h) && !repair ? '' : jumps(h)}`;
    }
    const queue = () => `<article class="panel"><div class="row between"><h3>Production queue</h3>${pill('Local only')}</div>
 <div class="pr-timeline mt">${get().notifications.slice().reverse().map(n => `<div class="pr-entry"><div class="pr-stamp">${time(n.at)} UTC · ${esc(n.role)}</div><strong>${esc(n.action)}</strong><p>${esc(n.detail)}</p></div>`).join('') || '<p>Receipts, escalations and updates will appear here.</p>'}</div></article>`;
    const setup = () => `<div class="panel"><h2>Waiting for sign-off</h2><p>Complete the brief review and confirm the producer’s receipt before assigning the repair.</p><div class="row mt">${get().accepted ? nav('handoff', 'Complete handoff', true) : nav('brief', 'Review campaign brief', true)}</div></div>`;
    function handoff() {
        const p = get();
        if (!p.accepted)
            return setup();
        return `<div class="pr-split"><div class="stack"><article class="panel">
  <div class="label">MS-01 · Brief v${p.revisions.length}</div><h2 class="mt">Global production order</h2>
  <p>Produce the US, UK and French Canadian session invitations. Return the three proofs to the coordinator before marketing approval.</p>
  <div class="sep"></div>
  ${p.initial ? service(p.initial, false) :
            `<div class="stack">${crew('prod-primary', 'Producer', 0)}${crew('prod-backup', 'Backup studio', 1)}
  <label class="field">Estimated work in minutes<input id="prod-estimate" type="number" value="35" min="5" max="90"></label>
  <p>Assigned at ${stamp(S.minute)}. Acknowledgement due at ${stamp(S.minute + 15)}.</p>
  <div><button class="primary" id="prod-assign" onclick="Prod.assign()">Assign work order</button></div></div>`}
  </article>${productionReady() ? `<article class="panel"><div class="row between"><h3>French Canadian repair</h3>${pill(repairReceived() ? 'Acknowledged' : p.repair ? 'Assigned' : 'Needs assignment', repairReceived() ? 'good' : 'warn')}</div><p>The initial order covers three markets. The repair is tracked separately.</p><div class="row mt">${nav('incident', 'View incident', true)}</div></article>` : ''}</div>
  <div class="stack"><article class="panel"><h3>Scope and ownership</h3>${fields([['Intake', 'Campaign coordinator'], ['Approver', expected.approver], ['Asset', expected.asset], ['Required windows', '15 min receipt · 30 min warning']])}<div class="row mt">${nav('brief', 'View brief')}</div></article>${queue()}</div></div>`;
    }
    function incident() {
        if (!productionReady())
            return setup();
        const p = get(), r = p.repair, closed = hasCA(), count = typeof eligibleIds === 'function' ? eligibleIds('CA').filter(k => !S.receipts[k]).length : 2400;
        const note = closed ? 'The Canadian invitations have been released. Review the final receipt log against the original deadline.' :
            `The CA v2 link opened the US page. ${fmt(count)} Canadian invitations remain unsent. ${r ? who(r) + ' owns the repair. The forecast is ' + clock(r.forecast) + ' UTC.' : 'The coordinator needs to assign a producer.'} We will confirm the corrected destination and obtain fresh approval before release.`;
        const controls = !r ? `<button id="prod-assign-repair" class="primary" onclick="Prod.assignRepair()">Assign repair${S.minute < 865 ? ' at 14:25' : ''}</button>` : repairReceived() || r.escalated ? '' : `<button onclick="Prod.jump(${Number(r.due + 1)})">Simulate missed receipt</button>`;
        return `<div class="pr-split"><div class="stack">
  <article class="panel"><div class="row between"><div class="label">I-01 · CA / fr-CA</div>${pill(closed ? 'Released' : r && r.escalated && !acked(r) ? 'Escalated' : repairReceived() ? 'Repair accepted' : 'Review needed', closed ? 'good' : 'warn')}</div>
  <h2 class="mt">Wrong destination in v2</h2><p>The French Canadian button points to the US page. Route it back to production, review the new proof and get a fresh sign-off.</p>
  ${fields([['Original link', '/en-US/sessions'], ['Required link', expected.ca], ['Unsent CA audience', fmt(count)], ['Launch deadline', '15:00 UTC · 10:00 CDT']])}
  <div class="row mt">${controls}<button ${repairReceived() ? 'class="primary"' : ''} onclick="go('release')">Open release desk ${icon('arrow-right', 15)}</button></div>
  </article>
  ${r ? `<article class="panel">${service(r, true)}</article>` : ''}
  </div><div class="stack"><article class="panel"><h3>Update the marketing lead</h3><p>Review this draft before adding it to the local queue. No external message will be sent.</p>
  <label class="field mt">Stakeholder update<textarea id="prod-note" class="pr-note" maxlength="800" oninput="S.production.message=this.value;save()">${esc(p.message ?? note)}</textarea></label>
  <div class="row mt"><button id="prod-post" onclick="Prod.note()">Record update</button><button class="ghost sm" onclick="S.production.message=null;refresh()">Refresh draft</button></div></article>
  ${queue()}</div></div>`;
    }
    const rulesVideo = m => [
        m.format !== videoSpec.format ? 'Wrong dimensions. Use the 1920 × 1080 landscape master.' : '',
        m.path !== videoSpec.path ? 'Wrong destination. The US placement must open /en-US/sessions.' : '',
        m.tag !== videoSpec.tag ? 'The tracking code must match MS01-US-VID.' : '',
        !['Media coordinator', 'Video lead'].includes(m.owner) ? 'Assign a proof owner.' : ''
    ].filter(Boolean);
    const videoSnapshot = () => Object.fromEntries(Object.keys(videoSpec).map(k => [k, $('prod-vid-' + k).value.trim()]));
    P.saveMedia = () => { get().media = videoSnapshot(); save(); const e = $('prod-video-state'); if (e)
        e.textContent = 'Awaiting review'; const report = $('prod-video-result'); if (report)
        report.innerHTML = ''; };
    P.checkMedia = () => {
        const p = get();
        p.media = videoSnapshot();
        const errors = rulesVideo(p.media);
        const last = p.history.at(-1);
        if (last && JSON.stringify(last.snapshot) === JSON.stringify(p.media))
            return refresh('No change since the last check.');
        p.history.push({ snapshot: { ...p.media }, errors, at: S.minute });
        logEvent(p.media.owner || 'Coordinator', 'Media proof v' + p.history.length + (errors.length ? ' blocked' : ' passed'), 'MS-V01 • ' + (errors.join(' ') || 'US placement verified. No ad was purchased.'));
        refresh(errors.length ? errors.length + ' checks failed.' : 'Placement passed QA.');
    };
    P.restoreMedia = () => { get().media = { ...videoSpec }; refresh('Master values restored. Run the checklist again.'); };
    P.videoVersion = i => {
        const h = get().history[i];
        if (!h)
            return;
        modal('MS-V01 · Proof v' + (i + 1), style + `<p>${stamp(h.at)}</p>${fields([['Dimensions', h.snapshot.format], ['Destination', h.snapshot.path], ['Tracking code', h.snapshot.tag], ['Owner', h.snapshot.owner]])}${issues(h.errors) || pill('QA passed', 'good')}`);
    };
    P.frame = i => { get().frame = i; refresh(); };
    const frames = [['00:00', 'Meridian Summit', 'The next horizon.'], ['00:06', 'Choose your sessions', 'Explore the summit program.'], ['00:12', 'Reserve a seat', 'Join us on April 30.']];
    const preview = i => {
        const f = frames[i] || frames[0];
        return `<div class="pr-cover mt" style="background:linear-gradient(100deg,#121339eb,#36296528),var(--land) center/cover">
  <svg role="img" aria-label="Video storyboard, ${f[1]}" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg">
   <g fill="none" stroke="#fdfbff" stroke-width="1.5" opacity=".45">
   ${Array.from({ length: 21 }, (_, n) => `<ellipse cx="603" cy="170" rx="${170 - n * 4}" ry="228" transform="rotate(${n * 3 + Number(i) * 7} 603 170)" />`).join('')}
   </g>
   <g fill="white" font-family="DM,Arial,sans-serif">
   <text x="37" y="53" font-size="16" letter-spacing="3">MERIDIAN  /  2027</text>
   <text x="35" y="193" font-size="47" font-weight="700" letter-spacing="-1">${f[1]}</text>
   <text x="37" y="230" font-size="22">${f[2]}</text>
   <text x="37" y="320" font-size="16">${f[0]}   /   00:15</text>
   <rect x="170" y="312" height="4" width="425" rx="2" opacity=".3"/><rect x="170" y="312" height="4" width="${3 + Number(i) * 170}" rx="2"/>
   </g>
  </svg></div>
  <div class="pr-frames">${['Opening', 'Program', 'Call to action'].map((n, j) => `<button onclick="Prod.frame(${j})" aria-pressed="${i === j}" class="${i === j ? 'primary' : 'ghost'}">${n}</button>`).join('')}</div>`;
    };
    const selectMedia = (key, name, vals, m) => `<label class="field">${name}<select id="prod-vid-${key}" onchange="Prod.saveMedia()">${vals.map(v => `<option value="${esc(v)}" ${v === m[key] ? 'selected' : ''}>${esc(v || 'Choose owner')}</option>`).join('')}</select></label>`;
    function media() {
        const p = get(), m = p.media, last = p.history.at(-1), current = last && JSON.stringify(m) === JSON.stringify(last.snapshot);
        return `<div class="pr-split"><div class="stack">
  <article class="panel"><div class="row between"><div class="label">MS-V01 · US video placement</div>${pill('Simulation')}</div>
  <h2 class="mt">15-second session teaser</h2><p>Landscape storyboard · 3 key frames · No delivery or ad spend</p>
  ${preview(p.frame)}
  <div class="row mt"><button class="primary" onclick="watchFilm()">${icon("play")}Preview film</button><button onclick="saveFilm()">${icon("download")}Save MP4</button></div>
  <div class="sep"></div><h3>Placement requirements</h3>
  ${fields([['Master', 'MP4 · 1920 × 1080 · 16:9'], ['Market', 'US / en-US'], ['Destination', videoSpec.path], ['Tracking code', videoSpec.tag]])}
  <p class="small">This check uses the candidate’s delivery metadata. The storyboard shows the approved composition. Email audience totals stay separate.</p></article>
  </div><div class="stack">
  <article class="panel"><div class="row between"><h3>Candidate metadata</h3>
  <span class="pr-stamp" id="prod-video-state">${current ? 'v' + p.history.length + ' · ' + (last.errors.length ? 'Blocked' : 'Passed') : 'Awaiting review'}</span></div>
  <div class="stack mt">
   ${selectMedia('format', 'MP4 dimensions', ['1080 × 1080', '1920 × 1080', '1080 × 1920'], m)}
   <label class="field">Destination<input id="prod-vid-path" value="${esc(m.path)}" oninput="Prod.saveMedia()" maxlength="100"></label>
   <label class="field">Tracking code<input id="prod-vid-tag" value="${esc(m.tag)}" oninput="Prod.saveMedia()" maxlength="50"></label>
   ${selectMedia('owner', 'Proof owner', ['Media coordinator', 'Video lead', ''], m)}
  </div>
  <div aria-live="polite" id="prod-video-result">${current ? issues(last.errors) || '<div class="mt">' + pill('All four checks passed', 'good') + '</div>' : ''}</div>
  <div class="row mt"><button class="primary" id="prod-media-test" onclick="Prod.checkMedia()">Run media QA</button>
   <button id="prod-media-fix" onclick="Prod.restoreMedia()">Use approved specs</button></div></article>
  <article class="panel"><h3>Review history</h3>
  ${p.history.map((h, i) => `<div class="pr-line"><div><strong>v${i + 1} · ${h.errors.length ? h.errors.length + ' failed' : 'Passed'}</strong><div class="pr-stamp">${stamp(h.at)}</div></div><button aria-label="Inspect media proof version ${i + 1}" class="sm" onclick="Prod.videoVersion(${i})">Inspect</button></div>`).reverse().join('') || '<p>Run media QA to create a versioned proof.</p>'}</article>
  </div></div>`;
    }
    window.renderProduction = tab => {
        const p = get(), views = { brief, handoff, incident, media };
        if (Object.hasOwn(tabs, tab))
            p.tab = tab;
        if (!Object.hasOwn(tabs, p.tab))
            p.tab = 'brief';
        return style + `<div class="stack"><nav class="tabs" aria-label="Production views">${Object.entries(tabs).map(([key, name]) => `<button class="${key === p.tab ? 'active' : ''}" aria-pressed="${key === p.tab}" onclick="Prod.tab('${key}')">${name}</button>`).join('')}</nav>${views[p.tab]()}</div>`;
    };
})();
