// Production workspace. All review and handoff decisions are recorded locally.
;
(() => {
    const css = `<style>
 .wk-card{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px;align-items:start}
 .wk-details{display:grid;gap:11px;min-width:0}
 .wk-key{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:4px 12px;font-size:14px}
 .wk-key strong,.wk-wrap{word-break:normal;overflow-wrap:anywhere}
 .wk-proof{background:linear-gradient(120deg,#25244e,#443799);color:white;border-radius:13px;padding:22px;overflow-wrap:anywhere;min-width:0}
 .wk-proof h3{font-size:21px;color:white;letter-spacing:-.5px;margin-top:12px}.wk-proof .wk-copy{font-size:15px;color:#f0f1ff;margin:10px 0 18px;line-height:1.5;max-height:176px;overflow:auto;white-space:pre-wrap}
 .wk-proof .label{color:#d9d6ff}.wk-proof code{font-size:13px;color:#eceaff}.wk-full{max-height:none!important}
 .wk-link{background:#f4f4fc;border-radius:10px;padding:10px 13px;font-size:14px;word-break:break-word;overflow-wrap:anywhere}
 .wk-line{padding:16px 0;border-top:1px solid #e4e6f0;overflow-wrap:anywhere}.wk-line:last-child{padding-bottom:0}
 .wk-log{padding-left:14px;border-left:2px solid #cdcbf4;overflow-wrap:anywhere}.wk-log p{font-size:14px;line-height:1.45}
 .wk-warn{color:#a54021;font-size:14px;font-weight:700}.wk-bad{color:#a43146;font-size:14px;font-weight:700}
 .wk-opt{display:flex;align-items:flex-start;gap:9px;font-size:14px}.wk-opt input{flex:none}
 .wk-errors:empty{display:none}.wk-errors{font-size:14px;color:#ab2942}.wk-filter{max-width:100%}
 .wk-v{background:#e7e7ff;color:#4840aa;padding:4px 8px;border-radius:7px;font-size:12px;font-weight:700}
 .wk-card article,.wk-card div{min-width:0}.wk-date{font-variant-numeric:tabular-nums}
 @media(max-width:850px){.wk-card{grid-template-columns:minmax(0,1fr)}.wk-proof{padding:17px}.wk-proof h3{font-size:19px}}
 </style>`;
    const W = window.Work = {};
    let campaign = null, tab = 'proofs', filter = 'all', market = 'all';
    const proof = (c, rid) => c.assets.find(a => a.region === rid);
    const reg = i => C().regions[i], asset = i => proof(C(), reg(i)?.id), task = i => C().tasks[i];
    const entry = (action, by, reason, time = now()) => ({ action, by, reason, at: time });
    const button = (label, handler, cls = '', id = '') => `<button ${id ? 'id="wk-' + id + '"' : ''} class="${cls}" onclick="Work.${handler}">${label}</button>`;
    const badge = (s, k = 'blue') => `<span class="pill ${k}">${esc(s)}</span>`;
    const key = (n, v) => `<div class="wk-key"><span class="muted">${esc(n)}</span><strong>${esc(v)}</strong></div>`;
    const dt = s => s ? when(s) : 'No deadline';
    const late = s => Boolean(s) && new Date(s).getTime() < Date.now();
    const field = (k, l, v = '', max = 160, t = 'text', required = true) => `<label class="field">${l}<input type="${t}" id="wk-${k}" value="${esc(v || '')}" maxlength="${max}" ${required ? "required" : ""}></label>`;
    const area = (k, l, v = '', max = 1200, rows = 3) => `<label class="field">${l}<textarea id="wk-${k}" rows="${rows}" maxlength="${max}">${esc(v || '')}</textarea></label>`;
    const val = k => $('wk-' + k).value.trim();
    const options = (arr, v) => arr.map(([k, s]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(s)}</option>`).join('');
    const fail = s => { const el = $('wk-error'); if (el) {
        el.textContent = s;
        el.focus();
    }
    else
        toast(s); };
    const controls = (label, cmd) => `<div id="wk-error" class="wk-errors" role="alert" tabindex="-1"></div><div class="row">${button(label, cmd, 'primary', 'save')}<button onclick="closeModal()">Cancel</button></div>`;
    const logList = list => `<div class="stack">${[...(list || [])].reverse().map(e => `<div class="wk-log"><div class="muted small">${esc(dt(e.at))} · ${esc(e.by)}</div><b>${esc(e.action)}</b><p>${esc(e.reason)}</p></div>`).join('') || '<p>No changes recorded.</p>'}</div>`;
    const failReady = reason => ({ ok: false, reason });
    // Retain exact reviewed values so a restored edit cannot inherit a stale review.
    const snapshot = a => JSON.stringify([a.region, a.version, a.locale, a.expectedPath, a.target, a.subject, a.body, a.owner, a.due]);
    const hasReview = (a, k) => a?.[k]?.version === a?.version && a?.[k]?.by && a[k].reason && a.reviewed === snapshot(a);
    function proofStatus(c, rid) {
        const r = c.regions.find(rr => rr.id === rid), a = proof(c, rid);
        if (!r || !a)
            return failReady('Missing proof');
        if (a.locale !== r.locale || a.expectedPath !== r.path)
            return failReady('Update changed requirements');
        if (!a.subject?.trim() || !a.body?.trim() || !a.owner?.trim() || !Number.isFinite(Date.parse(a.due)))
            return failReady('Incomplete proof');
        if (!validPath(a.target) || r.path !== a.target)
            return failReady('Destination mismatch');
        if (a.returned)
            return failReady('Returned for revision');
        if (!hasReview(a, 'qa'))
            return failReady('QA required');
        if (!hasReview(a, 'approval'))
            return failReady('Sign-off required');
        return { ok: true, reason: 'Signed off' };
    }
    const openTasks = (c, rid) => c.tasks.filter(t => t.required !== false && t.status !== 'done' && (t.region === 'all' || t.region === rid));
    W.proofCheck = proofStatus;
    W.ready = (c, rid) => {
        const s = proofStatus(c, rid);
        if (!s.ok)
            return s;
        const jobs = openTasks(c, rid);
        if (jobs.length)
            return failReady(jobs.some(t => t.status === 'blocked') ? 'Required task blocked' : 'Required work open');
        return { ok: true, reason: 'Ready' };
    };
    W.invalidate = (c, rid, reason) => {
        const a = proof(c, rid);
        if (!a)
            return;
        a.qa = null;
        a.approval = null;
        a.reset = String(reason || 'Audience changed');
        (a.changes ??= []).push(entry('Review reset on v' + a.version, 'Campaign controls', a.reset));
    };
    W.seed = c => {
        const at = now(), due = c.due || at.slice(0, 16), owner = c.owner || 'Program lead';
        c.assets = c.regions.map((r, i) => {
            const f = /^fr/i.test(r.locale), bad = i === c.regions.length - 1;
            const a = { id: uid(), region: r.id, version: 2, subject: f ? 'Choisissez vos sessions' : 'Choose your Meridian sessions', body: f ? 'Bonjour,\n\nDécouvrez le programme du sommet et réservez votre place.' : 'Hello,\n\nExplore the summit program and reserve your seat for April 30.', target: bad ? (c.regions[0].path === r.path ? '/unmatched/sessions' : c.regions[0].path) : r.path, expectedPath: r.path, owner, due, locale: r.locale, qa: null, approval: null, returned: false, reset: '', history: [], changes: [entry('Proof v2 imported', owner, 'Sample campaign creative.', at)] };
            if (!bad) {
                a.reviewed = snapshot(a);
                a.qa = { version: 2, by: 'Quality lead', at, reason: 'Copy, locale and destination verified.' };
                a.approval = { version: 2, by: owner, at, reason: 'Cleared for the selected market.' };
                a.changes.push(entry('QA passed on v2', a.qa.by, a.qa.reason, at), entry('Signed off v2', owner, a.approval.reason, at));
            }
            return a;
        });
        const done = { id: uid(), title: 'Confirm campaign requirements', owner, due, initialDue: due, region: 'all', status: 'done', completedAt: at, required: true, ack: at, backup: 'Production lead', blocker: '', notes: 'Review targets for each locale.', escalated: false, history: [entry('Completed', owner, 'Market destinations and channels confirmed.', at)] };
        c.tasks = [done, { ...done, id: uid(), title: 'Summarize the launch for marketing', status: 'open', completedAt: null, required: false, notes: 'Include the markets held and the next owner.', ack: null, history: [entry('Assigned', owner, 'Optional post-launch follow-up.', at)] }];
    };
    function preview(a, full = false) {
        return `<div class="wk-proof"><div class="label">${esc(a.locale)} · Proof v${esc(a.version)}</div><h3>${esc(a.subject)}</h3><div class="wk-copy ${full ? 'wk-full' : ''}" tabindex="0">${esc(a.body)}</div><code>${esc(a.target)}</code></div>`;
    }
    const pathCheck = (a, r) => a.target !== r.path ? `<div class="wk-bad">Wrong destination. Revise the proof before QA.</div>` : a.expectedPath !== r.path || a.locale !== r.locale ? '<div class="wk-warn">Requirements have changed. Save a new version.</div>' : '';
    function proofCard(r, i) {
        const c = C(), a = proof(c, r.id), s = proofStatus(c, r.id), jobs = openTasks(c, r.id);
        const version = a ? 'v' + a.version : 'No proof';
        const canReview = a && !a.returned && a.locale === r.locale && a.target === r.path && a.expectedPath === r.path;
        return `<article class="proofLine"><button class="proofSubject" onclick="selectProof('${r.id}')">${flag(r)}<span><b>${esc(r.label)}</b><small>${esc(r.locale)} · ${version}</small></span></button>
 <div class="proofName"><b>${esc(a?.subject || 'Create the first version')}</b><small>${a ? esc(a.owner) + ' · ' + shortDate(a.due, true) : esc(r.path)}</small></div>
 <div>${badge(s.reason, s.ok ? 'good' : a?.target !== r.path && a ? 'warn' : 'blue')}${jobs.length ? `<button class="link" onclick="Work.switch('tasks')">${jobs.length} required task${jobs.length === 1 ? '' : 's'}</button>` : ''}</div>
 <div class="row proofButtons">${!a ? button('Create proof', `edit(${i})`, 'sm primary', 'new-' + i) : !s.ok && canReview ? hasReview(a, 'qa') ? button('Sign off', `review(${i},'approve')`, 'sm primary', 'approve-' + i) : button('Review QA', `review(${i},'qa')`, 'sm primary', 'qa-' + i) : !s.ok ? button('Revise proof', `edit(${i})`, 'sm primary', 'edit-' + i) : `<button class="sm" onclick="selectProof('${r.id}')">View proof</button>`}
 <button title="Proof options" aria-label="${esc(r.label)} actions" class="square ghost" onclick="selectProof('${r.id}');detailMenu()">${icon('more', 17)}</button></div></article>`;
    }
    W.copy = i => {
        const ref = C().assets[Number($('wk-source').value)];
        if (!ref || ref.region === reg(i).id)
            return;
        $('wk-subject').value = ref.subject;
        $('wk-body').value = ref.body;
        $('wk-source').value = '';
        $('wk-subject').focus();
    };
    W.edit = i => {
        const r = reg(i), a = asset(i);
        modal((a ? 'Revise proof' : 'Create proof') + ' · ' + r.label, `<div class="stack">
  <div class="wk-link inset"><div class="label">Approved destination · ${esc(r.locale)}</div>${esc(r.path)}</div>
  ${!a && C().assets.length ? `<label class="field">Start from another draft (optional)<select id="wk-source" onchange="if(this.value!=='') Work.copy(${i})"><option value="">Select copy to localize</option>${C().assets.map((v, n) => `<option value="${n}">${esc(scope(v.region))} · v${esc(v.version)}</option>`).join('')}</select></label>` : ''}
  ${field('subject', 'Localized subject or headline', a?.subject, 200)}
  ${area('body', 'Localized copy', a?.body, 6500, 5)}
  ${field('target', 'Actual landing URL', a?.target || r.path, 1800)}
  <div>${button('Use approved destination', `fix(${i})`, 'link', 'fix')}</div>
  ${field('owner', 'Proof owner', a?.owner || C().owner, 90)}
  ${field('due', 'Proof deadline · local time', a?.due || C().due, 30, 'datetime-local')}
  ${a ? area('change', 'Revision note', '', 420, 2) + '<div class="notice">A new version requires fresh QA and sign-off. Prior reviews stay in history.</div>' : ''}
  ${controls(a ? 'Save new version' : 'Save proof', `saveProof(${i})`)}</div>`);
    };
    W.fix = i => { $('wk-target').value = reg(i).path; $('wk-target').focus(); };
    W.saveProof = i => {
        const r = reg(i), a = asset(i), subject = val('subject'), body = val('body'), target = val('target'), owner = val('owner'), due = val('due'), why = a ? val('change') : 'First draft';
        if (!subject || !body || !owner || !Number.isFinite(Date.parse(due)))
            return fail('Enter the subject, copy, owner and local deadline.');
        if (!validPath(target))
            return fail('Use an HTTPS address or a local path beginning with /.');
        if (!why)
            return fail('Add a revision note to explain the change.');
        const version = (a?.version || 0) + 1;
        const next = { id: a?.id || uid(), region: r.id, version, subject, body, target, owner, due, locale: r.locale, expectedPath: r.path, qa: null, approval: null, returned: false, reset: '', history: [], reviewed: null, changes: [entry('Saved v' + version, owner, why)] };
        if (a) {
            const { history, ...old } = a;
            next.history = [...(history || []), old];
            Object.assign(a, next);
        }
        else
            C().assets.push(next);
        commit('Proof v' + version + ' saved', r.label + ' · ' + owner + ' · ' + why + (target === r.path ? '' : ' · Destination mismatch'));
    };
    const decision = { qa: 'Pass QA', approve: 'Sign off', return: 'Return for changes' };
    W.review = (i, k) => {
        const r = reg(i), a = asset(i);
        modal(decision[k] + ' · ' + r.label, `<div class="stack">${preview(a, true)}
   <div class="wk-link"><div class="label">Required destination</div>${esc(r.path)}</div>
   ${k === 'qa' ? '<label class="wk-opt"><input type="checkbox" id="wk-confirm">I checked the locale, copy and destination against the brief.</label>' : ''}
   ${k === 'approve' ? `<div class="inset"><b>QA · ${esc(a.qa?.by)}</b><p>${esc(a.qa?.reason)}</p></div>` : ''}
   ${field('by', k === 'approve' ? 'Approver' : 'Reviewer', '', 90)}
   ${area('reason', k === 'return' ? 'What must change?' : 'Decision rationale', '', 700)}
   <p class="small">Record this decision for v${esc(a.version)}. No notification will be sent.</p>
   ${controls(decision[k], `decide(${i},'${k}',${Number(a.version)})`)}</div>`);
    };
    W.decide = (i, k, v) => {
        const a = asset(i), r = reg(i), by = val('by'), reason = val('reason');
        if (v !== a.version)
            return fail('Reopen the latest version before reviewing.');
        if (!by || !reason)
            return fail('Enter a name and reason for the decision.');
        if (k === 'qa' && !$('wk-confirm').checked)
            return fail('Complete the quality checklist first.');
        const s = proofStatus(C(), r.id);
        if (k !== 'return' && s.reason !== (k === 'qa' ? 'QA required' : 'Sign-off required'))
            return fail('The current proof must be reviewed again.');
        const title = decision[k] + ' · v' + v;
        if (k === 'return') {
            a.returned = reason;
            a.qa = null;
            a.approval = null;
        }
        else {
            if (k === 'qa') {
                a.reviewed = snapshot(a);
                a.approval = null;
            }
            a[k === 'qa' ? 'qa' : 'approval'] = { version: v, by, at: now(), reason };
            a.reset = '';
        }
        a.changes.push(entry(title, by, reason));
        commit(title, r.label + ' · ' + by + ' · ' + reason);
    };
    W.history = i => {
        const a = asset(i);
        modal('Version history · ' + reg(i).label, `<div class="stack">${[...a.history, a].reverse().map(v => `<article class="stack">${preview(v, true)}${key('Due', dt(v.due))}${key('Owner', v.owner)}<div class="wk-wrap"><div class="label">Required destination</div>${esc(v.expectedPath)}</div>${logList(v.changes)}<div class="sep"></div></article>`).join('')}</div>`);
    };
    const states = { open: 'Awaiting receipt', active: 'In progress', blocked: 'Blocked', done: 'Completed' };
    const actions = { ack: 'Acknowledge', block: 'Block task', unblock: 'Resolve blocker', escalate: 'Escalate', finish: 'Complete', reopen: 'Reopen' };
    const hints = { ack: 'Confirm receipt and take ownership.', block: 'Describe what is preventing progress.', unblock: 'Explain how the blocker was resolved.', escalate: 'Transfer to a named backup. This clears the previous acknowledgement and keeps the original due time.', finish: 'Describe the deliverable or add an evidence reference.', reopen: 'State what changed and why a new acknowledgement is needed.' };
    const regions = () => [['all', 'All markets'], ...C().regions.map(r => [r.id, r.label + ' · ' + r.locale])];
    const scope = r => regions().find(a => a[0] === r)?.[1] || 'Unassigned';
    const dueMiss = t => t.status === 'done' ? Date.parse(t.completedAt) > Date.parse(t.due) : late(t.due);
    const flagged = t => t.status !== 'done' && (dueMiss(t) || t.status === 'blocked' || t.escalated);
    function taskCard(t, i) {
        const closed = t.status === 'done', blocked = t.status === 'blocked';
        return `<div class="wk-line"><div class="row between"><div class="row">
  ${badge(states[t.status] || 'Open', closed ? 'good' : blocked ? 'bad' : 'blue')}
  ${t.required === false ? badge('Optional', '') : badge('Required', '')}
  ${dueMiss(t) ? badge(closed ? 'Finished late' : 'Overdue', 'bad') : ''}
  ${t.escalated && !closed ? badge('Escalated', 'warn') : ''}
  </div><span class="muted small">${esc(scope(t.region))}</span></div>
  <h3 class="mt">${esc(t.title)}</h3><p class="small">${esc(t.owner)} · Due ${esc(dt(t.due))} ${t.ack ? '· Received ' + esc(dt(t.ack)) : ''}</p>
  ${t.notes ? `<p class="small">${esc(t.notes)}</p>` : ''}
  ${t.blocker ? `<div class="notice mt"><b>Blocker</b> · ${esc(t.blocker)}</div>` : ''}
  <div class="row mt">
   ${closed ? button('Reopen', `act(${i},'reopen')`, 'sm') : `
    ${!t.ack ? button('Acknowledge', `act(${i},'ack')`, 'primary sm', 'ack-' + i) : ''}
    ${blocked ? button('Resolve blocker', `act(${i},'unblock')`, 'primary sm', 'unblock-' + i) :
            (t.ack ? button('Complete', `act(${i},'finish')`, 'primary sm', 'finish-' + i) : '') + button('Block', `act(${i},'block')`, 'sm', 'block-' + i)}
    ${button('Escalate', `act(${i},'escalate')`, 'sm', 'escalate-' + i)}
    ${button('Edit task', `editTask(${i})`, 'sm', 'edittask-' + i)}
    `}
   ${button('History', `taskLog(${i})`, 'ghost sm')}
  </div></div>`;
    }
    W.editTask = (i = -1) => {
        const t = task(i);
        if (t?.status === 'done')
            return;
        modal(t ? 'Edit task' : 'Create task', `<div class="stack">
   ${field('title', 'Task title', t?.title, 160)}
   <label class="field">Scope<select id="wk-region">${options(regions(), t?.region || 'all')}</select></label>
   ${field('owner', 'Assigned owner', t?.owner || C().owner, 90)}
   ${field('backup', 'Backup owner (optional)', t?.backup, 90, 'text', false)}
   ${field('due', 'Due date and time · local', t?.due || C().due, 30, 'datetime-local')}
   ${area('notes', 'Requirements (optional)', t?.notes, 1000)}
   <label class="wk-opt"><input type="checkbox" id="wk-required" ${t?.required === false ? '' : 'checked'}>Require completion before releasing the selected markets</label>
   ${t ? `<div class="notice">Changing scope, owner or instructions requires a fresh receipt. All edits are logged.</div>${area('why', 'Reason for change', '', 400, 2)}` : ''}
   ${controls(t ? 'Save changes' : 'Create task', `saveTask(${i})`)}
  </div>`);
    };
    W.saveTask = i => {
        const t = task(i), title = val('title'), owner = val('owner'), backup = val('backup'), due = val('due'), notes = val('notes'), region = val('region'), required = $('wk-required').checked;
        if (!title || !owner || !Number.isFinite(Date.parse(due)))
            return fail('Enter a title, owner and valid local deadline.');
        if (!regions().some(([rid]) => rid === region))
            return fail('Select an existing market.');
        if (owner.toLowerCase() === backup.toLowerCase())
            return fail('Choose a different backup owner.');
        const update = { title, owner, backup, due, notes, region, required };
        if (t) {
            if (t.status === 'done')
                return;
            const why = val('why');
            if (!why)
                return fail('Explain why the task is changing.');
            const changed = Object.keys(update).filter(k => update[k] !== t[k]);
            if (!changed.length)
                return fail('No changes to save.');
            const printable = (k, v) => k === 'region' ? scope(v) : k === 'due' ? dt(v) : k === 'required' ? (v ? 'Required' : 'Optional') : v || 'Blank';
            const diffs = changed.map(k => k + ' from “' + printable(k, t[k]) + '” to “' + printable(k, update[k]) + '”').join('. ');
            if (changed.some(k => ['owner', 'region', 'title', 'notes'].includes(k))) {
                t.ack = null;
                if (t.status !== 'blocked')
                    t.status = 'open';
            }
            (t.history ??= []).push(entry('Task edited', owner, why + ' · ' + diffs));
            Object.assign(t, update);
        }
        else {
            C().tasks.unshift({ id: uid(), ...update, initialDue: due, ack: null, blocker: '', status: 'open', escalated: false, history: [entry('Assigned', owner, scope(region) + ' · ' + dt(due) + ' · ' + (required ? 'Required' : 'Optional') + ' · ' + title)] });
        }
        filter = 'all';
        commit(t ? 'Task edited' : 'Task assigned', title + ' · ' + owner + ' · ' + scope(region));
    };
    W.act = (i, k) => {
        const t = task(i);
        modal(actions[k], `<div class="stack"><div class="inset wk-wrap"><h3>${esc(t.title)}</h3><p class="small">${esc(t.owner)} · Due ${esc(dt(t.due))}</p>${t.blocker ? '<p>' + esc(t.blocker) + '</p>' : ''}</div><p>${hints[k]}</p>
   ${k === 'escalate' ? field('backup', 'New owner', t.backup, 90) : ''}
   ${k === 'ack' ? `<div class="notice">Record receipt by ${esc(t.owner)} in this workspace.</div>` : area('reason', k === 'finish' ? 'Completion evidence' : 'Reason', '', 650)}
   ${controls(actions[k], `saveAction(${i},'${k}')`)}
  </div>`);
    };
    W.saveAction = (i, k) => {
        const t = task(i), reason = k === 'ack' ? 'Work order received.' : val('reason'), prior = t.owner;
        if (!reason)
            return fail('Include a short explanation or evidence reference.');
        if ((t.status === 'done') !== (k === 'reopen') || !actions[k])
            return fail('The task has changed. Reopen it to continue.');
        if (k === 'ack') {
            if (t.ack)
                return fail('Already acknowledged.');
            t.ack = now();
            if (t.status !== 'blocked')
                t.status = 'active';
        }
        else if (k === 'block') {
            t.status = 'blocked';
            t.blocker = reason;
        }
        else if (k === 'unblock') {
            t.blocker = '';
            t.status = t.ack ? 'active' : 'open';
        }
        else if (k === 'escalate') {
            const next = val('backup');
            if (!next || next.toLowerCase() === prior.toLowerCase())
                return fail('Name a new owner for this escalation.');
            t.owner = next;
            t.backup = prior;
            t.ack = null;
            t.escalated = true;
            if (t.status !== 'blocked')
                t.status = 'open';
        }
        else if (k === 'finish') {
            if (!t.ack || t.status !== 'active')
                return fail('Resolve the blocker and record receipt before completion.');
            t.completedAt = now();
            t.status = 'done';
        }
        else if (k === 'reopen') {
            t.status = 'open';
            t.ack = null;
            t.completedAt = null;
            t.escalated = false;
        }
        const saved = ({ ack: 'Acknowledged', block: 'Blocked', unblock: 'Blocker resolved', escalate: 'Escalated to ' + t.owner, finish: 'Completed', reopen: 'Reopened' })[k];
        (t.history ??= []).push(entry(saved, prior, reason));
        filter = 'all';
        commit(saved, t.title + ' · ' + prior + ' · ' + reason);
    };
    W.taskLog = i => {
        const t = task(i);
        modal('Task history', `<div class="stack"><h3 class="wk-wrap">${esc(t.title)}</h3>
   ${key('Original deadline', dt(t.initialDue || t.due))}${key('Current deadline', dt(t.due))}
   ${t.completedAt ? key('Completed', dt(t.completedAt)) : ''}
   ${logList(t.history)}
  </div>`);
    };
    W.filter = v => { filter = v; refresh(); };
    const taskViews = { all: 'All tasks', pending: 'Open', urgent: 'At risk', required: 'Required', done: 'Completed' };
    function tasksView() {
        const list = C().tasks, match = t => ({ all: true, pending: t.status !== 'done', urgent: flagged(t), required: t.required !== false && t.status !== 'done', done: t.status === 'done' })[filter];
        return `<div class="panel"><div class="row between"><div><h2>Work orders</h2><p>Record receipts and owner changes here. Required work blocks release.</p></div>
   ${button(icon('plus', 16) + ' New task', 'editTask()', 'primary', 'newtask')}</div>
   ${list.length ? `<div class="row between mt"><div class="small muted">${list.filter(t => t.status === 'done').length} of ${list.length} done · ${list.filter(flagged).length} at risk · ${list.filter(t => t.required !== false && t.status !== 'done').length} required and open</div><select aria-label="Filter tasks" class="wk-filter" onchange="Work.filter(this.value)">${options(Object.entries(taskViews), filter)}</select></div>
    <div class="mt">${list.map((t, i) => match(t) ? taskCard(t, i) : '').join('') || '<p>No matching tasks.</p>'}</div>` : '<div class="inset mt"><b>No assignments yet</b><p>Start with a producer handoff. Set a deadline and choose the markets that depend on it.</p></div>'}
  </div>`;
    }
    W.switch = k => { tab = k; filter = 'all'; refresh(); };
    W.market = val => { market = val; refresh(); };
    W.export = () => {
        const c = C(), rows = [['scope', 'item', 'version', 'time', 'action', 'owner', 'detail', 'campaign', 'target', 'required_target', 'due', 'identifier']];
        for (const a of c.assets)
            for (const v of [...a.history, a])
                for (const e of v.changes)
                    rows.push([scope(a.region), v.subject, v.version, e.at, e.action, e.by, e.reason, c.code, v.target, v.expectedPath, v.due, a.id]);
        for (const t of c.tasks)
            for (const e of t.history)
                rows.push([scope(t.region), t.title, '', e.at, e.action, e.by, e.reason, c.code, '', '', t.due, t.id]);
        csvFile('production-history.csv', rows);
    };
    W.render = sub => {
        const c = C();
        if (campaign !== c.id) {
            campaign = c.id;
            tab = 'proofs';
            filter = 'all';
            market = 'all';
        }
        if (c.regions.length < 4 || !c.regions.some(r => r.id === market))
            market = 'all';
        if (['proofs', 'tasks', 'timeline'].includes(sub))
            tab = sub;
        return css + `<div class="stack"><div class="row between"><div class="tabs">
   ${button('Proofs · ' + c.assets.length, "switch('proofs')", tab === 'proofs' ? 'active' : '', 'proofs')}
   ${button('Tasks · ' + c.tasks.length, "switch('tasks')", tab === 'tasks' ? 'active' : '', 'tasks')}
   ${button('Timeline', "switch('timeline')", tab === 'timeline' ? 'active' : '', 'timeline')}
   </div>${button(icon('download', 16) + ' Export history', 'export()', 'sm')}</div>
   ${tab === 'timeline' ? Plan.render() : tab === 'tasks' ? tasksView() : `<div class="panel proofsList"><div class="row between"><h2>Market proofs</h2><button class="link" onclick="go('desk')">Review release</button></div>
    ${c.regions.length >= 4 ? `<div><select aria-label="Filter proofs by market" class="wk-filter" onchange="Work.market(this.value)">${options(regions(), market)}</select></div>` : ''}
    ${c.regions.map((r, i) => ({ r, i })).sort((a, b) => Number(proofStatus(c, a.r.id).ok) - Number(proofStatus(c, b.r.id).ok)).map(({ r, i }) => market === 'all' || r.id === market ? proofCard(r, i) : '').join('') || '<div class="panel">Add a market to the campaign before creating a proof.</div>'}</div>`}
  </div>`;
    };
})();
