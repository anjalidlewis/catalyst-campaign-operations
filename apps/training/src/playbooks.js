/* Catalyst • Operator playbooks and isolated learning exercises */
(() => {
    const tabs = { sop: 'Operating guide', journey: 'Follow-up', growth: 'Growth Lab', coaching: 'Talent development' };
    const state = () => S.playbooks;
    window.playbooksInit = () => ({ tab: 'sop', cohort: 'all', journey: 'attended', greeting: 'generic', stage: 'entry', scores: [], decision: 'revise', memo: '', reason: '', stop: 'clear', memoDraft: null, decisionDraft: null, answers: [] });
    const good = title => `<span class="pill good">${title}</span>`;
    const warn = title => `<span class="pill warn">${title}</span>`;
    const saveBtn = (method, title) => `<button class="sm" onclick="PB.${method}()">${icon('download', 15)} ${title}</button>`;
    const nextBtn = (route, tab, title) => `<button class="sm" onclick="go('${route}','${tab}')">${title} ${icon('arrow-right', 15)}</button>`;
    const choice = (options, value) => Object.entries(options).map(([key, title]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${title}</option>`).join('');
    const styles = `<style>
  .pb-shell .tabs{flex-wrap:wrap}
  .pb-shell .pb-step{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:12px;align-items:center;padding:15px 0;border-bottom:1px solid #e9e9f1}
  .pb-shell .pb-step:last-child{border:none;padding-bottom:0}
  .pb-shell .pb-num{background:#eeedff;color:#4233a4;width:31px;height:31px;border-radius:50%;font:600 13px/31px system-ui;text-align:center}
  .pb-shell .pb-mail{background:linear-gradient(125deg,#191441d8,#3c29779d),var(--land) center / cover,#202144;color:white;padding:22px;border-radius:12px;overflow-wrap:anywhere}
  .pb-shell .pb-mail p,.pb-shell .pb-mail .label{color:#e4e3ff}
  .pb-mail .pb-subject{font:500 26px/1.18 Georgia,serif;margin:15px 0}
  .pb-shell .pb-mail .label,.pb-shell .pb-mail p{color:#fff;text-shadow:0 1px 4px #05082965}.pb-mail .pb-cta{display:inline-block;border-radius:8px;background:#ebe8ff;color:#30246c;padding:10px 13px;margin-top:14px;font-size:13px;font-weight:650}
  .pb-shell .pb-rail{height:8px;overflow:hidden;background:#eeecf4;border-radius:10px;margin:8px 0 12px}
  .pb-shell .pb-rail span{display:block;height:100%;background:#6452d8;border-radius:10px}
  .pb-shell .pb-rail.pb-b span{background:#b27840}
  .pb-shell .pb-options{border:0;margin:0;padding:0;min-width:0}
  .pb-shell .pb-options legend{padding:0;font-size:14px;font-weight:650;margin-bottom:6px}
  .pb-shell .pb-options label{display:flex;align-items:center;gap:10px;padding:8px 0;min-height:40px;cursor:pointer;font-size:14px;font-weight:400}
  .pb-shell .pb-options input[type=radio]{width:17px;height:17px;min-height:0;padding:0;flex:none;margin:0;accent-color:#5543c9}
  .pb-shell code{overflow-wrap:anywhere;white-space:normal}
  .pb-shell .pb-fit{min-width:0;overflow-wrap:anywhere}
  .pb-shell .pb-fit p{line-height:1.52}
  .pb-shell .pb-quote{border-left:3px solid #7159ce;padding:6px 0 6px 15px;margin:13px 0}
  .pb-shell .pb-quote p{font-size:15px;color:#2b2a44}
  .pb-shell textarea{resize:vertical;min-height:84px}
  @media(max-width:740px){.pb-shell .pb-step{grid-template-columns:32px minmax(0,1fr)}.pb-shell .pb-step button{grid-column:2;justify-self:start}.pb-shell .tabs button{flex:1 1 40%;white-space:normal}.pb-shell .pb-mail{padding:16px}.pb-shell .pb-mail .pb-subject{font-size:23px}}
  </style>`;
    const steps = [
        ['Intake coordinator', 'Return incomplete requests', 'Require channel, audience, markets, assets, destination, deadline and approver. Keep the draft and issue a new version after correction.', 'production', 'brief', 'Check brief'],
        ['Production lead', 'Track the handoff', 'Name the producer and backup. Request a receipt within 15 minutes. Escalate on the first late minute and preserve the original due time. Flag open blockers 30 minutes before launch.', 'production', 'handoff', 'Handoffs'],
        ['Data steward', 'Verify the audience', 'Keep the latest registration per ID. Exclude missing permissions and prior receipts. Route unmatched IDs to review. A changed audience needs a new sign-off.', 'event', 'audience', 'Audit IDs'],
        ['Coordinator + marketing approver', 'Inspect each proof', 'Compare the full destination with its localized requirement. Return a mismatch with the exact path. Check the new version, then collect fresh marketing approval.', 'release', '', 'Review proofs'],
        ['Program lead', 'Decide what can proceed', 'At 15:00 UTC, release only approved, eligible markets with independent lists. If isolation is uncertain and any market is blocked, hold all unsent records. Give an owner and next update.', 'release', '', 'Decide'],
        ['Analyst + program lead', 'Verify the recovery', 'Count unique receipts once, preserve missed deadlines and confirm a retry adds zero. Review the incident summary, document a preventive control and assign follow-up.', 'report', '', 'Review report']
    ];
    function guide() {
        return `<div class="panel pb-fit"><div class="row between"><div><span class="label">MS-01 · Standard operating procedure</span><h2>From request to recovery</h2></div>${saveBtn('exportGuide', 'Download guide')}</div>
    ${steps.map(([owner, title, body, r, t, a], i) => `<div class="pb-step"><div class="pb-num">0${i + 1}</div><div><span class="label">${owner}</span><h3>${title}</h3><p>${body}</p></div>${nextBtn(r, t, a)}</div>`).join('')}</div>
    <div class="grid2"><div class="panel pb-fit"><h3>When the workspace is unavailable</h3><p>Freeze unsent work. Record UTC time, proof version, affected IDs, reason and owner in the local incident log. Restore the last trusted backup. Reconcile receipts before retrying and collect fresh approvals if anything changed.</p></div>
    <div class="panel pb-fit"><h3>Check whether the process improved</h3><p>Count first-pass URL defects per proof. Compare equal-sized sets of unseen briefs before and after adding the path check. Record review minutes, missing inputs and avoidable misses separately.</p>${nextBtn('playbooks', 'coaching', 'Practice review')}</div></div>`;
    }
    function exportGuide() {
        download('MS-01-Operating-Guide.txt', 'Meridian Summit • MS-01 / Simulated campaign\n\n' + steps.map(([o, t, b], i) => (i + 1) + '. ' + t + ' | ' + o + '\n' + b).join('\n\n') + '\n\nManual fallback\nFreeze all unsent work. Log time, affected IDs, version, reason and owner. Restore a trusted snapshot, reconcile prior receipts and refresh approvals before retrying.\n\nIncident notes\nUTC time __________   Owner __________   Backup __________\nVersion __________   Affected IDs __________\nReason / action __________   Next update __________');
    }
    const branches = {
        attended: ['Attendee', 'Thanks for joining Meridian', 'Revisit the sessions you attended and explore the speaker notes.', 'View session notes', '/resources', 'Stop after one delivery or once the notes are viewed.'],
        absent: ['No-show', 'Catch up on Meridian', 'Watch the sessions you missed, at a time that works for you.', 'Watch the replay', '/replay', 'Stop after one delivery, replay access or replay expiry.']
    };
    function journey() {
        const s = state(), { attended, absent } = attendanceCounts(), counts = eventCounts(), blocked = counts.unique - attended - absent;
        const picked = Object.hasOwn(branches, s.journey) ? s.journey : 'attended';
        const [branch, subject, copy, cta, path, stop] = branches[picked];
        const stops = { clear: 'Eligible · no prior follow-up', withdrawn: 'Permission withdrawn', unmatched: 'CRM match missing', prior: 'Already received follow-up', viewed: picked === 'attended' ? 'Notes already viewed' : 'Replay already viewed', ...(picked === 'absent' ? { expired: 'Replay expired' } : {}) };
        const stopKey = Object.hasOwn(stops, s.stop) ? s.stop : 'clear';
        const size = picked === 'attended' ? attended : absent;
        return `<section class="panel pb-fit"><div class="row between"><h2>Who gets the follow-up?</h2>${nextBtn('event', 'attendance', 'Review check-ins')}</div>
    <p>May 2 rehearsal · Finalize attendance before sending. Every unscanned eligible registrant currently counts as a potential no-show. These counts follow Event data.</p>
    <div class="grid3 mt">${[['Checked in', attended], ['No check-in', absent], ['Suppressed', blocked]].map(([t, n]) => `<div class="inset"><div class="label">${t}</div><div class="metric">${fmt(n)}</div></div>`).join('')}</div>
    <p class="small mt">${fmt(counts.unique)} distinct registrations. Resolve unmatched IDs, keep only confirmed opt-ins and deduplicate using the follow-up campaign ID. A previous invitation alone does not count as a follow-up.</p></section>
    <div class="grid2"><div class="panel pb-fit stack"><div><div class="label">MS-02 · Local proof</div><h3>Try a recipient state</h3><p>The controls affect the preview only.</p></div>
    <label class="field">Journey<select id="pb-journey" onchange="PB.set('journey',this.value)">${choice({ attended: 'Checked in · session notes', absent: 'No check-in · replay' }, picked)}</select></label>
    <label class="field">Contact state<select id="pb-stop" onchange="PB.set('stop',this.value)">${choice(stops, stopKey)}</select></label>
    <label class="field">Greeting<select id="pb-greeting" onchange="PB.set('greeting',this.value)">${choice({ generic: 'Missing name · use fallback', named: 'First name available' }, s.greeting)}</select></label>
    <div class="inset"><strong>${branch} exit rule</strong><p>${stop} Recheck consent and refresh attendance before delivery.</p></div></div>
    <div class="panel pb-fit stack"><div class="row between"><h3>Message proof</h3>${stopKey === 'clear' && size ? good('Preview eligible') : warn('Suppressed')}</div>
    <div class="pb-mail"><span class="label">Meridian Summit &nbsp; / &nbsp; D+2</span><div class="pb-subject">${subject}</div><p>${s.greeting === 'named' ? 'Hi, Kai!' : 'Hello!'} ${copy}</p><span class="pb-cta">${cta}</span></div>
    <div aria-live="polite"><div class="label">English proof · /en-US${path}</div><p>${stopKey !== 'clear' ? 'Stop here. ' + stops[stopKey] + '. No message would be queued.' : !size ? 'This branch has no eligible records. The proof is for review only.' : 'Route once after confirming the recipient’s localized destination. Never send both variants.'}</p></div></div></div>`;
    }
    // MS-01 replay. Shuffle within each frozen market once. The fixture models
    // unique bookings and unsubscribes independently of the campaign ledger.
    let outcomes;
    function experiment() {
        if (outcomes)
            return outcomes;
        let seed = 781, next = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
        function shuffle(a) { for (let k = a.length - 1; k > 0; k--) {
            const j = Math.floor(next() * (k + 1));
            [a[j], a[k]] = [a[k], a[j]];
        } return a; }
        const groups = { A: [], B: [] };
        for (const [market, first, n] of [['US', 301, 4200], ['GB', 4501, 3000], ['CA', 7501, 2400]]) {
            const ids = shuffle(Array.from({ length: n }, (_, i) => 'M' + String(first + i).padStart(5, '0')));
            ids.forEach((id, i) => groups[i < n / 2 ? 'A' : 'B'].push({ id, market, group: i < n / 2 ? 'A' : 'B', booked: 0, optout: 0 }));
        }
        for (const k of ['A', 'B']) {
            shuffle(groups[k]).slice(0, k === 'A' ? 576 : 624).forEach(x => x.booked = 1);
            shuffle(groups[k]).slice(0, k === 'A' ? 12 : 24).forEach(x => x.optout = 1);
        }
        outcomes = [...groups.A, ...groups.B].sort((a, b) => a.id.localeCompare(b.id));
        return outcomes;
    }
    function exportExperiment() {
        download('MS-01-Subject-Test.csv', 'synthetic_id,market,arm,delivered,booked_in_48h,opted_out_in_48h\r\n' + experiment().map(r => [r.id, r.market, r.group, 1, r.booked, r.optout].join(',')).join('\r\n'), 'text/csv');
    }
    const arms = ['Choose your sessions', 'Reserve a seat today'];
    const strategies = { hold: 'Hold the new variant', revise: 'Revise and retest', expand: 'Expand the new variant' };
    const memo = [
        'Keep A for the next scheduled wave. Rewrite B to reduce urgency and repeat the test with new IDs. B exceeded the opt-out limit.',
        'B generated 624 bookings from 4,800 deliveries within 48 hours, compared with 576 from 4,800 for A. That is a gain of 1.00 percentage point in this fixture. Opt-outs rose from 12 to 24, an increase of 0.25 points against a 0.10-point cap.',
        'The case for B is 48 more bookings. At the observed difference, each 4,800 deliveries could need 48 additional seats. The approximate booking interval crosses zero, so do not reserve capacity on the assumption that the increase will recur.',
        'Verify offer inventory, equal exposure and tracking windows before the retest. Keep the opt-out limit fixed. Require clearer evidence of incremental bookings and a passing safety check before expanding.'
    ];
    function exportMemo() {
        const s = state();
        download('MS-01-Client-Decision.txt', 'Meridian Summit | Synthetic experiment | 48 hours\n\nRecommended decision • Revise and retest\n\n' + memo.join('\n\n') + (s.memo ? '\n\nReviewer decision • ' + (strategies[s.decision] || strategies.revise) + '\n' + s.memo : ''));
    }
    function saveDraft() {
        const s = state();
        s.decisionDraft = $('pb-decision').value;
        s.memoDraft = $('pb-memo').value;
        if ($('pb-save-state'))
            $('pb-save-state').textContent = 'Draft only · Save review to include it in the export.';
        if (typeof save === 'function')
            save();
    }
    function answer(q, a) {
        state().answers ??= [];
        state().answers[q] = a;
        if (typeof save === 'function')
            save();
    }
    function saveMemo() {
        const proposed = $('pb-memo').value.trim(), decision = $('pb-decision').value;
        if (!proposed) {
            toast('Add a reason for the recommendation.');
            $('pb-memo').focus();
            return;
        }
        if (decision === 'expand') {
            toast('Expansion is blocked by the opt-out limit. Revise or hold.');
            $('pb-decision').focus();
            return;
        }
        state().decision = decision;
        state().memo = proposed;
        state().memoDraft = null;
        state().decisionDraft = null;
        refresh('Saved the review note. No delivery settings changed.');
    }
    function growth() {
        const s = state(), cohorts = { all: 'All markets', US: 'US', GB: 'UK', CA: 'Canada' };
        const filter = Object.hasOwn(cohorts, s.cohort) ? s.cohort : 'all';
        const data = experiment().filter(x => filter === 'all' || x.market === filter);
        const groups = ['A', 'B'].map(k => { const ids = data.filter(x => x.group === k), n = ids.length, b = ids.filter(x => x.booked).length, o = ids.filter(x => x.optout).length; return { k, n, b, o, p: b / n, q: o / n }; });
        const [a, b] = groups, d = (b.p - a.p) * 100, f = (b.q - a.q) * 100;
        const err = 1.96 * 100 * Math.sqrt(a.p * (1 - a.p) / a.n + b.p * (1 - b.p) / b.n);
        const signed = z => (z > 0 ? '+' : '') + z.toFixed(2), pct = z => (100 * z).toFixed(2) + '%';
        return `<section class="panel pb-fit">
      <div class="row between"><div><span class="label">MS-01 · Independent replay</span><h2>Does urgency increase bookings?</h2></div>${saveBtn('exportExperiment', 'All 9,600 assignments')}</div>
      <p>Only the subject changes. Compare unique bookings per delivered invitation over 48 hours. Allow at most a 0.10 percentage point increase in opt-outs.</p>
      <div class="row between mt"><span class="pill blue" style="white-space:normal">Synthetic sample · ${fmt(data.length)} deliveries</span><label class="row small">View<select id="pb-cohort" aria-label="Test market" onchange="PB.set('cohort',this.value)">${choice(cohorts, filter)}</select></label></div>
      <div class="grid2 mt">${groups.map((x, i) => `<div class="inset"><span class="label">Variant ${x.k} · ${fmt(x.n)} delivered</span><h3>${arms[i]}</h3>
        <div class="row between mt"><b>${pct(x.p)} booked</b><span class="small">${fmt(x.b)} unique</span></div>
        <div class="pb-rail ${i ? 'pb-b' : ''}"><span style="width:${x.p * 100}%"></span></div>
        <div class="row between small"><span>${x.o} opt-outs</span><strong>${pct(x.q)}</strong></div></div>`).join('')}</div>
      <div class="grid2 mt" aria-live="polite"><div><span class="label">Booking difference · B minus A</span><h3>${signed(d)} percentage points</h3><p>Approximate 95% interval from ${signed(d - err)} to ${signed(d + err)} points. ${d - err < 0 && d + err > 0 ? 'The sample is consistent with no difference.' : 'Treat this segment as exploratory.'}</p></div>
      <div><span class="label">Opt-out difference · B minus A</span><h3>${signed(f)} percentage points</h3><p>${filter === 'all' ? 'B exceeds the agreed limit. Keep the rollout on hold.' : 'Use this view for diagnosis only. The decision applies to all markets together.'}</p></div></div>
      <div class="sep"></div><p class="small">The replay freezes the original 9,600 eligible IDs. A seeded shuffle assigns each person once within their market. All deliveries and outcomes are fictional. The booking interval uses a two-sample normal approximation. Follow-up counts and live approvals stay separate.</p>
    </section>
    <section class="panel pb-fit"><div class="row between"><div><span class="label">Executive recommendation · All markets</span><h2>Revise B before expanding</h2></div>${saveBtn('exportMemo', 'Decision memo')}</div>
      <div class="pb-quote"><p>${memo[0]}</p></div><p>${memo[1]}</p><p>${memo[2]}</p><p>${memo[3]}</p>
      <div class="sep"></div><div class="stack"><label class="field">Reviewer decision<select id="pb-decision" onchange="PB.saveDraft()">${choice(strategies, s.decisionDraft ?? s.decision)}</select></label>
      <label class="field">Reason for your decision<textarea id="pb-memo" oninput="PB.saveDraft()" maxlength="1400" placeholder="What should the client do next, and why?">${esc(s.memoDraft ?? s.memo)}</textarea></label>
      <div class="row"><button class="primary" onclick="PB.saveMemo()">Save review</button><span class="small" id="pb-save-state">${s.memoDraft != null ? 'Draft only · Save review to include it in the export.' : s.memo ? good('Review included in memo') : warn('Review pending')}</span></div></div>
    </section>`;
    }
    const cases = [
        { title: 'First review', market: 'French Canada', req: '/fr-CA/sessions', got: '/en-US/sessions', v: 2, owner: 'Email producer' },
        { title: 'Independent retest', market: 'United Kingdom', req: '/en-GB/replay', got: '/en-GB/sessions', v: 4, owner: 'Replay producer' },
        { title: 'Follow-up check', market: 'US', req: '/en-US/resources', got: '/en-GB/resources', v: 7, owner: 'Content producer' }
    ];
    const skills = ['Compare the path', 'Stop the proof', 'Assign the fix', 'Record the retest'];
    const rubric = [
        'Compare the whole path with the work order. Matching languages alone do not establish that the intended page opens.',
        'Hold the affected proof. Only release other audiences when they are independently verified.',
        'Send the exact destination to the production owner. Preserve the deadline and name a backup.',
        'Log a fresh path check on the corrected build, then obtain marketing approval for that exact version.'
    ];
    const diagnoses = { inputs: 'Repair work orders with missing paths', review: 'Coach reviewers on mismatched URLs', both: 'Fix missing inputs and coach verified misses' };
    function questions(c, index) {
        const raw = [
            ['Which finding belongs in the review record?', ['The delivered path differs from the approved destination.', 'The page opens, so the path is acceptable.', 'The audience has no permission record.']],
            ['How should the coordinator respond?', ['Hold this version and verify audience isolation.', 'Approve the proof with a reminder to fix it later.', 'Remove the reviewer from the approval chain.']],
            ['Where does the correction go?', [c.owner + ' with the exact required path', 'Data steward for a CRM merge', 'Marketing approver for a one-time exception']],
            ['What closes the issue?', ['Log a successful v' + (c.v + 1) + ' retest and obtain fresh approval.', 'Copy v' + c.v + ' approval to the corrected proof.', 'A verbal confirmation that the URL changed.']]
        ];
        return raw.map(([prompt, opts], i) => {
            const answer = [[1, 2, 0, 1], [2, 0, 1, 2], [0, 1, 2, 0]][index][i];
            const choices = [...opts.slice(1)];
            choices.splice(answer, 0, opts[0]);
            return { prompt, choices, answer };
        });
    }
    function score() {
        const s = state(), i = s.scores.length, c = cases[i];
        if (!c)
            return;
        const choices = questions(c, i).map((q, j) => document.querySelector('input[name="pb-q' + j + '"]:checked'));
        const missing = choices.findIndex(x => !x);
        if (missing >= 0) {
            toast('Choose an answer for each decision.');
            $('pb-q' + missing + '-0').focus();
            return;
        }
        const correct = questions(c, i).map((q, j) => Number(choices[j].value) === q.answer);
        s.scores.push({ points: correct.filter(Boolean).length, correct, choices: choices.map(x => Number(x.value)) });
        s.answers = [];
        s.stage = 'feedback';
        refresh('Recorded ' + correct.filter(Boolean).length + ' of 4 actions.');
        $('pb-focus')?.focus();
    }
    function resetCourse() {
        const s = state();
        s.stage = 'entry';
        s.reason = '';
        s.scores = [];
        s.answers = [];
        closeModal();
        refresh('Cleared this practice scorecard.');
    }
    function reviewCause() {
        const s = state(), cause = $('pb-reason').value;
        if (!cause) {
            toast('Select a corrective action first.');
            $('pb-reason').focus();
            return;
        }
        s.reason = cause;
        s.stage = 'practice';
        refresh();
        $('pb-focus')?.focus();
    }
    function exportCourse() {
        const s = state();
        const rows = s.scores.map((r, i) => {
            const c = cases[i], q = questions(c, i);
            return c.title + ' • ' + r.points + '/4\nRequired ' + c.req + '   |   Received ' + c.got + '\n' + q.map((v, j) => skills[j] + ' • ' + (r.correct[j] ? '1' : '0') + ' • ' + v.choices[r.choices[j]]).join('\n');
        });
        download('Meridian-Review-Practice.txt', 'MS-01 | Training exercise\nOne self-directed run. No independent workplace observation.\nProcess decision • ' + (diagnoses[s.reason] || 'Pending') + '\n\n' + rows.join('\n\n') + '\n\nCoach notes\n' + rubric.join('\n') + '\n\nSchedule a later review of unseen proofs. Record sample size, recurrence by behavior, and added review minutes. Keep simulated results separate from observed work.');
    }
    function courseTable(s) {
        if (!s.scores.length)
            return '';
        return `<section class="panel pb-fit"><div class="row between"><h3>Skill scorecard</h3>${saveBtn('exportCourse', 'Scorecard')}</div>
      <div class="tablewrap mt"><table><thead><tr><th>Behavior</th><th>First</th><th>Retest</th><th>Later case</th></tr></thead><tbody>
      ${skills.map((t, j) => `<tr><td>${t}</td>${cases.map((c, i) => `<td>${s.scores[i] ? s.scores[i].correct[j] ? 'Pass' : 'Miss' : '—'}</td>`).join('')}</tr>`).join('')}
      <tr><td><b>Score</b></td>${cases.map((c, i) => `<td><b>${s.scores[i] ? Number(s.scores[i].points) + '/4' : '—'}</b></td>`).join('')}</tr>
      </tbody></table></div>
      <p>One self-directed run · ${s.scores.length} synthetic proof${s.scores.length === 1 ? '' : 's'}. Four correct decisions are required per proof. Results describe this exercise only.</p></section>`;
    }
    function coaching() {
        const s = state(), i = s.scores.length, c = cases[i], r = s.scores[i - 1];
        const top = `<section class="panel pb-fit"><div class="row between"><div><span class="label">Production coaching · Localization</span><h2>Catch the wrong destination</h2></div>${s.stage !== 'entry' ? '<button class="sm" onclick="PB.confirmReset()">Reset practice</button>' : ''}</div>
    <p>Review a proof, learn from each decision and check the same behaviors on two fresh cases. Practice results do not change the campaign.</p></section>`;
        if (s.stage === 'entry')
            return top + `<div class="panel pb-fit stack"><div><div class="label">Training needs assessment</div><h3>Which defects require coaching?</h3><p>In a fictional batch of 20 proofs, six came back with destination issues. Two work orders lacked a required path. In four other cases, the right URL was present and the reviewer missed a mismatch.</p></div>
    <label class="field">Corrective action<select id="pb-reason">${choice({ '': 'Choose an action', ...diagnoses }, '')}</select></label>
    <div class="row"><button class="primary" onclick="PB.reviewCause()">Start first review ${icon('arrow-right', 15)}</button></div></div>`;
        if (s.stage === 'practice' && c)
            return top + `<div id="pb-focus" tabindex="-1" class="panel pb-fit stack">
      ${i === 0 ? `<div class="inset"><strong>${s.reason === 'both' ? 'Correct diagnosis' : 'Address both causes'}</strong><p>Make the destination mandatory at intake. Coach the four review misses separately. Count missing inputs and incorrect reviews as distinct causes.</p></div>` : ''}
      <div><span class="label">Proof 0${i + 1} / 03 · ${c.title}</span><h3>${c.market} · version ${c.v}</h3><p>${c.owner} owns corrections.</p></div>
      <div class="grid2"><div class="inset"><div class="label">Work order</div><code>${c.req}</code></div><div class="inset"><div class="label">Proof destination</div><code>${c.got}</code></div></div>
      ${questions(c, i).map((q, j) => `<fieldset class="pb-options"><legend>${j + 1}. ${q.prompt}</legend>${q.choices.map((title, k) => `<label><input type="radio" id="pb-q${j}-${k}" name="pb-q${j}" value="${k}" onchange="PB.answer(${j},${k})" ${s.answers?.[j] === k ? 'checked' : ''}>${title}</label>`).join('')}</fieldset>`).join('')}
      <div class="row"><button class="primary" onclick="PB.score()">Score this proof</button></div></div>` + courseTable(s);
        if (!r)
            return top;
        const recurrence = i === 3 ? skills.filter((t, j) => !r.correct[j] && (!s.scores[0].correct[j] || !s.scores[1].correct[j])) : [];
        return top + `<div id="pb-focus" tabindex="-1" class="panel pb-fit"><div class="row between"><h3>${cases[i - 1].title} · ${Number(r.points)}/4</h3>${r.points === 4 ? good('All behaviors demonstrated') : warn('Practice needed')}</div>
      ${rubric.map((text, j) => `<div class="pb-step"><div class="pb-num">${j + 1}</div><div><strong>${skills[j]}</strong><p>${text}</p></div>${r.correct[j] ? good('Pass') : warn('Miss')}</div>`).join('')}
      <div class="inset mt"><strong>Facilitator notes</strong><p>Ask the reviewer to highlight the changed path segment and explain the risk. Model any missed action once. On the next proof, remove prompts and score each behavior independently.</p></div>
      ${i < 3 ? `<div class="row mt"><button class="primary" onclick="PB.set('stage','practice')">Begin ${i === 1 ? 'independent retest' : 'follow-up check'} ${icon('arrow-right', 15)}</button></div>` :
            `<div class="mt"><h3>Follow-up plan</h3><p>${recurrence.length ? 'Repeated misses include ' + recurrence.join(', ') + '.' : 'No earlier miss repeated on the third exercise.'} ${r.points === 4 && s.scores[1].points === 4 ? 'The retest and follow-up met the practice threshold.' : 'Repeat coaching on any missed behavior before independent work.'} After one week, have another reviewer score five unseen proofs. Record errors by cause and compare review minutes before claiming improvement.</p></div>`}
    </div>` + courseTable(s);
    }
    window.PB = {
        exportGuide, exportMemo, exportCourse, exportExperiment, saveDraft, answer, saveMemo, score, reviewCause, resetCourse,
        confirmReset() { modal('Clear practice results?', `<p>This erases only this coaching run. Download your scorecard first to retain it.</p><div class="row mt"><button onclick="closeModal()">Cancel</button><button class="primary" onclick="PB.resetCourse()">Clear scorecard</button></div>`); },
        set(key, value) {
            if (!['tab', 'journey', 'stop', 'greeting', 'cohort', 'stage'].includes(key))
                return;
            if (key === 'journey')
                state().stop = 'clear';
            state()[key] = value;
            refresh();
            if (key === 'stage')
                $('pb-focus')?.focus();
            else if (key === 'tab')
                document.querySelector('.pb-shell .tabs .active')?.focus({ preventScroll: true });
            else
                $('pb-' + key)?.focus({ preventScroll: true });
        }
    };
    window.renderPlaybooks = tab => {
        const s = state();
        if (Object.hasOwn(tabs, tab))
            s.tab = tab;
        if (!Object.hasOwn(tabs, s.tab))
            s.tab = 'sop';
        return styles + `<div class="pb-shell stack"><div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="${k === s.tab ? 'active' : ''}" aria-pressed="${s.tab === k}" onclick="PB.set('tab','${k}')">${v}</button>`).join('')}</div>
      ${{ sop: guide, journey, growth, coaching }[s.tab]()}</div>`;
    };
})();
