/* Event data • MS-01 | Replayable synthetic registration and CRM sources. */
(() => {
    'use strict';
    const id = n => 'M' + String(n).padStart(5, '0'), loc = { US: 'en-US', GB: 'en-GB', CA: 'fr-CA' };
    const source = [], crm = new Map(), groups = new Map(), original = new Map();
    for (let n = 1; n <= 9900; n++) {
        const key = id(n), market = n <= 4500 ? 'US' : n <= 7500 ? 'GB' : 'CA';
        const item = { raw_id: n, attendee_id: key, updated_utc: '2027-03-30T13:00:00Z', market, locale: loc[market], reg_status: 'confirmed' };
        source.push(item);
        if (n <= 100)
            source.push({ ...item, raw_id: 9900 + n, reg_status: 'pending', updated_utc: '2027-03-29T13:00:00Z' });
        if (n > 100)
            crm.set(key, n <= 300 ? 'no' : 'yes');
    }
    function rank(row, prior) { return !prior || row.updated_utc > prior.updated_utc || (row.updated_utc === prior.updated_utc && row.raw_id > prior.raw_id); }
    for (const row of source) {
        const key = row.attendee_id;
        if (!groups.has(key))
            groups.set(key, []);
        groups.get(key).push(row);
        if (rank(row, original.get(key)))
            original.set(key, row);
    }
    const keys = [...original.keys()];
    const seedSession = () => ({ title: 'Scaling cloud operations', seats: 60, booked: Array.from({ length: 59 }, (_, i) => id(i + 301)), queue: [] });
    window.eventInit = () => ({ tab: 'audience', overrides: {}, assigned: {}, changes: [], imports: [], sessions: [seedSession()], session: 0, checked: [], badges: [], bookingLog: [], filters: { query: '', market: '', status: '', index: 0 }, scanStats: { accepted: 0, repeated: 0, rejected: 0 } });
    const E = () => S.event;
    const crmValue = k => Object.hasOwn(E().overrides, k) ? E().overrides[k] : crm.get(k) ?? 'missing';
    const status = k => crmValue(k) === 'missing' ? 'unmatched' : crmValue(k) === 'yes' && original.get(k).reg_status === 'confirmed' ? 'eligible' : 'excluded';
    const permission = k => ({ yes: 'Explicit opt-in', no: 'Opted out', missing: 'No CRM match', unknown: 'Unknown' })[crmValue(k)] || 'Unknown';
    const badge = k => `<span class="pill ${{ eligible: 'good', excluded: 'bad', unmatched: 'warn' }[status(k)]}">${{ eligible: 'Eligible', excluded: 'Excluded', unmatched: 'Unmatched' }[status(k)]}</span>`;
    window.eligibleIds = (market) => keys.filter(k => (!market || original.get(k).market === market) && status(k) === 'eligible');
    window.eventCounts = () => { const c = { total: source.length, unique: keys.length, excluded: 0, unmatched: 0, eligible: 0 }; for (const k of keys)
        c[status(k)]++; return c; };
    window.eventFollowup = () => { const a = new Set(E().checked), good = eligibleIds(), attended = good.filter(k => a.has(k)).length; return { attended, noShow: good.length - attended, suppressed: keys.length - good.length, total: keys.length, checked: a.size }; };
    window.attendanceCounts = () => { const c = eventFollowup(); return { attended: c.attended, absent: c.noShow }; };
    const names = { audience: 'Audience', exceptions: 'Exceptions', mapping: 'Data imports', sessions: 'Sessions', attendance: 'Attendance' };
    const valid = k => original.has(k), norm = v => String(v || '').trim().toUpperCase();
    const num = n => fmt(Number(n)), steward = 'Data steward';
    function log(action, detail, role = steward) { logEvent(role, action, detail); }
    function options(items, selected) { return Object.entries(items).map(([v, l]) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(l)}</option>`).join(''); }
    function stats(data) { return `<div class="ed-stats grid${data.length}">${data.map(([label, n, sub]) => `<section class="panel"><div class="label">${label}</div><div class="metric">${num(n)}</div><div class="small muted">${sub}</div></section>`).join('')}</div>`; }
    function reportFile(filename, content) { download('MS-01-' + filename + '.json', JSON.stringify(content, null, 2), 'application/json'); }
    function btn(label, handler, cls = '', disabled = false) { return `<button class="${cls}" onclick="MSData.${handler}" ${disabled ? 'disabled' : ''}>${label}</button>`; }
    function table(heads, rows) { return `<div class="tablewrap" tabindex="0"><table><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    function tab(t) { if (!Object.hasOwn(names, t))
        return; E().tab = t; refresh(); }
    function heading(title, body, controls = '') { return `<div class="row between"><div><h2>${title}</h2><p>${body}</p></div>${controls}</div>`; }
    function getRows(ex) {
        const f = E().filters, needle = String(f.query).trim().toUpperCase();
        return keys.filter(k => {
            if (f.market && original.get(k).market !== f.market)
                return false;
            if (!k.includes(needle))
                return false;
            if (ex && status(k) === 'eligible')
                return false;
            switch (f.status) {
                case '': return true;
                case 'duplicate': return groups.get(k).length > 1;
                case 'released': return !!S.receipts[k];
                case 'assigned': return !!E().assigned[k];
                default: return status(k) === f.status;
            }
        });
    }
    function clearFilters() { E().filters = { query: '', market: '', status: '', index: 0 }; }
    function openFilter(s) { clearFilters(); E().filters.status = s; tab('audience'); }
    function filter() { const f = E().filters; f.query = $('edQuery').value.trim(); f.status = $('edStatus').value; f.market = $('edMarket').value; f.index = 0; refresh(); }
    function reset() { clearFilters(); refresh(); }
    function page(i) { E().filters.index = i; refresh(); $('edHeader')?.scrollIntoView({ block: 'nearest' }); }
    function grid(ex) {
        const f = E().filters, rows = getRows(ex), size = 10, end = Math.max(0, Math.ceil(rows.length / size) - 1), idx = Math.max(0, Math.min(end, Number(f.index) || 0));
        const filters = { '': 'Any status', unmatched: 'Unmatched', excluded: 'Excluded', duplicate: 'Repeated ID', ...(ex ? { assigned: 'Assigned' } : { eligible: 'Eligible', released: 'Released' }) };
        const list = rows.slice(idx * size, idx * size + size).map(k => [
            btn(k, `trace('${k}')`, 'sm ghost ed-id') + (groups.get(k).length > 1 ? ' <span class="muted small">×2</span>' : ''),
            original.get(k).locale, permission(k), badge(k),
            ex ? (E().assigned[k] ? 'Data steward' : status(k) === 'excluded' ? 'Suppressed' : 'Unassigned') : (S.receipts[k] ? 'Released' : status(k) === 'eligible' ? 'Awaiting release' : 'Suppressed'),
            btn(ex && status(k) === 'unmatched' ? 'Review' : 'Trace', `trace('${k}')`, 'sm')
        ]);
        return `<section id="edHeader" class="panel stack">
 ${heading(ex ? 'Exception queue' : 'Registration records', ex ? 'An opt-out stays suppressed. Review missing matches in a local copy.' : 'Search by ID or select a row to inspect its source history.', btn(icon('download', 15) + ' Export results', 'exportRows()', 'sm', !rows.length))}
 <div class="ed-filters"><label class="field">Attendee ID<input id="edQuery" type="search" maxlength="14" placeholder="Try M07501" value="${esc(f.query)}" onkeydown="if(event.key==='Enter')MSData.filter()"></label>
 <label class="field">Market<select id="edMarket" onchange="MSData.filter()">${options({ '': 'All markets', US: 'US', GB: 'UK', CA: 'Canada' }, f.market)}</select></label>
 <label class="field">Filter<select id="edStatus" onchange="MSData.filter()">${options(filters, f.status)}</select></label><div class="row">${btn('Apply', 'filter()', 'primary') + btn('Clear', 'reset()')}</div></div>
 ${list.length ? table(['Attendee', 'Locale', 'Permission', 'Audience', ex ? 'Owner' : 'Campaign', 'Detail'], list) : '<p class="inset">No matching attendees. Clear the filters to see every record.</p>'}
 <div class="row between"><span class="small muted">${rows.length ? num(idx * size + 1) + '–' + num(Math.min((idx + 1) * size, rows.length)) + ' of ' + num(rows.length) : '0 results'}</span><div class="row">${btn('Previous', `page(${idx - 1})`, 'sm', idx === 0)}${btn('Next', `page(${idx + 1})`, 'sm', idx >= end)}</div></div>
 </section>`;
    }
    function exportRows() {
        const checked = new Set(E().checked), rows = getRows(E().tab === 'exceptions');
        reportFile('audience', { fixture: 'Meridian Summit • synthetic record export', snapshot: 1 + E().changes.length, totals: eventCounts(), filters: E().filters, resultCount: rows.length, rows: rows.map(k => ({ ...original.get(k), sourceRows: groups.get(k).map(r => r.raw_id), permission: crmValue(k), disposition: status(k), checkedIn: checked.has(k), receipt: S.receipts[k] || null })) });
    }
    function audience() {
        const c = eventCounts(), base = c.total - c.unique;
        return stats([['Source rows', c.total, 'Registration import'], ['Unique people', c.unique, num(base) + ' older rows removed'], ['Eligible', c.eligible, 'Matched and confirmed'], ['Suppressed', c.excluded + c.unmatched, num(c.excluded) + ' excluded · ' + num(c.unmatched) + ' missing']]) + `
 <section class="panel stack">
 ${heading('Audience by market', 'MS-01 · Unique registrants with explicit permission', `<span class="pill blue">Local snapshot ${E().changes.length + 1}</span>`)}
 <div class="ed-bars">${Object.keys(loc).map((m, i) => { const r = eligibleIds(m).length; return `<div style="width:${100 * r / c.eligible}%;background:${['#464194', '#8178d5', '#d39974'][i]}"></div>`; }).join('')}</div>
 <div class="row between">${Object.keys(loc).map((m, i) => `<div><span class="ed-swatch" style="background:${['#464194', '#8178d5', '#d39974'][i]}"></span><b>${loc[m]}</b> &nbsp; ${num(eligibleIds(m).length)}</div>`).join('')}</div>
 <div class="row">${btn('Inspect duplicate', 'trace(\'M00001\')', 'sm') + btn('Trace Canadian proof', 'trace(\'M07501\')', 'sm') + btn('Test late opt-out', 'trace(\'M00301\')', 'sm')}</div></section>` + grid(false);
    }
    function trace(k) {
        if (!valid(k))
            return toast('Choose an ID from M00001 to M09900.');
        const r = original.get(k), v = crmValue(k), n = E().changes.length + 1;
        const build = S.proofs?.[r.market], expected = '/' + r.locale + '/sessions', approved = build && build.qa === build.version + '.' + build.rev && build.approval === build.qa && build.target === expected;
        const proof = `<div class="inset"><div class="label">Campaign destination · ${r.locale}</div><p>Required path &nbsp; <code>${expected}</code></p><p>Current v${esc(build?.version)} &nbsp; <code>${esc(build?.target)}</code></p><span class="pill ${approved ? 'good' : 'warn'}">${approved ? 'Approved' : build?.target === expected ? 'Review needed' : 'Destination mismatch'}</span><p>${S.receipts[k] ? 'Already released at ' + esc(clock(S.receipts[k].time)) + ' UTC. A new opt-out stops future contact.' : status(k) === 'eligible' ? 'Eligible for review. Proof approval is separate.' : 'This person cannot enter the release queue.'}</p><button class="sm" onclick="closeModal();S.selected='${r.market}';go('release')">Open release desk</button></div>`;
        const approve = v === 'missing' ? E().assigned[k] ? btn('Preview match', `preview('${k}','yes')`, 'primary') : btn('Assign to data steward', `assign('${k}')`, 'primary') :
            v === 'yes' ? btn('Record opt-out', `preview('${k}','no')`) + btn('Mark unknown', `preview('${k}','unknown')`) : '<p>Suppression retained. This exercise cannot override an opt-out.</p>';
        modal('Trace ' + k, `<div class="stack"><div class="row between"><span class="label">MS-01 · Snapshot ${n}</span>${badge(k)}</div><div><h3>Registration history</h3><p>Newest UTC timestamp wins. A tie uses the larger row number.</p></div>
 ${table(['Source row', 'Updated UTC', 'Status'], groups.get(k).map(a => [a.raw_id, esc(a.updated_utc.replace('T', ' ').slice(0, 16)), a.reg_status]))}
 <div><h3>CRM · ${permission(k)}</h3><p>${v === 'missing' ? 'Match the synthetic key to a verified opt-in in a separate preview.' : v === 'yes' ? 'A consent change removes the attendee and clears this market’s approvals.' : 'Only affirmative, current consent qualifies.'}</p></div>
 <div class="row">${approve}</div>${proof}</div>`);
    }
    function assign(k) { if (!valid(k) || crmValue(k) !== 'missing')
        return; E().assigned[k] = true; log('Identity review assigned', k + ' · verify the CRM match'); closeModal(); refresh(); trace(k); }
    function canChange(k, next) { return valid(k) && (crmValue(k) === 'missing' && next === 'yes' && E().assigned[k] || crmValue(k) === 'yes' && ['unknown', 'no'].includes(next)); }
    function preview(k, next) {
        if (!canChange(k, next))
            return;
        const r = original.get(k), before = eligibleIds(r.market).length, after = before + (next === 'yes' ? 1 : -1);
        modal('Preview a test copy', `<div class="stack"><div class="notice">This preview leaves the active audience unchanged. Applying it creates a new local snapshot and clears ${r.market} QA and approval.</div>
 ${table(['Field', 'Current', 'Test copy'], [['CRM ID', k, k], ['Permission', permission(k), { yes: 'Verified opt-in', no: 'Opted out', unknown: 'Unknown' }[next]], [r.market + ' eligible', num(before), num(after)]])}
 <p>Evidence · ${next === 'yes' ? 'Matched a separate fixture with an explicit opt-in.' : next === 'no' ? 'Received a simulated opt-out request.' : 'A simulated sync removed the consent value.'} Earlier receipts stay in the audit.</p><div class="row">${btn('Apply snapshot', `apply('${k}','${next}')`, 'primary') + btn('Back', `trace('${k}')`)}</div></div>`);
    }
    function apply(k, next) {
        if (!canChange(k, next))
            return;
        const m = original.get(k).market, before = crmValue(k), n = E().changes.length + 2, prevCount = eligibleIds(m).length;
        E().overrides[k] = next;
        delete E().assigned[k];
        E().changes.push({ n, id: k, market: m, before, after: next, prevCount, newCount: eligibleIds(m).length, time: S.minute });
        const msg = `${k} · ${before} → ${next} · snapshot ${n}`;
        invalidate(m, msg);
        log('Audience revised', msg);
        closeModal();
        refresh(m + ' review reset. Updated ' + k + '.');
    }
    function exceptions() {
        const c = eventCounts(), a = E().changes;
        return stats([['Unmatched', c.unmatched, 'Missing CRM identity'], ['Assigned', Object.keys(E().assigned).length, 'Data steward review'], ['Excluded', c.excluded, 'No affirmative opt-in']]) + `<section class="panel stack">
 ${heading('Snapshot history', 'Original audience · 9,600 eligible. The current run keeps each consent change.', btn('Export history', 'history()', 'sm'))}
 ${a.length ? table(['Version', 'ID', 'Permission', 'Market count', 'UTC'], a.slice(-8).reverse().map(r => [esc(r.n), esc(r.id), esc(r.before) + ' → ' + esc(r.after), esc(r.market) + ' ' + num(r.prevCount) + ' → ' + num(r.newCount), esc(clock(r.time))])) : '<p>Select an unmatched record to assign a review and compare a test copy.</p>'}
 </section>` + grid(true);
    }
    function history() { reportFile('history', { original: 9600, current: eventCounts(), corrections: E().changes, assigned: E().assigned, imports: E().imports }); }
    const samples = { baseline: 'Replay 10,000 source rows', valid: 'Valid registration', blank: 'Blank attendee ID', old: 'Older timestamp', locale: 'Invalid locale', market: 'Conflicting market' };
    function fixture(kind) {
        const r = { ...original.get('M00301') };
        if (kind === 'blank')
            r.attendee_id = '';
        if (kind === 'locale')
            r.locale = 'de-DE';
        if (kind === 'old') {
            r.updated_utc = '2027-03-29T12:00:00Z';
            r.reg_status = 'pending';
            r.raw_id = 12001;
        }
        if (kind === 'market') {
            r.market = 'CA';
            r.locale = 'fr-CA';
        }
        return r;
    }
    function showPayload() { const k = $('edInput').value; $('edPayload').textContent = JSON.stringify(k === 'baseline' ? { rows: source.length, example: source[0] } : fixture(k), null, 2); }
    function inspectImport() {
        const k = $('edInput').value;
        if (!Object.hasOwn(samples, k))
            return;
        const incoming = k === 'baseline' ? source : [fixture(k)];
        const temp = new Map(), existing = new Set(source.map(x => x.raw_id));
        let reason = '';
        for (const row of incoming) {
            const key = row.attendee_id, prior = original.get(key);
            if (!key.trim()) {
                reason = 'Required attendee_id is empty.';
                break;
            }
            if (!prior || prior.market !== row.market) {
                reason = 'Conflicting market. Quarantine for review.';
                break;
            }
            if (row.locale !== loc[row.market]) {
                reason = 'Locale is invalid for this market.';
                break;
            }
            if (!existing.has(row.raw_id) && !rank(row, prior)) {
                reason = 'Older than the active record. No overwrite.';
                break;
            }
            if (rank(row, temp.get(key)))
                temp.set(key, row);
        }
        const failed = !!reason;
        if (!failed)
            reason = k === 'baseline' ? `${num(temp.size)} people matched. ${num(incoming.length - temp.size)} older rows removed. No new people.` : 'Source row already present. No changes.';
        const r = { input: samples[k], time: S.minute, failed, reason, rows: incoming.length, unique: keys.length };
        E().imports.push(r);
        log(failed ? 'Import rejected' : 'Import reconciled', r.input + ' · ' + reason);
        refresh(failed ? 'Rejected. Current snapshot preserved.' : 'Replay complete. No duplicate records.');
        if ($('edInput')) {
            $('edInput').value = k;
            showPayload();
        }
    }
    function sql() {
        modal('Reconciliation rules', `<div class="stack"><p>Reference SQL for the original synthetic data. The browser applies equivalent registration and permission rules locally. Review the full SQL in the source bundle.</p><pre class="ed-code">${esc(sqlText)}</pre></div>`);
    }
    function mapping() {
        const a = E().imports;
        return `<section class="panel stack">
 ${heading('Field map', 'Registration → CRM → campaign. Compare the expected fields before running a local replay.', btn('SQL rules', 'sql()', 'sm') + btn('Export audit', 'history()', 'sm'))}
 ${table(['Source', 'Input', 'Campaign use', 'Failure rule'], [
            ['Registration', 'attendee_id + raw_id', 'Person and source row', 'Quarantine a blank key'],
            ['Registration', 'updated_utc', 'Latest status', 'Ignore older rows'],
            ['Registration', 'market + locale', 'Proof destination', 'Block conflicting markets'],
            ['CRM', 'permission', 'Explicit opt-in', 'Suppress missing or unknown'],
            ['Campaign', 'version + snapshot', 'Proof review', 'Recheck stale approvals'],
            ['Release log', 'campaign + attendee_id', 'Unique receipt', 'Skip repeat deliveries']
        ])}
 </section>
 <div class="grid2"><section class="panel stack"><h3>Registration simulator</h3>
 <label class="field">Synthetic input<select id="edInput" onchange="MSData.showPayload()">${options(samples, 'baseline')}</select></label>
 <pre class="ed-code" id="edPayload">${esc(JSON.stringify({ rows: source.length, example: source[0] }, null, 2))}</pre>
 ${btn('Run import', 'inspectImport()', 'primary')}</section>
 <section class="panel stack"><h3>Linked source examples</h3>
 <div><div class="label">CRM • attendee match</div><pre class="ed-code">${esc(JSON.stringify({ attendee_id: 'M00301', permission: crmValue('M00301') }, null, 2))}</pre></div>
 <div><div class="label">Campaign • required values</div><pre class="ed-code">${esc(JSON.stringify({ campaign: 'MS-01', market: 'US', locale: 'en-US', required_target: '/en-US/sessions' }, null, 2))}</pre></div>
 <p>The source fixture stays fixed. Replays preserve consent changes and earlier release receipts.</p></section></div>
 <section class="panel stack"><h3>Import audit</h3>${a.length ? table(['UTC', 'Input', 'Result', 'Reason'], a.slice(-10).reverse().map(r => [esc(clock(r.time)), esc(r.input), r.failed ? '<span class="pill bad">Rejected</span>' : '<span class="pill good">Accepted</span>', esc(r.reason)])) : '<p>Run an example to inspect duplicate handling and rejected records.</p>'}</section>`;
    }
    const current = () => E().sessions[E().session];
    const safeDate = t => esc(clock(t));
    function nextGuest() {
        const row = current(), used = new Set([...row.booked, ...row.queue]);
        return keys.find(k => status(k) === 'eligible' && !used.has(k)) || '';
    }
    function sessions() {
        const r = current(), used = r.booked.length, rem = r.seats - used, first = r.booked[0];
        return `<section class="panel stack">${heading('Session reservations', 'Meridian Summit · April 30, 2027. Booking a seat does not grant marketing consent.', btn(icon('plus', 16) + ' Add session', 'newSession()'))}
 <label class="field">Session<select id="edSession" onchange="MSData.selectSession()">${options(Object.fromEntries(E().sessions.map((s, i) => [i, `S${String(i + 1).padStart(2, '0')} · ${s.title}`])), String(E().session))}</select></label>
 <div class="ed-bars"><div style="width:${Math.min(100, 100 * used / r.seats)}%;background:#584fba"></div></div>
 <div class="row between"><strong>${used} of ${num(r.seats)} seats booked</strong><div class="row"><span class="pill ${rem ? 'good' : 'warn'}">${rem} open</span><span class="pill blue">${r.queue.length} waiting</span></div></div>
 <div class="ed-input"><label class="field">Confirmed attendee ID<input id="edBooking" maxlength="6" value="${nextGuest()}" onkeydown="if(event.key==='Enter')MSData.book()"></label>${btn(rem ? 'Reserve seat' : 'Join waitlist', 'book()', 'primary')}</div>
 <div class="small muted">The next ID is prefilled. Cancellations promote the longest-waiting person automatically.</div></section>
 <div class="grid2"><section class="panel stack"><div class="row between"><h3>Booked · ${used}</h3>${btn('Full roster', 'roster()', 'sm')}</div>${used ? seatList([first, ...r.booked.slice(1).slice(-3)], true) : '<p>All seats are open.</p>'}</section>
 <section class="panel stack"><h3>Waitlist · ${r.queue.length}</h3>${r.queue.length ? seatList(r.queue.slice(0, 4), false) : '<p>No one is waiting. The first request after capacity joins this queue.</p>'}</section></div>
 <section class="panel stack"><div class="row between"><h3>Seat history</h3>${btn('Export bookings', 'bookingReport()', 'sm')}</div>
 ${E().bookingLog.length ? table(['UTC', 'Session', 'Event', 'Occupied'], E().bookingLog.slice(-8).reverse().map(r => [safeDate(r.time), esc(r.title), esc(r.summary), num(r.occupied) + ' / ' + num(r.seats)])) : '<p>Reserve a seat to start the trace.</p>'}</section>`;
    }
    function seatList(list, b) { return list.filter(valid).map(k => `<div class="row between"><strong>${k}</strong>${btn(b ? 'Cancel seat' : 'Leave queue', `cancel('${k}')`, 'sm')}</div>`).join(''); }
    function selectSession() { E().session = Number($('edSession').value); refresh(); }
    function newSession() {
        modal('New session', `<div class="stack"><label class="field">Session title<input id="edTitle" maxlength="60" placeholder="Data leadership roundtable"></label><label class="field">Seats available<input id="edCapacity" type="number" min="1" max="500" value="60"></label><div id="edIssue" role="alert" class="muted"></div>${btn('Create session', 'createSession()', 'primary')}</div>`);
    }
    function createSession() {
        const title = $('edTitle').value.trim(), seats = Number($('edCapacity').value);
        if (!title || !Number.isInteger(seats) || seats < 1 || seats > 500 || E().sessions.some(s => s.title.toLowerCase() === title.toLowerCase())) {
            $('edIssue').textContent = 'Use a unique title and 1 to 500 whole seats.';
            return;
        }
        E().session = E().sessions.push({ title, seats, booked: [], queue: [] }) - 1;
        closeModal();
        noteBooking('Created session');
    }
    function roster() {
        const r = current();
        modal('Reservation roster', `<div class="stack"><h3>Waitlist · ${r.queue.length}</h3>${seatList(r.queue, false)}<h3>Booked · ${r.booked.length}</h3>${seatList(r.booked, true)}</div>`);
    }
    function noteBooking(summary) {
        const r = current();
        E().bookingLog.push({ time: S.minute, title: r.title, summary, occupied: r.booked.length, seats: r.seats });
        log('Session updated', r.title + ' · ' + summary, 'Registration lead');
        refresh(summary);
    }
    function book() {
        const k = norm($('edBooking').value), r = current();
        if (!valid(k))
            return toast('Choose a registered ID between M00001 and M09900.');
        if (r.booked.includes(k) || r.queue.includes(k))
            return toast('This attendee is already on the roster.');
        const waiting = r.booked.length >= r.seats;
        (waiting ? r.queue : r.booked).push(k);
        noteBooking(k + (waiting ? ' joined the waitlist.' : ' reserved a seat.'));
    }
    function cancel(k) {
        const r = current(), b = r.booked.includes(k);
        if (!valid(k) || (!b && !r.queue.includes(k)))
            return;
        const list = b ? r.booked : r.queue;
        list.splice(list.indexOf(k), 1);
        let msg = k + (b ? ' canceled a seat.' : ' left the queue.');
        if (b && r.queue.length) {
            const next = r.queue.shift();
            r.booked.push(next);
            msg += ' ' + next + ' promoted.';
        }
        if (document.querySelector('dialog[open]'))
            closeModal();
        noteBooking(msg);
    }
    function bookingReport() { reportFile('sessions', { sessions: E().sessions, audit: E().bookingLog }); }
    function attendance() {
        const a = eventFollowup(), s = E().scanStats;
        return stats([['Registered', a.total, 'Unique registrations'], ['Checked in', a.checked, 'Unique scans'], ['No check-in', a.total - a.checked, 'At the event close'], ['Unmatched scans', s.rejected, 'Excluded from attendance']]) + `
 <div class="grid2"><section class="panel stack"><h3>Import badge scans</h3><p>Post-event rehearsal · April 30. Enter synthetic IDs separated by spaces or commas. Repeated scans count once.</p>
 <label class="field">Attendee IDs<textarea id="edScans" rows="3" maxlength="80000">M00301, M00301, M00302, M00101, M07501, M99999</textarea></label>
 <div class="row">${btn('Import scans', 'scan()', 'primary') + btn('Load 100 examples', 'scanSample()')}</div>
 <p>Accepted ${num(s.accepted)} · Repeated ${num(s.repeated)} · Unmatched ${num(s.rejected)}</p></section>
 <section class="panel stack"><h3>Eligible follow-up</h3><p>Apply current consent rules to the event snapshot. Registration and email permission stay separate.</p>
 ${table(['Branch', 'People', 'Eligible', 'Suppressed'], [['Attended', num(a.checked), num(a.attended), num(a.checked - a.attended)], ['Absent', num(a.total - a.checked), num(a.noShow), num(a.total - a.checked - a.noShow)], ['Total', num(a.total), num(a.total - a.suppressed), num(a.suppressed)]])}
 <div class="row"><button onclick="go('playbooks','journey')">View journeys</button>${btn('Export report', 'attendanceReport()', 'sm')}</div></section></div>
 <section class="panel stack"><h3>Scan history</h3>${E().badges.length ? table(['Batch', 'Accepted', 'Repeated', 'Unmatched', 'Exceptions'], E().badges.slice(-8).reverse().map(b => [num(b.n), num(b.accepted), num(b.repeated), num(b.rejected), b.failures.slice(0, 3).map(esc).join(' · ') || 'None'])) : '<p>Import the sample to test a duplicate, an opt-out and an unrecognized badge.</p>'}</section>`;
    }
    function scanSample() { $('edScans').value = Array.from({ length: 100 }, (_, i) => id(301 + i * 93)).join(', '); }
    function scan() {
        const entries = $('edScans').value.trim().toUpperCase().split(/[\s,;]+/).filter(Boolean);
        if (!entries.length || entries.some(k => !/^M\d{5}$/.test(k)))
            return toast('Only synthetic IDs in the form M00301 are accepted.');
        const seen = new Set(E().checked), r = { n: E().badges.length + 1, accepted: 0, repeated: 0, rejected: 0, failures: [] };
        for (const key of entries) {
            if (!valid(key)) {
                r.rejected++;
                r.failures.push(key);
            }
            else if (seen.has(key))
                r.repeated++;
            else {
                seen.add(key);
                r.accepted++;
            }
        }
        E().checked = [...seen];
        E().badges.push(r);
        for (const field of ['accepted', 'repeated', 'rejected'])
            E().scanStats[field] += r[field];
        const msg = `${r.accepted} new · ${r.repeated} repeats · ${r.rejected} unmatched`;
        log('Attendance rehearsal', msg, 'Registration lead');
        refresh(msg);
    }
    function attendanceReport() {
        const scanned = new Set(E().checked);
        reportFile('attendance', { event: 'Meridian Summit • simulated close', counts: eventFollowup(), batches: E().badges, rows: keys.map(k => ({ attendee_id: k, attended: scanned.has(k), followup: status(k) !== 'eligible' ? 'suppressed' : scanned.has(k) ? 'attendee' : 'no-show' })) });
    }
    const css = `<style>
.ed .ed-stats .panel{display:grid;gap:4px;align-content:start}
.ed .ed-bars{background:#ebeaf6;height:10px;display:flex;overflow:hidden;border-radius:20px}
.ed .ed-swatch{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px}
.ed .ed-filters,.ed .ed-input{display:grid;grid-template-columns:minmax(130px,1.6fr) minmax(110px,1fr) minmax(130px,1fr) auto;gap:12px;align-items:end}
.ed .ed-input{grid-template-columns:minmax(0,1fr) auto}
.ed .ed-code,.modbody .ed-code{border-radius:12px;background:#f0f1fb;margin:0;padding:16px;font:12px/1.65 ui-monospace,monospace;overflow-wrap:anywhere;white-space:pre-wrap;color:#333b75}
.ed .panel,.ed .row,.ed .stack,.ed .tablewrap,.ed label{min-width:0}
.ed .ed-id{font-family:ui-monospace,monospace;letter-spacing:.02em}
.ed table th,.ed table td{white-space:nowrap}
.ed .grid2>.stack{align-content:start}
.ed .field select,.ed .field input,.ed .field textarea{width:100%;min-width:0;max-width:100%}
.ed .ed-filters label,.ed .ed-input label{min-width:0}
.ed .ed-filters .row button{min-height:42px}
@media(max-width:910px){.ed .ed-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:680px){.ed .ed-stats.grid4{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ed .ed-stats .panel{padding:13px}.ed .ed-stats .metric{font-size:25px}.ed .ed-stats .small{font-size:12px}.ed .ed-stats .label{letter-spacing:.5px;font-size:10px}.ed .sm{min-height:38px}}
@media(max-width:520px){.ed .ed-input{grid-template-columns:1fr}.ed .ed-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.ed .ed-filters>:first-child,.ed .ed-filters>:last-child{grid-column:1/-1}.ed .field :is(select,input,textarea){font-size:16px}.ed .ed-code,.modbody .ed-code{padding:12px}}
</style>`;
    window.renderEvent = function (t) {
        if (Object.hasOwn(names, t) && t !== E().tab) {
            E().tab = t;
            clearFilters();
        }
        const sel = Object.hasOwn(names, E().tab) ? E().tab : 'audience';
        return css + `<div class="stack ed"><div class="tabs" aria-label="Event data views">${Object.entries(names).map(([k, v]) => btn(v, `switchTo('${k}')`, sel === k ? 'active' : '')).join('')}</div>${{ audience, exceptions, mapping, sessions, attendance }[sel]()}</div>`;
    };
    function switchTo(t) { clearFilters(); tab(t); }
    const sqlText = `-- Meridian Summit / MS-01. One audience per campaign, keyed by attendee_id.
-- Source grain: registration event. Keep the most recent row, break ties by raw_id.
CREATE VIEW latest AS
 SELECT * FROM (
   SELECT r.*, row_number() OVER (
     PARTITION BY attendee_id ORDER BY updated_utc DESC, raw_id DESC
   ) AS recency FROM registration AS r
 ) WHERE recency=1;

-- An explicit opt-in is necessary. Missing records stay separate from exclusions.
CREATE VIEW audience AS
 SELECT l.attendee_id, l.raw_id, l.market, l.locale, c.permission,
 CASE WHEN c.attendee_id IS NULL THEN 'unmatched'
      WHEN c.permission IS NOT 'yes' THEN 'excluded'
      WHEN l.reg_status IS NOT 'confirmed' THEN 'excluded'
      ELSE 'eligible' END AS disposition
 FROM latest AS l LEFT JOIN crm AS c ON l.attendee_id=c.attendee_id;`;
    window.MSData = { sql, switchTo, filter, reset, page, openFilter, trace, assign, preview, apply, history, exportRows, showPayload, inspectImport, newSession, createSession, selectSession, roster, book, cancel, bookingReport, scanSample, scan, attendanceReport };
})();
