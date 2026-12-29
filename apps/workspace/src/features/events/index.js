/* Events • Campaign-specific seat management. Store participant references by immutable internal ID. */
;
(() => {
    'use strict';
    let focusCampaign = '', selected = '', filter = 'all', query = '', offset = 0, screen = 'roster';
    const current = () => C().sessions.find(x => x.id === selected);
    function local(d) {
        const date = new Date(d);
        if (!Number.isFinite(date.getTime()))
            return '';
        return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    function seed(c) {
        const booked = c.people.slice(0, 8).map(p => p.id);
        const anchor = new Date(new Date(c.due).getTime() || Date.now());
        anchor.setDate(anchor.getDate() + 1);
        c.sessions.push({ id: uid(), title: 'Scaling cloud operations', speaker: 'Program lead', location: 'Auditorium A', start: local(anchor), end: local(+anchor + 3600000), capacity: 8, booked, waitlist: [], checked: booked.slice(0, 2), checkedAt: {} });
    }
    const btn = (text, fn, cls = '', ic = '') => `<button type="button" class="${cls}" onclick="Events.${fn}">${ic ? icon(ic, 16) : ''}${text}</button>`;
    const table = (headers, rows) => `<div class="tablewrap"><table><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const clear = () => { offset = 0; query = ''; filter = 'all'; };
    const getDate = t => t ? esc(when(t)) : 'Unscheduled';
    const sessionLabel = s => `${esc(s.title)} · ${getDate(s.start)}`;
    const seatCount = s => Math.max(0, s.capacity - s.booked.length);
    function select(i) {
        const s = C().sessions[Number(i)];
        if (!s)
            return;
        selected = s.id;
        if (screen === 'all')
            screen = 'session';
        clear();
        refresh();
    }
    function view(key) {
        screen = key;
        clear();
        refresh();
    }
    function edit(mode = 'add') {
        const existing = current();
        if (mode !== 'add' && !existing)
            return;
        const s = mode === 'add' ? {} : existing, editing = mode === 'edit', copy = mode === 'copy';
        const fld = (id, label, value = '', type = 'text', extra = '') => `<label class="field">${label}<input id="ev-${id}" value="${esc(value)}" type="${type}" ${extra}></label>`;
        modal(editing ? 'Edit session' : copy ? 'Duplicate session' : 'New session', `<div class="stack">
    ${fld('title', 'Session title', copy ? (s.title + ' (copy)').slice(0, 100) : s.title, 'text', 'maxlength="100" required')}
    <div class="grid2">${fld('speaker', 'Speaker or facilitator', s.speaker, 'text', 'maxlength="80"') + fld('location', 'Room or venue', s.location, 'text', 'maxlength="100"')}</div>
    <div class="grid2">${fld('start', 'Starts · local time', editing ? s.start : '', 'datetime-local', 'required') + fld('end', 'Ends · local time', editing ? s.end : '', 'datetime-local', 'required')}</div>
    ${fld('capacity', 'Seat capacity', s.capacity ?? 60, 'number', 'min="1" max="12000" step="1" required')}
    <p class="small">${editing ? 'You can raise capacity to admit the next people on the waitlist. Existing bookings must fit.' : copy ? 'This copies the session details only. Set a new time and add a fresh roster.' : 'When seats fill, new bookings join the waitlist in order.'}</p>
    <div role="alert" id="ev-error" hidden class="notice"></div>
    <div class="row">${btn(editing ? 'Save changes' : 'Create session', `saveSession(${editing})`, 'primary')}<button onclick="closeModal()">Cancel</button></div></div>`);
    }
    function error(msg) { const el = $('ev-error'); if (el) {
        el.hidden = false;
        el.textContent = msg;
        el.scrollIntoView({ block: 'nearest' });
    }
    else
        toast(msg); }
    function promote(s) {
        const ids = s.waitlist.splice(0, seatCount(s));
        s.booked.push(...ids);
        return ids;
    }
    function saveSession(editing) {
        const val = k => $('ev-' + k).value.trim(), title = val('title'), speaker = val('speaker'), location = val('location'), start = val('start'), end = val('end'), capacity = Number(val('capacity'));
        const prior = editing ? current() : null;
        if (!title)
            return error('Enter a session title.');
        if (!start || !end || start.length !== 16 || end.length !== 16 || local(start) !== start || local(end) !== end || +new Date(end) <= +new Date(start))
            return error('Enter valid local times with an end after the start.');
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 12000)
            return error('Capacity must be a whole number from 1 to 12,000.');
        if (prior && capacity < prior.booked.length)
            return error('Capacity cannot fall below ' + num(prior.booked.length) + ' booked seats.');
        const conflict = C().sessions.find(s => s !== prior && s.start < end && s.end > start && ((location && s.location?.toLowerCase() === location.toLowerCase()) || s.title.toLowerCase() === title.toLowerCase()));
        if (conflict)
            return error('This room or session title overlaps with ' + conflict.title + '. Choose another time or venue.');
        const s = prior || { id: uid(), booked: [], waitlist: [], checked: [], checkedAt: {} };
        Object.assign(s, { title, speaker, location, start, end, capacity });
        if (!prior)
            C().sessions.push(s);
        const moved = promote(s);
        selected = s.id;
        screen = 'roster';
        clear();
        commit(prior ? 'Session updated' : 'Session created', title + ' · ' + when(start) + ' · ' + capacity + ' seats' + (moved.length ? ' · ' + moved.length + ' promoted from the waitlist' : ''));
    }
    function remove(confirmed = false) {
        const s = current();
        if (!s)
            return;
        if (!confirmed)
            return modal('Delete session?', `<div class="stack"><p>Delete <b>${esc(s.title)}</b> and its roster? This removes ${num(s.booked.length)} bookings, ${num(s.waitlist.length)} waitlist entries and ${num(s.checked.length)} check-ins. Campaign contacts remain available.</p><p>Export attendance before deleting if you need a copy. This cannot be undone here.</p><div class="row">${btn('Delete session', 'remove(true)', 'primary')}<button onclick="closeModal()">Cancel</button></div></div>`);
        C().sessions.splice(C().sessions.indexOf(s), 1);
        selected = '';
        clear();
        commit('Session deleted', s.title + ' · ' + s.booked.length + ' bookings removed');
    }
    function findPeople(text = '') { if ($('ev-match'))
        $('ev-match').innerHTML = matches(text); }
    function matches(text = '') {
        const term = text.trim().toUpperCase(), c = C(), s = current();
        if (!s)
            return '';
        const exact = c.people.findIndex(p => p.key === term);
        const matches = [], booked = new Set(s.booked), queue = new Set(s.waitlist), checked = new Set(s.checked);
        for (let i = 0; i < c.people.length && matches.length < 6; i++) {
            const p = c.people[i];
            if (exact >= 0 && i !== exact || exact < 0 && !p.key.includes(term))
                continue;
            const status = checked.has(p.id) ? 'Checked in' : booked.has(p.id) ? 'Booked' : queue.has(p.id) ? 'Waitlisted' : '';
            if (!term && status)
                continue;
            const action = status === 'Booked' ? btn('Check in', `change(${i},'check')`, 'sm') : status ? `<span class="pill">${status}</span>` : btn(seatCount(s) ? 'Book seat' : 'Join waitlist', `change(${i},'add')`, 'sm');
            matches.push(`<div class="ev-person"><div><b>${esc(p.key)}</b><span class="muted small">${esc(c.regions.find(r => r.id === p.region)?.label || '')}</span></div>${action}</div>`);
        }
        return matches.join('') || `<p class="small">${term ? 'No matching contact. Check the ID or import the contact first.' : 'Everyone is already booked or waitlisted. Search to check in.'}</p>`;
    }
    function scan(e) {
        if (e.key !== 'Enter' || e.isComposing)
            return;
        e.preventDefault();
        const term = e.target.value.trim().toUpperCase();
        const i = C().people.findIndex(p => p.key === term);
        if (i < 0) {
            e.target.select?.();
            return toast('Enter a complete campaign contact ID.');
        }
        if (!current().booked.includes(C().people[i].id)) {
            e.target.select?.();
            return toast('Book a seat first. Waitlisted contacts need a seat before check-in.');
        }
        change(i, 'check');
        $('ev-search')?.focus();
        $('ev-search')?.select();
    }
    function change(i, action, confirmed = false) {
        const s = current(), p = C().people[i];
        if (!s || !p)
            return;
        const k = p.id, booked = s.booked.indexOf(k), waiting = s.waitlist.indexOf(k), checked = s.checked.indexOf(k);
        let title = '', detail = s.title + ' · ' + p.key;
        if (action === 'add') {
            if (booked >= 0 || waiting >= 0)
                return toast('Already on this roster.');
            if (seatCount(s) > 0) {
                s.booked.push(k);
                title = 'Seat booked';
            }
            else {
                s.waitlist.push(k);
                title = 'Added to waitlist';
            }
        }
        else if (action === 'check') {
            if (booked < 0)
                return toast('Only a booked participant can check in.');
            if (checked >= 0)
                return toast('Already checked in.');
            s.checked.push(k);
            (s.checkedAt ??= {})[k] = now();
            title = 'Attendance recorded';
        }
        else if (action === 'undo' || action === 'cancel') {
            if (action === 'cancel' && checked >= 0)
                return toast('Undo this check-in first.');
            if (action === 'undo' && checked < 0 || booked < 0 && waiting < 0)
                return;
            const label = action === 'undo' ? 'Undo check-in' : waiting >= 0 ? 'Remove from waitlist' : 'Cancel booking';
            if (!confirmed)
                return modal(label + '?', `<div class="stack"><p>${esc(p.key)} · ${esc(s.title)}</p><p>${action === 'undo' ? 'The booking will remain active.' : booked >= 0 && s.waitlist.length ? 'The first person on the waitlist will take this seat.' : 'The participant will leave this session roster.'}</p><div class="row">${btn(label, `change(${i},'${action}',true)`, 'primary')}<button onclick="closeModal()">Back</button></div></div>`);
            if (action === 'undo') {
                s.checked.splice(checked, 1);
                if (s.checkedAt)
                    delete s.checkedAt[k];
                title = 'Check-in reversed';
            }
            else if (waiting >= 0) {
                s.waitlist.splice(waiting, 1);
                title = 'Waitlist updated';
            }
            else {
                s.booked.splice(booked, 1);
                title = 'Booking cancelled';
                const [moved] = promote(s);
                if (moved)
                    detail += ' · Promoted ' + C().people.find(person => person.id === moved)?.key;
            }
        }
        else
            return;
        if (action === 'add')
            clear();
        commit(title, detail);
    }
    function bulk() {
        modal('Check in by contact ID', `<div class="stack"><p>${sessionLabel(current())}</p><label class="field">Paste booked IDs, one per line or separated by commas<textarea rows="6" maxlength="500000" id="ev-badges" oninput="Events.preview()"></textarea></label><div id="ev-review" class="inset" aria-live="polite">Only booked participants will be admitted.</div><div class="row"><button class="primary" id="ev-confirm" onclick="Events.preview(true)" disabled>Confirm check-ins</button><button onclick="closeModal()">Back</button></div></div>`);
    }
    function preview(apply = false) {
        const s = current(), map = new Map(C().people.map(p => [p.key, p.id])), booked = new Set(s.booked), seen = new Set(s.checked), accepted = [], rejected = [];
        let duplicates = 0;
        for (const token of $('ev-badges').value.split(/[,\n\r]+/).map(v => v.trim().toUpperCase()).filter(Boolean)) {
            const k = map.get(token);
            if (!booked.has(k))
                rejected.push(token);
            else if (seen.has(k))
                duplicates++;
            else {
                accepted.push(k);
                seen.add(k);
            }
        }
        const msg = accepted.length + ' new · ' + duplicates + ' repeated · ' + rejected.length + ' unknown or not booked';
        $('ev-review').textContent = msg + (rejected.length ? ' · Check ' + rejected.slice(0, 5).join(', ') : '');
        $('ev-confirm').disabled = !accepted.length;
        if (apply && accepted.length) {
            s.checked.push(...accepted);
            const stamp = now();
            s.checkedAt ??= {};
            accepted.forEach(id => s.checkedAt[id] = stamp);
            commit('Batch checked in', s.title + ' · ' + msg);
        }
    }
    const personMap = () => new Map(C().people.map((p, i) => [p.id, { ...p, i }]));
    const marketMap = () => new Map(C().regions.map(r => [r.id, r]));
    const choices = { all: 'Entire roster', booked: 'Booked', checked: 'Checked in', pending: 'Not checked in', waiting: 'Waitlist' };
    function rosterRows() {
        const s = current();
        if (!s)
            return '';
        const checked = new Set(s.checked), people = personMap(), regions = marketMap(), term = query.trim().toUpperCase();
        const keys = [...s.booked, ...s.waitlist].map((id, i) => ({ id, place: i - s.booked.length + 1, person: people.get(id) })).filter(({ id, place, person }) => {
            if (!person || !person.key.includes(term))
                return false;
            return filter === 'all' || (filter === 'waiting' ? place > 0 : filter === 'checked' ? checked.has(id) : filter === 'booked' ? place < 1 : place < 1 && !checked.has(id));
        });
        if (offset >= keys.length)
            offset = Math.max(0, Math.floor((keys.length - 1) / 15) * 15);
        if (!keys.length)
            return `<div class="ev-quiet">${icon('users', 26)}<h3>${term || filter !== 'all' ? 'No matching contacts' : 'Your roster is empty'}</h3>${term || filter !== 'all' ? btn('Clear roster filters', 'resetFilters()', 'link') : C().people.length ? '<p>Use the check-in desk to book your first guest.</p><button type="button" class="link" onclick="Events.focusSearch()">Find a contact</button>' : '<p>Start by adding contacts to your campaign.</p>'}</div>`;
        const rows = keys.slice(offset, offset + 15).map(({ id, place, person: p }) => {
            const done = checked.has(id), position = place > 0 ? `<span class="pill warn">Waitlist · ${place}</span>` : done ? '<span class="pill good">Checked in</span>' + (s.checkedAt?.[id] ? '<br><span class="small muted">' + getDate(s.checkedAt[id]) + '</span>' : '') : '<span class="pill blue">Booked</span>';
            const actions = done ? btn('Undo check-in', `change(${p.i},'undo')`, 'sm ghost') : `<div class="row">${place < 1 ? btn('Check in', `change(${p.i},'check')`, 'sm ev-check', 'check') : ''}${btn(place > 0 ? 'Remove' : 'Cancel', `change(${p.i},'cancel')`, 'sm ghost')}</div>`;
            return [`<strong>${esc(p.key)}</strong><br><span class="small muted">${esc(regions.get(p.region)?.label || '')}</span>`, position, actions];
        });
        return table(['Contact ID', 'Status', 'Actions'], rows) + `<div class="row between mt"><span class="muted small">${num(offset + 1)}–${num(Math.min(offset + 15, keys.length))} of ${num(keys.length)}</span><div class="row">${offset > 0 ? btn('Previous', 'page(-1)', 'sm') : ''}${offset + 15 < keys.length ? btn('Next', 'page(1)', 'sm') : ''}</div></div>`;
    }
    function resetFilters() {
        clear();
        $('ev-filter').value = 'all';
        $('ev-find').value = '';
        page();
        $('ev-find').focus();
    }
    function focusSearch() {
        const field = $('ev-search');
        if (field) {
            field.focus();
            field.select();
        }
    }
    function page(step = 0) {
        if (step === 0) {
            filter = $('ev-filter').value;
            query = $('ev-find').value;
            offset = 0;
        }
        else
            offset = Math.max(0, offset + step * 15);
        $('ev-rows').innerHTML = rosterRows();
        if (step !== 0) {
            $('ev-find').focus({ preventScroll: true });
            $('ev-find').scrollIntoView({ block: 'center' });
        }
    }
    function evTime(s) {
        const start = new Date(s.start), end = new Date(s.end), sameDay = s.start.slice(0, 10) === s.end.slice(0, 10);
        const clock = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        const date = start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        return `<div class="ev-time"><span class="ev-date" aria-hidden="true"><b>${esc(start.toLocaleString('en-US', { month: 'short' }))}</b><strong>${start.getDate()}</strong></span><div><strong>${esc(date)}</strong><p>${esc(clock(start))} – ${sameDay ? esc(clock(end)) : getDate(s.end)} local time</p></div></div>`;
    }
    function seatbar(s) {
        const checked = s.checked.length, booked = s.booked.length, wait = s.waitlist.length, unfilled = seatCount(s);
        const pc = n => Math.min(100, 100 * n / Math.max(1, s.capacity));
        return `<div class="ev-capacity"><div class="row between"><strong>${num(booked)} of ${num(s.capacity)} booked</strong><span class="pill ${unfilled ? 'good' : 'warn'}">${unfilled ? num(unfilled) + ' open' : 'Waitlist open'}</span></div>
 <div class="ev-meter" aria-hidden="true"><i style="width:${pc(checked)}%"></i><i style="width:${pc(booked - checked)}%"></i></div>
 <div class="ev-meta"><span><i></i>${num(checked)} checked in</span><span><i></i>${num(booked - checked)} pending</span><span>${num(wait)} on waitlist</span></div></div>`;
    }
    function roster() {
        const c = C(), s = current();
        return `<div class="ev-layout">
 <div class="panel ev-side">
 <div class="ev-details">
  ${evTime(s)}
  <div class="ev-speaker">${icon('users', 16)}<span>${esc(s.speaker || 'Speaker pending')}</span></div>
  <div class="ev-speaker"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg><span>${esc(s.location || 'Venue pending')}</span></div>
  <div class="row ev-actions">${btn('Edit', "edit('edit')", 'sm', 'edit') + btn('Duplicate', "edit('copy')", 'sm ghost') + btn('Delete', 'remove()', 'sm ghost ev-delete')}</div>
 </div>
 <section class="ev-station">
 <div class="row between"><h2>Check-in desk</h2>${c.people.length ? btn('Batch check-in', 'bulk()', 'sm link') : ''}</div>
 ${c.people.length ? `<p class="small" id="ev-instructions">Find a guest to book a seat. For a booked guest, enter the full ID and press Enter to check in.</p>
 <label class="ev-search">${icon('search', 17)}<input type="search" id="ev-search" placeholder="Find or scan contact ID" aria-label="Find or scan contact ID" aria-describedby="ev-instructions" autocomplete="off" maxlength="120" oninput="Events.findPeople(this.value)" onkeydown="Events.scan(event)"></label>
 <div id="ev-match" aria-live="polite">${matches('')}</div>` : `<p class="small">Import your first contact to start booking seats.</p><button class="mt" onclick="go('audience')">Open audience</button>`}
 </section></div>
 <section class="panel ev-roster">
  <div class="ev-pad">
  <div class="row between"><h2>Session roster</h2>${btn('Export roster', 'exportRoster()', 'sm', 'download')}</div>
  ${seatbar(s)}
  <div class="ev-filters"><label class="ev-search">${icon('search', 17)}<input type="search" id="ev-find" placeholder="Search roster" aria-label="Filter roster" maxlength="120" value="${esc(query)}" oninput="Events.page()"></label>
  <select aria-label="Booking status" id="ev-filter" onchange="Events.page()">${Object.entries(choices).map(([v, t]) => `<option value="${v}" ${filter === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  </div>
  <div id="ev-rows" aria-live="polite">${rosterRows()}</div>
  <p class="small ev-foot">Roster exports include all bookings and waitlisted contacts. For opted-in contacts, use <button type="button" class="link" onclick="Events.view('session')">Follow-up</button>.</p>
 </section></div>`;
    }
    function exportRoster() {
        const s = current(), people = personMap(), checked = new Set(s.checked), regions = marketMap();
        const rows = [['session_id', 'session', 'start_local', 'end_local', 'contact_id', 'market', 'booking_status', 'waitlist_order', 'checked_in', 'checked_at', 'marketing_consent']];
        for (const [i, k] of [...s.booked, ...s.waitlist].entries()) {
            const p = people.get(k);
            if (!p)
                continue;
            const pos = i - s.booked.length + 1;
            rows.push([s.id, s.title, s.start, s.end, p.key, regions.get(p.region)?.label || '', pos > 0 ? 'waitlisted' : 'booked', pos > 0 ? pos : '', checked.has(k) ? 'yes' : 'no', checked.has(k) ? s.checkedAt?.[k] || '' : '', p.consent]);
        }
        if (rows.length === 1)
            return toast('No bookings or waitlist entries to export.');
        csvFile('Session-Roster.csv', rows);
    }
    function reportData(all = false) {
        const sessions = all ? C().sessions : [current()], booked = new Set(), present = new Set(), waiting = new Set(), markets = marketMap();
        const attendees = [], absent = [], suppressed = [];
        for (const s of sessions) {
            for (const id of s.booked)
                booked.add(id);
            for (const id of s.checked)
                present.add(id);
            for (const id of s.waitlist)
                waiting.add(id);
        }
        for (const p of C().people) {
            if (!booked.has(p.id))
                continue;
            if (p.consent !== 'yes' || !markets.has(p.region)) {
                suppressed.push(p);
                continue;
            }
            (present.has(p.id) ? attendees : absent).push(p);
        }
        return { attendees, absent, suppressed, total: booked.size, arrived: present.size, waiting: [...waiting].filter(k => !booked.has(k)).length };
    }
    function followup(group) {
        if (!['attendees', 'absent'].includes(group))
            return;
        const all = screen === 'all', data = reportData(all), regions = marketMap(), which = group === 'attendees' ? 'attended' : 'no_show';
        if (!data[group].length)
            return toast('No eligible contacts to export.');
        const stamp = now();
        const rows = [['campaign', 'session_id', 'contact_id', 'market', 'locale', 'consent', 'journey', 'exported_at'], ...data[group].map(p => [C().code, all ? 'all' : current().id, p.key, regions.get(p.region).label, regions.get(p.region).locale, 'yes', which, stamp])];
        csvFile('Follow-up-' + (all ? 'event' : 'session') + '-' + which + '.csv', rows);
    }
    function totals(s) { return [s.title, s.start, s.capacity, s.booked.length, s.waitlist.length, s.checked.length, s.booked.length - s.checked.length, s.booked.length ? (100 * s.checked.length / s.booked.length).toFixed(1) + '%' : '—']; }
    const headings = ['Session', 'Starts', 'Capacity', 'Booked', 'Waiting', 'Checked in', 'Absent', 'Attendance'];
    function exportTotals() { csvFile('Event-Attendance.csv', [headings, ...C().sessions.map(totals)]); }
    function report() {
        const all = screen === 'all', d = reportData(all), eligible = d.attendees.length + d.absent.length;
        const rate = d.total ? (d.arrived * 100 / d.total).toFixed(1) + '%' : '—';
        return `<section class="panel ev-results">
  <div class="row between"><h2>Attendance and follow-up</h2>
   <div class="tabs">${btn('This session', "view('session')", all ? '' : 'active') + btn('All sessions', "view('all')", all ? 'active' : '')}</div>
  </div>
  <div class="ev-summary">
   <div class="ev-attendance"><strong>${rate}</strong><div>${num(d.arrived)} of ${num(d.total)} booked guests checked in</div>
    <div class="ev-meter" aria-hidden="true"><i style="width:${d.total ? rate : '0%'}"></i></div>
    <p class="small">${all ? 'Each booked person counts once. Checking into any session counts as attendance.' : 'Only this session counts toward attendance.'} ${num(d.waiting)} on the waitlist only.</p>
   </div>
   <div class="ev-follow"><h3>${num(eligible)} opted in · ${num(d.suppressed.length)} suppressed</h3>
   ${[['attendees', 'Attendees', 'Share session resources.'], ['absent', 'No-shows', 'Offer a replay.']].map(([k, t, m]) => `<div class="ev-item"><div><strong>${num(d[k].length)} ${t.toLowerCase()}</strong><p class="small">${m}</p></div>${d[k].length ? btn('Export ' + t.toLowerCase(), `followup('${k}')`, 'sm', 'download') : '<span class="small muted">No eligible contacts</span>'}</div>`).join('')}
   <p class="small">Each opted-in ID appears in one list for this view. Confirm attendance, consent and prior sends before use. Exports send no messages.</p>
   </div>
  </div>
 </section>
 <section class="panel ev-totals"><div class="row between"><h2>All session results</h2>${btn('Export results', 'exportTotals()', 'sm', 'download')}</div>
  ${table(headings, C().sessions.map(s => totals(s).map((v, i) => i === 1 ? getDate(v) : esc(String(v)))))}
 </section>`;
    }
    function render() {
        const c = C();
        if (c.id !== focusCampaign) {
            selected = '';
            screen = 'roster';
            focusCampaign = c.id;
            clear();
        }
        if (!current()) {
            selected = c.sessions[0]?.id || '';
            clear();
        }
        const add = btn('New session', 'edit()', 'primary', 'plus');
        if (!c.sessions.length)
            return `<section class="ev-root panel ev-empty"><span>${icon('calendar', 32)}</span><h2>Create your first session</h2><p>Set a time, venue and seat limit. Book guests, track arrivals and prepare follow-up lists here.</p><div>${add}</div></section>`;
        return `<div class="ev-root stack">
 <div class="ev-command">
  <label class="ev-choice"><span class="label">Session</span><select aria-label="Session" id="ev-current" onchange="Events.select(this.value)">${c.sessions.map((s, i) => `<option value="${i}" ${s.id === selected ? 'selected' : ''}>${esc(s.title)}${c.sessions.length > 1 ? ' · ' + getDate(s.start) : ''}</option>`).join('')}</select></label>
  <div class="tabs">${btn('Bookings', "view('roster')", screen === 'roster' ? 'active' : '') + btn('Follow-up', "view('session')", screen !== 'roster' ? 'active' : '')}</div>${add}
 </div>
 ${screen === 'roster' ? roster() : report()}</div>`;
    }
    window.Events = { render, seed, scan, select, view, edit, remove, saveSession, change, findPeople, bulk, preview, page, exportRoster, followup, exportTotals, resetFilters, focusSearch };
})();
