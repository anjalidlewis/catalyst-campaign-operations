const Plan = (() => {
    let filter = 'all', campaign = '', limit = 40;
    const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Device time';
    function rows(c) {
        const out = [], now = Date.now();
        function add(type, i, id, title, date, detail, action, label, issue = '', done = false, end = '') {
            const reasons = [];
            if (!done) {
                if (issue)
                    reasons.push(issue);
                if ((type === 'Task' || type === 'Proof') && date > c.due)
                    reasons.push('After deadline');
                if ((type === 'Task' || type === 'Proof') && Date.parse(date) < now)
                    reasons.push('Overdue');
            }
            out.push({ type, i, id, title, date, detail, action, label, issue: reasons.join(' · '), done, end });
        }
        const waiting = c.regions.filter(r => !Work.ready(c, r.id).ok).length;
        add('Deadline', 0, c.id, 'Campaign deadline', c.due, c.owner, `go('desk')`, 'Review release', waiting ? waiting + ' market' + (waiting === 1 ? '' : 's') + ' pending' : '');
        c.regions.forEach((r, i) => {
            const a = c.assets.find(a => a.region === r.id), ok = Work.proofCheck(c, r.id);
            add('Proof', i, r.id, r.label + ' proof', a?.due || c.due, (a?.owner || c.owner) + ' · ' + (a ? 'v' + a.version : 'Due at launch'), `selectProof(C().regions[${i}].id)`, 'View proof', ok.ok ? '' : ok.reason, ok.ok);
        });
        c.tasks.forEach((t, i) => {
            const finished = t.status === 'done', scope = c.regions.find(r => r.id === t.region)?.label || 'All markets';
            add('Task', i, t.id, t.title, t.due, [t.owner, scope, t.required ? 'Required' : 'Optional'].join(' · '), finished ? `Work.taskLog(${i})` : `Work.editTask(${i})`, finished ? 'History' : 'Edit task', t.status === 'blocked' ? 'Blocked' : t.escalated ? 'Escalated' : t.required ? 'Required work open' : '', finished);
        });
        const index = new Map(), clash = new Set();
        for (const s of [...c.sessions].sort((a, b) => a.start.localeCompare(b.start))) {
            for (const key of [s.location ? 'room:' + s.location.trim().toLowerCase() : '', s.speaker ? 'speaker:' + s.speaker.trim().toLowerCase() : ''].filter(Boolean)) {
                const prior = index.get(key);
                if (prior && prior.end > s.start) {
                    clash.add(prior.id);
                    clash.add(s.id);
                }
                if (!prior || prior.end < s.end)
                    index.set(key, s);
            }
        }
        c.sessions.forEach((s, i) => add('Session', i, s.id, s.title, s.start, [s.location, s.speaker, s.booked.length + ' of ' + s.capacity + ' seats', s.waitlist.length ? s.waitlist.length + ' waiting' : ''].filter(Boolean).join(' · '), `go('events');Events.select(${i});Events.view('roster')`, 'Open roster', clash.has(s.id) ? 'Room or speaker overlap' : s.waitlist.length ? 'Waitlist' : '', Date.parse(s.end) <= now, s.end));
        return out.sort((a, b) => a.date.localeCompare(b.date) || Number(b.issue !== '') - Number(a.issue !== ''));
    }
    function selected(items) { return items.filter(x => filter === 'all' || (filter === 'risk' ? x.issue : filter === 'open' ? !x.done : x.type === filter)); }
    const time = d => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    function render() {
        const c = C();
        if (campaign !== c.id) {
            campaign = c.id;
            filter = 'all';
            limit = 40;
        }
        const items = rows(c), list = selected(items), risks = items.filter(x => x.issue).length;
        let last = '', body = '';
        for (const x of list.slice(0, limit)) {
            const day = x.date.slice(0, 10);
            if (day !== last)
                body += `<h3 class="planDate">${esc(new Date(x.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))}</h3>`;
            last = day;
            body += `<article class="planItem ${x.type === 'Deadline' ? 'planLaunch' : ''}"><div class="planTime">${time(x.date)}${x.end ? `<small>to ${x.end.slice(0, 10) !== day ? shortDate(x.end, true) + ' ' : ''}${time(x.end)}</small>` : ''}</div>
   <div class="planText"><div class="planKind">${x.type}${x.done ? ' · ' + (x.type === 'Session' ? 'Ended' : x.type === 'Proof' ? 'Signed off' : 'Completed') : ''}</div><strong>${esc(x.title)}</strong><small>${esc(x.detail)}</small>${x.issue ? `<div class="planWarning">${icon('flash', 14)} ${esc(x.issue)}</div>` : ''}</div>
   <button class="sm" onclick="${x.action}" aria-label="${x.label} · ${esc(x.title)}">${x.label}</button></article>`;
        }
        return `<section class="panel launchPlan"><div class="row between"><div><h2>Launch timeline</h2><p class="small muted">Local time · ${esc(zone())} · ${items.length} milestones</p></div><div class="row"><button onclick="Work.editTask()">${icon('plus', 16)} New task</button><button class="primary" onclick="Plan.preview()">${icon('calendar', 16)} Export calendar</button></div></div>
  <div class="planTools"><label>Show <select aria-label="Timeline filter" id="planFilter" onchange="Plan.set(this.value)">${Object.entries({ all: 'All milestones', risk: 'Needs attention (' + risks + ')', open: 'Open milestones', Proof: 'Market proofs', Task: 'Tasks', Session: 'Sessions' }).map(([key, label]) => `<option value="${key}" ${key === filter ? 'selected' : ''}>${label}</option>`).join('')}</select></label><button class="link" onclick="Plan.set('${filter === 'risk' ? 'all' : 'risk'}')">${filter === 'risk' ? 'See all milestones' : risks + ' need attention'}</button></div>
  <div aria-live="polite">${body || '<p class="inset">No matching milestones. Choose another filter to see more.</p>'}</div>
  ${list.length > limit ? `<button class="mt" onclick="Plan.more()">Show more · ${list.length - limit} remaining</button>` : ''}</section>`;
    }
    const utc = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const clean = s => String(s).replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&').replace(/[\x00-\x1f\x7f]/g, '');
    function fold(s) {
        let line = '', size = 0;
        const enc = new TextEncoder();
        for (const ch of s) {
            const n = enc.encode(ch).length;
            if (size + n > 75) {
                line += '\r\n ';
                size = 1;
            }
            line += ch;
            size += n;
        }
        return line;
    }
    function ics(c, entries) {
        const stamp = utc(Date.now()), lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Catalyst//Launch timeline//EN', 'CALSCALE:GREGORIAN'];
        for (const x of entries) {
            if (!Number.isFinite(Date.parse(x.date)) || (x.end && Date.parse(x.end) <= Date.parse(x.date)))
                throw Error('Invalid time');
            lines.push('BEGIN:VEVENT', 'UID:' + clean([c.id, x.type, x.id].join('.')) + '@catalyst.invalid', 'DTSTAMP:' + stamp, 'DTSTART:' + utc(x.date));
            if (x.end)
                lines.push('DTEND:' + utc(x.end));
            lines.push('SUMMARY:' + clean(c.name + ' · ' + x.title), 'CLASS:PRIVATE', 'TRANSP:TRANSPARENT', 'END:VEVENT');
        }
        return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
    }
    function preview() {
        const list = selected(rows(C())).filter(x => !x.done);
        modal('Export calendar', `<div class="stack"><h3>${list.length} milestones to import</h3><p>${esc(C().name)} · ${esc(zone())}</p>
  <p>Includes the campaign name, titles and times for unfinished items in this filter. Sessions keep their duration. Deadlines are reminders without a duration. No rosters or invitations are included.</p>
  ${list.length ? `<div class="planPreview">${list.map(x => `<p><b>${esc(x.title)}</b><br>${esc(new Date(x.date).toLocaleString())}</p>`).join('')}</div><p class="small">In Google Calendar on a computer, choose Settings → Import &amp; export. Import the .ics file into a private calendar. Changes here won’t sync automatically.</p><button class="primary" onclick="Plan.save()">Download .ics</button>` : '<p class="inset">Choose a filter containing open milestones.</p>'}</div>`);
        pending = { id: C().id, list };
    }
    let pending;
    function save() {
        if (!pending || pending.id !== C().id || !pending.list.length)
            return;
        try {
            const content = ics(C(), pending.list);
            closeModal();
            download('Catalyst-' + C().code + '.ics', content, 'text/calendar;charset=utf-8');
        }
        catch {
            toast('Check session dates and times before exporting.');
        }
    }
    return { render, rows, ics, preview, save, set(k) { filter = k; limit = 40; refresh(); $('planFilter')?.focus(); }, more() { limit += 40; refresh(); } };
})();
