// Audience workbench. CSV input stays in memory until the reviewed change is applied.
;
(() => {
    'use strict';
    // Parse ordinary comma-separated UTF-8 text, quoted fields, doubled quotes, BOM and CRLF.
    // No formula evaluation. Keep line numbers for remediation without echoing bad records.
    function csvRows(raw) {
        const s = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
        let line = 1, start = 1, quoted = false, closed = false, value = '', row = [], records = [];
        const field = () => {
            if (row.length > 8)
                throw Error('Too many fields at line ' + start + '. Use exactly three CSV columns.');
            row.push(value.trim());
            value = '';
            closed = false;
        };
        function error() { throw Error('Invalid CSV quoting near line ' + line + '. Check the closing quote and comma.'); }
        for (let i = 0; i <= s.length; i++) {
            const c = i === s.length ? '\n' : s[i];
            if (quoted) {
                if (c === '"') {
                    if (s[i + 1] === '"') {
                        value += '"';
                        ++i;
                    }
                    else {
                        quoted = false;
                        closed = true;
                    }
                }
                else {
                    if (c === '\n')
                        line++;
                    value += c;
                }
            }
            else if (c === '"') {
                if (closed || value.trim())
                    error();
                quoted = true;
                value = '';
            }
            else if (c === ',') {
                field();
            }
            else if (c === '\n') {
                field();
                if (row.length > 1 || row[0])
                    records.push({ line: start, fields: row });
                if (records.length > MAX + 1)
                    throw Error('Split the file into batches of 12,000 rows or fewer.');
                row = [];
                start = ++line;
            }
            else if (closed) {
                if (!/\s/.test(c))
                    error();
            }
            else
                value += c;
        }
        if (quoted)
            throw Error('Missing closing quote for the record at line ' + start + '.');
        if (!records.length)
            throw Error('Select a CSV or paste the header and at least one contact.');
        return records;
    }
    const header = ['contact_id', 'market', 'consent'], MAX = 12000, BYTES = 3000000;
    const levels = { yes: 0, unknown: 1, no: 2 }, labels = { yes: 'Opted in', unknown: 'Unknown', no: 'Opted out' };
    const idRule = /^[A-Z][A-Z0-9_-]{1,39}$/;
    const isKey = k => idRule.test(k) && /\d/.test(k);
    const normalize = s => String(s ?? '').trim().toLowerCase();
    const strictest = (a, b) => levels[a] >= levels[b] ? a : b;
    const keyRule = 'Use an anonymous ID such as M00001. Start with a letter, include a digit and use 2–40 letters, digits, hyphens or underscores.';
    function registry(c) {
        const regions = new Map(), aliases = new Map();
        for (const region of c.regions) {
            regions.set(region.id, region);
            for (const v of [region.label, region.locale]) {
                const name = normalize(v);
                if (!name)
                    continue;
                aliases.set(name, aliases.has(name) && aliases.get(name) !== region.id ? null : region.id);
            }
        }
        return { regions, aliases };
    }
    function marketKey(r, aliases) {
        for (const v of [r.locale, r.label])
            if (aliases.get(normalize(v)) === r.id)
                return v;
        throw Error('This campaign has ambiguous market names and locales. Give each market a unique label or locale first.');
    }
    function parse(raw, c) {
        if (raw.length > BYTES)
            throw Error('Use a CSV file smaller than 3 MB.');
        const records = csvRows(raw), head = records.shift().fields.map(normalize);
        if (head.length !== 3 || !header.every(v => head.includes(v)))
            throw Error('Use exactly three columns named contact_id, market and consent. Remove other columns.');
        if (!records.length)
            throw Error('Add at least one record below the header.');
        const order = header.map(v => head.indexOf(v)), { aliases } = registry(c);
        const batch = new Map(), existing = new Map(c.people.map(p => [p.key, p])), sent = new Set(c.releases.flatMap(r => r.ids));
        const issues = [], affected = new Set(), changes = [];
        let duplicates = 0, conflicts = 0, kept = 0, add = 0, updated = 0, waiting = 0, held = 0;
        for (const { fields, line } of records) {
            if (fields.length !== 3) {
                issues.push([line, 'Expected exactly three fields.']);
                continue;
            }
            let [key, market, value] = order.map(i => fields[i]);
            key = key.toUpperCase();
            const region = aliases.get(normalize(market)), consent = normalize(value) || 'unknown';
            if (!isKey(key)) {
                issues.push([line, 'Invalid or missing opaque contact ID.']);
                continue;
            }
            if (!region) {
                issues.push([line, region === null ? 'Ambiguous market. Specify a unique locale.' : 'Unknown market. Use a campaign label or locale.']);
                continue;
            }
            if (!Object.hasOwn(levels, consent)) {
                issues.push([line, 'Consent must be yes, no or unknown.']);
                continue;
            }
            const prior = existing.get(key), first = batch.get(key);
            if (prior && prior.region !== region) {
                issues.push([line, 'Market differs from existing contact. Review it in Edit.']);
                continue;
            }
            if (first && first.region !== region) {
                issues.push([line, 'Duplicate ID in different markets. Resolve the market conflict.']);
                continue;
            }
            if (first) {
                duplicates++;
                if (first.consent !== consent)
                    conflicts++;
                first.consent = strictest(first.consent, consent);
            }
            else {
                batch.set(key, { key, region, consent });
            }
        }
        for (const row of batch.values()) {
            const old = existing.get(row.key), before = old?.consent;
            if (old) {
                row.consent = strictest(before, row.consent);
                if (row.consent === before) {
                    kept++;
                    continue;
                }
                updated++;
            }
            else
                add++;
            if (!old || row.consent !== before)
                affected.add(row.region);
            if (row.consent === 'yes' && !sent.has(old?.id))
                waiting++;
            if (row.consent !== 'yes')
                held++;
            changes.push({ ...row, before: before || 'new' });
        }
        if (c.people.length + add > MAX)
            issues.push(['Limit', 'This batch would exceed 12,000 campaign contacts.']);
        return { issues, affected: [...affected], changes, duplicates, conflicts, kept, add, updated, waiting, held, count: records.length };
    }
    function sample(c) {
        const { aliases } = registry(c);
        if (!c.regions.length)
            throw Error('Create a market before importing records.');
        return [header, ...Array.from({ length: 6 }, (_, i) => ['EXAMPLE00' + (i + 1), marketKey(c.regions[i % c.regions.length], aliases), ['yes', 'no', 'unknown', 'yes', 'yes', 'yes'][i]]), ['EXAMPLE001', marketKey(c.regions[0], aliases), 'yes']];
    }
    const csvText = rows => rows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    let current = null, staged = null, form = null;
    const byCampaign = new Map();
    function query() {
        const id = C().id;
        if (!byCampaign.has(id))
            byCampaign.set(id, { key: '', market: '', consent: '', disposition: '', page: 0 });
        return byCampaign.get(id);
    }
    function resetFilter() { byCampaign.delete(C().id); }
    const options = (items, v) => items.map(([value, name]) => `<option value="${esc(value)}" ${value === v ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const markets = c => c.regions.map(r => [r.id, r.label + ' · ' + r.locale]);
    const badge = k => `<span class="pill ${{ yes: 'good', unknown: 'warn', no: 'bad' }[k]}">${esc(labels[k] || 'Suppressed')}</span>`;
    function rows(head, cells) {
        return `<div class="tablewrap" tabindex="0"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${cells.map(t => `<tr>${t.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    function showError(message, field = 'auError') {
        const target = $(field);
        if (!target) {
            toast(message);
            return;
        }
        target.textContent = message;
        target.hidden = false;
        target.focus();
    }
    function clearPreview() {
        staged = null;
        if ($('auPreview'))
            $('auPreview').innerHTML = '';
        if ($('auError'))
            $('auError').hidden = true;
    }
    function openImport() {
        current = C();
        staged = null;
        modal('Import audience', `<div class="stack">
 <p>Use anonymous contact IDs. Keep names, phone numbers and email addresses out of the file.</p>
 <div class="inset"><h3>CSV format</h3><p class="small">Use your campaign’s market label or locale. Consent accepts yes, no or unknown. A blank value counts as unknown.</p>
 <div class="row mt"><button class="sm" onclick="Audience.example()">Fill example</button><button class="sm" onclick="Audience.downloadSample()">${icon('download', 15)} CSV template</button></div>
 </div>
 <label class="field">Choose a CSV file<input type="file" id="auFile" accept=".csv,text/csv" onchange="Audience.loadFile(this)"></label>
 <label class="field">Or paste CSV text<textarea rows="5" spellcheck="false" id="auPaste" oninput="Audience.clearPreview()" placeholder="contact_id,market,consent&#10;M00001,market-label,yes"></textarea></label>
 <div class="muted small">${keyRule} IDs are case-insensitive. Limit 12,000 records and 3 MB per file.</div>
 <div class="notice" id="auError" hidden role="alert" tabindex="-1"></div>
 <div class="row"><button class="primary" id="auCheck" onclick="Audience.preview()">Review import</button><button onclick="closeModal()">Cancel</button></div>
 <div id="auPreview" tabindex="-1" aria-live="polite"></div></div>`);
    }
    async function loadFile(input) {
        clearPreview();
        const file = input.files?.[0];
        if (!file)
            return;
        const field = $('auPaste');
        field.value = '';
        if (file.size > BYTES)
            return showError('Choose a CSV of 3 MB or less.');
        try {
            const content = await file.text();
            if (field !== $('auPaste') || file !== input.files?.[0] || field.value)
                return;
            field.value = content;
            preview();
        }
        catch {
            showError('Could not read the selected file. Try pasting UTF-8 CSV text.');
        }
    }
    function example() {
        clearPreview();
        try {
            $('auFile').value = '';
            $('auPaste').value = csvText(sample(C()));
            preview();
        }
        catch (e) {
            showError(e.message);
        }
    }
    function downloadSample() { try {
        csvFile('Audience-example.csv', sample(C()));
    }
    catch (e) {
        showError(e.message);
    } }
    function preview() {
        clearPreview();
        if (current !== C())
            return showError('Reopen this importer on the active campaign.');
        const raw = $('auPaste').value;
        let parsed;
        try {
            parsed = parse(raw, current);
        }
        catch (e) {
            showError(e.message);
            return;
        }
        const { issues, changes, add, kept, updated, duplicates, conflicts, waiting, held, affected, count } = parsed, reg = registry(current).regions;
        const preview = $('auPreview');
        if (issues.length) {
            preview.innerHTML = `<div class="stack"><div class="notice"><b>${num(issues.length)} issues. No records changed.</b><p class="small">Correct all issues and review again. Showing the first ${Math.min(issues.length, 10)}.</p></div>
    ${rows(['Line', 'Correction'], issues.slice(0, 10))}
    <button class="sm" onclick="Audience.exportErrors()">Download issue list</button></div>`;
        }
        else {
            staged = { raw, signature: JSON.stringify(parsed) };
            preview.innerHTML = `<div class="stack">
   <h3>Review ${num(count)} source rows</h3>
   <div class="inset"><p><b>${num(add)} new · ${num(updated)} updated · ${num(kept)} unchanged</b></p>
   <p>${num(duplicates)} repeated rows · ${num(conflicts)} permission conflicts</p>
   <p class="small">The most restrictive status wins across duplicates and existing records. Imports cannot restore withdrawn or missing consent.</p></div>
   ${changes.length ? `<p>Of the changes, ${num(waiting)} qualify for review and ${num(held)} are suppressed. Only explicit opt-ins without prior receipts qualify.</p>
   <div><div class="label">First ${Math.min(changes.length, 6)} changes</div>
   ${rows(['Contact', 'Market', 'Prior', 'New'], changes.slice(0, 6).map(r => [esc(r.key), esc(reg.get(r.region).label), esc(r.before), esc(r.consent)]))}</div>
   <div class="notice">Applying changes clears proof reviews for ${affected.map(id => esc(reg.get(id).label)).join(', ')}. Existing receipts and reservations stay recorded.</div>
   <button class="primary" id="auApply" onclick="Audience.apply()">Apply ${num(changes.length)} ${changes.length === 1 ? 'change' : 'changes'}</button>` : '<p>These records already match the audience. No changes are needed.</p>'}
   </div>`;
        }
        preview.focus();
        preview.scrollIntoView({ block: 'nearest' });
    }
    function exportErrors() {
        try {
            const r = parse($('auPaste').value, C());
            csvFile('Audience-issues.csv', [['line', 'reason'], ...r.issues]);
        }
        catch (e) {
            showError(e.message);
        }
    }
    function apply() {
        if (!staged || current !== C() || $('auPaste').value !== staged.raw)
            return showError('The campaign or input changed. Review the batch again.');
        const c = C();
        let reviewed;
        try {
            reviewed = parse(staged.raw, c);
        }
        catch (e) {
            showError(e.message);
            return;
        }
        if (reviewed.issues.length || !reviewed.changes.length || JSON.stringify(reviewed) !== staged.signature)
            return showError('Audience changed. Review again.');
        const people = new Map(c.people.map(p => [p.key, p]));
        for (const row of reviewed.changes) {
            const prior = people.get(row.key);
            if (prior)
                prior.consent = row.consent;
            else
                c.people.push({ id: uid(), key: row.key, region: row.region, consent: row.consent });
        }
        const summary = `${num(reviewed.add)} added · ${num(reviewed.updated)} updated · ${num(reviewed.duplicates)} repeated rows collapsed`;
        reviewed.affected.forEach(id => invalidate(id, 'Audience import · ' + summary));
        current = null;
        staged = null;
        resetFilter();
        commit('Audience imported', summary);
    }
    function edit(index = -1, optout = false) {
        const c = C(), p = index >= 0 ? c.people[index] : null;
        if (!c.regions.length)
            return toast('Create a campaign market first.');
        if (index >= 0 && !p)
            return toast('Reopen the contact to edit it.');
        if (!p && c.people.length >= MAX)
            return toast('This campaign already has 12,000 contacts.');
        form = { campaign: c, person: p, index };
        const released = !!p && c.releases.some(r => r.ids.includes(p.id));
        modal(!p ? 'Add contact' : optout ? 'Record opt-out' : 'Edit contact', `<div class="stack">
 ${p ? `<div class="inset"><div class="row between"><h3>${esc(p.key)}</h3>${badge(p.consent)}</div><p class="small">The contact ID is fixed. ${released ? 'Already prepared. This ID cannot be included in another handoff.' : 'Bookings and check-ins are preserved.'}</p></div>` :
            `<label class="field">Contact ID<input id="auKey" autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="M00001"></label><p class="small">${keyRule} Never enter a name, email or phone number.</p>`}
 <label class="field">Market<select id="auRegion" ${optout ? 'disabled' : ''}>${options(markets(c), p?.region || query().market || c.regions[0].id)}</select></label>
 <label class="field">Consent<select id="auPermission" ${optout ? 'disabled' : ''} onchange="Audience.updateCheck()">${options(Object.entries(labels), optout ? 'no' : p?.consent || 'unknown')}</select></label>
 <div id="auConfirmBox" hidden><label style="display:flex;gap:10px;align-items:flex-start"><input id="auConfirm" type="checkbox"><span>I verified explicit permission for this contact.</span></label></div>
 <p>${optout ? 'This person will be excluded from future sends. ' : ''}Changes clear the affected markets’ proof approvals. Only verified opt-ins without a receipt qualify for a new handoff.</p>
 <div class="notice" id="auProblem" hidden role="alert" tabindex="-1"></div>
 <div class="row"><button class="primary" id="auSave" onclick="Audience.saveEdit()">${optout ? 'Confirm opt-out' : p ? 'Save changes' : 'Add contact'}</button><button onclick="closeModal()">Cancel</button></div>
 </div>`);
        updateCheck();
    }
    function updateCheck() {
        $('auConfirmBox').hidden = $('auPermission').value !== 'yes' || form.person?.consent === 'yes';
        if ($('auConfirmBox').hidden)
            $('auConfirm').checked = false;
    }
    function saveEdit() {
        const c = C(), p = form?.person, fail = msg => showError(msg, 'auProblem');
        if (form?.campaign !== c || (p && c.people[form.index] !== p))
            return fail('The campaign changed. Start this edit again.');
        const key = p ? p.key : $('auKey').value.trim().toUpperCase(), region = $('auRegion').value, consent = $('auPermission').value;
        if (!p && !isKey(key))
            return fail(keyRule);
        if (!p && c.people.some(x => x.key === key))
            return fail('This contact already exists. Find the ID and use Edit.');
        if (!p && c.people.length >= MAX)
            return fail('The campaign limit is 12,000 contacts.');
        const market = registry(c).regions.get(region);
        if (!market || !Object.hasOwn(labels, consent))
            return fail('Choose a valid market and permission state.');
        if (consent === 'yes' && p?.consent !== 'yes' && !$('auConfirm').checked)
            return fail('Verify explicit consent to opt this contact in.');
        if (p && p.region === region && p.consent === consent)
            return fail('No changes yet. Choose a different market or consent.');
        const affected = new Set([region]), old = p ? registry(c).regions.get(p.region) : null;
        const summary = `${key} · ${p && old ? old.label + ' (' + labels[p.consent] + ') changed to ' : ''}${market.label} (${labels[consent]})`;
        if (p) {
            affected.add(p.region);
            Object.assign(p, { region, consent });
        }
        else
            c.people.push({ id: uid(), key, region, consent });
        affected.forEach(r => invalidate(r, summary));
        form = null;
        if (!p)
            resetFilter();
        commit(p ? (consent === 'no' ? 'Contact opted out' : 'Contact updated') : 'Contact added', summary);
    }
    const states = { '': 'All contacts', ready: 'Ready', held: 'Held', suppressed: 'Suppressed', prepared: 'Prepared' };
    const tips = {
        ready: 'These contacts have opted in and passed the market checks.',
        held: 'These contacts have opted in. Resolve the market checks before handoff.',
        suppressed: 'Consent is missing or withdrawn. These IDs stay out of new handoffs.',
        prepared: 'A handoff already includes these IDs. Delivery is recorded separately.',
    };
    function jumpTo(regionId = '', disposition = '', contactKey = '') {
        const f = query(), key = normalize(disposition), c = C();
        f.market = c.regions.some(r => r.id === regionId) ? regionId : '';
        f.disposition = key === 'released' ? 'prepared' : Object.hasOwn(states, key) ? key : '';
        f.consent = Object.hasOwn(labels, key) || key === 'eligible' ? key : '';
        f.key = String(contactKey || '').trim().slice(0, 40);
        f.page = 0;
        go('audience');
    }
    // Handoff status and current consent are independent. The release ledger wins
    // over later opt-outs and market moves for the historical Prepared group.
    function results(c) {
        const f = query(), q = f.key.trim().toUpperCase();
        const prepared = new Set(c.releases.flatMap(r => r.ids)), counts = { '': 0, ready: 0, held: 0, suppressed: 0, prepared: 0 };
        const list = [], regions = registry(c).regions;
        const checks = new Map((typeof gates === 'function' ? gates(c) : []).map(r => [r.id, r.gate]));
        c.people.forEach((p, index) => {
            const done = prepared.has(p.id);
            if ((q && !p.key.includes(q)) || (f.market && p.region !== f.market))
                return;
            if (f.consent && p.consent !== f.consent && !(f.consent === 'eligible' && !done && p.consent === 'yes') && !(f.consent === 'released' && done))
                return;
            const gate = checks.get(p.region);
            const status = done ? 'prepared' : p.consent !== 'yes' ? 'suppressed' : gate?.ok ? 'ready' : 'held';
            counts['']++;
            counts[status]++;
            if (!f.disposition || f.disposition === status)
                list.push({ p, index, status, gate, region: regions.get(p.region) });
        });
        return { counts, list };
    }
    function exportCSV() {
        const c = C(), { regions, aliases } = registry(c), { list } = results(c);
        if (!list.length)
            return toast('Choose at least one matching contact.');
        try {
            csvFile('Audience-contacts.csv', [header, ...list.map(({ p }) => [p.key, marketKey(regions.get(p.region), aliases), p.consent])]);
        }
        catch (e) {
            toast(e.message);
        }
    }
    function stateBar(counts) {
        const f = query();
        return `<div class="au-tabs" role="group" aria-label="Filter by handoff status">${Object.entries(states).map(([k, name]) => `<button type="button" id="auState-${k || 'all'}" aria-pressed="${k === f.disposition}" class="ghost" onclick="Audience.setView('${k}')">${name}<span>${num(counts[k])}</span></button>`).join('')}</div>
 <div class="au-status-picker"><select aria-label="Handoff status" id="auStatePicker" onchange="Audience.setView(this.value,true)">${options(Object.entries(states).map(([k, name]) => [k, name + ' · ' + num(counts[k])]), f.disposition)}</select></div>`;
    }
    function recordCells({ p, index, status, gate, region }) {
        const marker = typeof flag === 'function' && region ? flag(region) : '';
        return [
            `<button class="link au-id" onclick="Audience.edit(${index})">${esc(p.key)}</button>`,
            `<div class="au-market">${marker}<span>${esc(region?.label || 'Unassigned')}<small>${esc(region?.locale)}</small></span></div>`,
            `<span class="au-consent au-${p.consent}">${icon(({ yes: 'check-circle', unknown: 'clock', no: 'x' })[p.consent], 15)}${esc(labels[p.consent])}</span>`,
            `<div class="au-status"><span class="au-state au-${status}">${states[status]}</span>${status === 'held' ? `<button class="link au-gate" title="Review market proof" onclick="Audience.reviewMarket(${index})">${esc(gate?.reason || 'Review required')}</button>` : ''}</div>`,
            `<div class="au-actions"><button class="ghost sm" onclick="Audience.edit(${index})" aria-label="Edit ${esc(p.key)}">${icon('edit', 15)} Edit</button>${p.consent !== 'no' ? `<button class="sm ghost au-withdraw" onclick="Audience.edit(${index},true)" aria-label="Opt out ${esc(p.key)}">Opt out</button>` : ''}</div>`
        ];
    }
    function reviewMarket(i) { const p = C().people[i]; if (p)
        selectProof(p.region); }
    function activeFilters() { const f = query(); return !!(f.market || f.consent || f.key || f.disposition); }
    function contacts({ list }) {
        const f = query(), size = 15, last = Math.max(0, Math.ceil(list.length / size) - 1);
        f.page = Math.min(last, Math.max(0, f.page));
        const start = f.page * size, display = list.slice(start, start + size).map(recordCells);
        if (!list.length)
            return `<div class="au-empty"><span>${icon('search', 24)}</span><h3>No matching contacts</h3><p>Try a different ID or clear the current filters.</p><button onclick="Audience.clear()">Clear all filters</button></div>`;
        return `${tips[f.disposition] ? `<div class="au-hint">${icon('info', 16)}<span>${tips[f.disposition]}</span></div>` : ''}
 <div class="au-table">${rows(['Contact ID', 'Market', 'Consent', 'Handoff', 'Actions'], display)}</div>
 <div class="au-foot"><span>${num(start + 1)}–${num(start + display.length)} of ${num(list.length)} contacts</span>
 ${last ? `<div class="au-pages"><button class="sm" aria-label="Previous page" onclick="Audience.move(-1)" ${f.page === 0 ? 'disabled' : ''}>Previous</button>
 <label>Page <input aria-label="Page number" id="auPage" type="number" inputmode="numeric" min="1" max="${last + 1}" value="${f.page + 1}" onchange="Audience.jump(this.value)"> of ${num(last + 1)}</label>
 <button class="sm" aria-label="Next page" onclick="Audience.move(1)" ${f.page === last ? 'disabled' : ''}>Next</button></div>` : ''}</div>`;
    }
    function reloadList() {
        const r = results(C());
        $('auStateBar').innerHTML = stateBar(r.counts);
        $('auContacts').innerHTML = contacts(r);
        $('auAnnounce').textContent = num(r.list.length) + ' matching contacts';
        $('auExport').disabled = !r.list.length;
        $('auClear').disabled = !activeFilters();
    }
    function setView(k, mobile = false) {
        if (!Object.hasOwn(states, k))
            return;
        const f = query();
        f.disposition = k;
        f.page = 0;
        reloadList();
        $(mobile ? 'auStatePicker' : 'auState-' + (k || 'all')).focus({ preventScroll: true });
    }
    function filter() {
        const f = query();
        f.key = $('auSearch').value;
        f.market = $('auMarkets').value;
        f.consent = $('auConsent').value;
        f.page = 0;
        reloadList();
    }
    function clear() {
        $('auSearch').value = '';
        $('auMarkets').value = '';
        $('auConsent').value = '';
        query().disposition = '';
        filter();
        $('auSearch').focus();
    }
    function jump(page) {
        query().page = Math.floor(Number(page) || 1) - 1;
        reloadList();
        $('auContacts').focus({ preventScroll: true });
        $('auContacts').scrollIntoView({ block: 'start' });
    }
    function move(n) { jump(query().page + 1 + n); }
    function render() {
        const c = C(), f = query(), total = c.people.length;
        if (f.market && !c.regions.some(r => r.id === f.market))
            f.market = '';
        const r = results(c);
        const controls = `<div class="au-tools"><button onclick="Audience.edit()" id="auAdd" ${total >= MAX ? 'disabled' : ''}>${icon('plus', 16)} Add contact</button><button class="primary" onclick="Audience.openImport()" id="auImport">${icon('upload', 16)} Import CSV</button></div>`;
        return `<section class="au-shell" aria-labelledby="auTitle">
 <div class="au-head"><h2 id="auTitle">Campaign contacts ${total ? `<span>${num(total)}</span>` : ''}</h2>${controls}</div>
 ${total ? `<div class="au-list panel">
 <div id="auStateBar">${stateBar(r.counts)}</div>
 <div class="au-filters">
 <label class="au-find">${icon('search', 17)}<input id="auSearch" type="search" aria-label="Find a contact" maxlength="40" autocomplete="off" placeholder="Search contact ID" value="${esc(f.key)}" oninput="Audience.filter()"></label>
 <select id="auMarkets" aria-label="Market" onchange="Audience.filter()">${options([['', 'All markets'], ...markets(c)], f.market)}</select>
 <select id="auConsent" aria-label="Consent" onchange="Audience.filter()">${options([['', 'All consent states'], ...Object.entries(labels), ['eligible', 'Opted in, unprepared']], f.consent)}</select>
 <button id="auClear" class="ghost sm" onclick="Audience.clear()" ${activeFilters() ? '' : 'disabled'}>Reset</button>
 <button id="auExport" class="sm" onclick="Audience.exportCSV()" ${r.list.length ? '' : 'disabled'}>${icon('download', 15)} Export filtered CSV</button></div>
 <span class="au-sr" id="auAnnounce" role="status">${num(r.list.length)} matching contacts</span>
 <div tabindex="-1" id="auContacts">${contacts(r)}</div></div>
 <p class="au-note">CSV exports contain all matching records, including suppressed IDs. Use the release desk for approved handoffs.</p>` :
            `<div class="panel au-empty"><span>${icon('users', 24)}</span><h3>Build your audience</h3><p>Import anonymous contact IDs, markets and consent. Keep names and addresses in your own system.</p>
 <div class="au-example"><code>contact_id,market,consent</code><code>M00001,${esc(c.regions[0]?.locale)},yes</code></div>
 <div class="au-tools"><button onclick="Audience.downloadSample()">${icon('download', 15)} CSV template</button><button onclick="Audience.openImport();Audience.example()">Review sample contacts</button></div></div>`}
 </section>`;
    }
    window.Audience = { render, reviewMarket, edit, saveEdit, updateCheck, openImport, example, downloadSample, loadFile, preview, clearPreview, exportErrors, apply, filter, clear, move, jump, exportCSV, jumpTo, setView };
})();
