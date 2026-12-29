function validPath(v) {
    if (typeof v !== 'string' || !v || v.length > 1024 || /[\s\\<>"'\x00-\x1f]/.test(v) || !/^https:\/\/[^/]|^\/(?!\/)/i.test(v))
        return false;
    try {
        let u = new URL(v, 'https://example.org');
        return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password;
    }
    catch {
        return false;
    }
}
// Validate a single JSON campaign without mutating its data or removing history.
export function validCampaign(c) {
    'use strict';
    const text = x => typeof x === 'string', nonempty = x => text(x) && x.trim().length > 0;
    const bool = x => typeof x === 'boolean';
    const natural = x => Number.isSafeInteger(x) && x > 0;
    const id = x => text(x) && /^a[a-f0-9]{16,40}$/.test(x);
    const plain = x => {
        if (!x || typeof x !== 'object' || Array.isArray(x))
            return false;
        const parent = Object.getPrototypeOf(x);
        if (parent !== null && (Object.getPrototypeOf(parent) !== null || parent.constructor?.name !== 'Object'))
            return false;
        return !['__proto__', 'prototype', 'constructor'].some(k => Object.hasOwn(x, k));
    };
    const shape = (obj, needed, extra = '') => {
        if (!plain(obj))
            return false;
        const must = needed.split(' '), permitted = new Set([...must, ...(extra ? extra.split(' ') : [])]);
        return must.every(k => Object.hasOwn(obj, k)) && Object.keys(obj).every(k => permitted.has(k));
    };
    const list = v => Array.isArray(v) && Object.keys(v).length === v.length && v.every((_, i) => Object.hasOwn(v, i));
    const realDate = v => {
        if (!nonempty(v) || !Number.isFinite(Date.parse(v)))
            return false;
        const d = v.slice(0, 10);
        return new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
    };
    const iso = v => text(v) && /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(v) && realDate(v);
    const local = v => text(v) && /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(v) && realDate(v);
    const path = v => nonempty(v) && !!validPath(v);
    const unique = (set, k) => { if (set.has(k))
        return false; set.add(k); return true; };
    const identifiers = new Set(), register = k => id(k) && unique(identifiers, k);
    const markets = new Set(), contacts = new Set(), keys = new Set(), proofMarkets = new Set(), issued = new Set();
    const historyRow = row => shape(row, 'action by reason at') && nonempty(row.action) && nonempty(row.by) && text(row.reason) && iso(row.at);
    const history = rows => list(rows) && rows.every(historyRow);
    const review = (r, version) => r === null || shape(r, 'version by at reason') && r.version === version && nonempty(r.by) && iso(r.at) && nonempty(r.reason);
    function proof(p, archived) {
        if (!shape(p, 'id region version subject body target expectedPath owner due locale qa approval returned reset changes' + (archived ? '' : ' history'), 'reviewed'))
            return false;
        if (!id(p.id) || !markets.has(p.region) || !natural(p.version) || !nonempty(p.subject) || !nonempty(p.body) || !path(p.target) || !path(p.expectedPath) || !nonempty(p.owner) || !local(p.due) || !nonempty(p.locale))
            return false;
        if (!(p.returned === false || nonempty(p.returned)) || !text(p.reset) || !history(p.changes))
            return false;
        if (!review(p.qa, p.version) || !review(p.approval, p.version) || p.approval && !p.qa || p.returned && p.qa)
            return false;
        if (Object.hasOwn(p, 'reviewed') && p.reviewed !== null && !text(p.reviewed))
            return false;
        if (p.qa) {
            const snapshot = JSON.stringify([p.region, p.version, p.locale, p.expectedPath, p.target, p.subject, p.body, p.owner, p.due]);
            if (p.reviewed !== snapshot || p.target !== p.expectedPath)
                return false;
        }
        return true;
    }
    const references = (arr, allowed) => {
        if (!list(arr))
            return false;
        const seen = new Set();
        return arr.every(k => allowed.has(k) && unique(seen, k));
    };
    try {
        if (!shape(c, 'id name code owner objective channel due regions people assets tasks sessions releases logs demo archived created updated'))
            return false;
        if (!register(c.id) || !nonempty(c.name) || !nonempty(c.code) || !/^[A-Z0-9][A-Z0-9_-]{0,21}$/.test(c.code) || !text(c.owner) || !text(c.objective) || !local(c.due) || !['Email', 'Event', 'Media', 'Multichannel'].includes(c.channel))
            return false;
        if (!bool(c.demo) || !bool(c.archived) || !iso(c.created) || !iso(c.updated))
            return false;
        if (![c.regions, c.people, c.assets, c.tasks, c.sessions, c.releases, c.logs].every(list) || !c.regions.length || c.people.length > 12000)
            return false;
        const aliases = new Set();
        for (const r of c.regions) {
            if (!shape(r, 'id label locale path') || !register(r.id) || !nonempty(r.label) || !nonempty(r.locale) || !path(r.path))
                return false;
            for (const alias of new Set([r.label.trim().toLowerCase(), r.locale.trim().toLowerCase()]))
                if (!unique(aliases, alias))
                    return false;
            markets.add(r.id);
        }
        for (const p of c.people) {
            if (!shape(p, 'id key region consent') || !register(p.id) || !markets.has(p.region) || !['yes', 'no', 'unknown'].includes(p.consent))
                return false;
            if (!text(p.key) || !/^[A-Z][A-Z0-9_-]{1,39}$/.test(p.key) || !/[0-9]/.test(p.key) || !unique(keys, p.key))
                return false;
            contacts.add(p.id);
        }
        for (const a of c.assets) {
            if (!proof(a, false) || !register(a.id) || !unique(proofMarkets, a.region) || !list(a.history))
                return false;
            // Earlier versions retain the stable proof ID but may have old destinations.
            let previous = 0;
            for (const h of a.history) {
                if (!proof(h, true) || h.id !== a.id || h.region !== a.region || h.version <= previous || h.version >= a.version)
                    return false;
                previous = h.version;
            }
        }
        for (const t of c.tasks) {
            if (!shape(t, 'id title owner due initialDue region status required ack backup blocker notes escalated history', 'completedAt'))
                return false;
            if (!register(t.id) || !nonempty(t.title) || !nonempty(t.owner) || !local(t.due) || !local(t.initialDue) || !(t.region === 'all' || markets.has(t.region)))
                return false;
            if (!['open', 'active', 'blocked', 'done'].includes(t.status) || !bool(t.required) || !bool(t.escalated) || !text(t.backup) || !text(t.blocker) || !text(t.notes) || !history(t.history))
                return false;
            if (t.ack !== null && !iso(t.ack))
                return false;
            if (t.status === 'done') {
                if (!t.ack || !iso(t.completedAt))
                    return false;
            }
            else if (Object.hasOwn(t, 'completedAt') && t.completedAt !== null)
                return false;
            if (t.status === 'active' && !t.ack || t.status === 'open' && t.ack || (t.status === 'blocked') !== nonempty(t.blocker))
                return false;
        }
        for (const s of c.sessions) {
            if (!shape(s, 'id title speaker location start end capacity booked waitlist checked checkedAt'))
                return false;
            if (!register(s.id) || !nonempty(s.title) || !text(s.speaker) || !text(s.location) || !local(s.start) || !local(s.end) || s.start >= s.end)
                return false;
            if (!natural(s.capacity) || s.capacity > 12000 || !references(s.booked, contacts) || s.booked.length > s.capacity || !references(s.waitlist, contacts))
                return false;
            const booked = new Set(s.booked);
            if (s.waitlist.some(k => booked.has(k)) || s.waitlist.length && s.booked.length < s.capacity || !references(s.checked, booked))
                return false;
            const checked = new Set(s.checked);
            // Seeded check-ins can predate the timestamp log.
            if (!plain(s.checkedAt) || !Object.entries(s.checkedAt).every(([k, v]) => checked.has(k) && iso(v)))
                return false;
        }
        for (const r of c.releases) {
            if (!shape(r, 'id region at ids proof label locale owner reason', 'result'))
                return false;
            if (!register(r.id) || !markets.has(r.region) || !iso(r.at) || !nonempty(r.label) || !nonempty(r.locale) || !nonempty(r.owner) || !nonempty(r.reason))
                return false;
            // Do not check current consent or region against past receipts. Both can
            // legitimately change after release. One receipt per contact still applies.
            if (!list(r.ids) || !r.ids.length || !r.ids.every(k => contacts.has(k) && unique(issued, k)))
                return false;
            const p = r.proof;
            if (!shape(p, 'subject body target version') || !nonempty(p.subject) || !nonempty(p.body) || !path(p.target) || !natural(p.version))
                return false;
            if (Object.hasOwn(r, 'result')) {
                const x = r.result;
                if (!shape(x, 'at delivered notes') || !iso(x.at) || !text(x.notes) || !Number.isSafeInteger(x.delivered) || x.delivered < 0 || x.delivered > r.ids.length)
                    return false;
            }
        }
        return c.logs.every(r => shape(r, 'at title detail') && iso(r.at) && nonempty(r.title) && text(r.detail));
    }
    catch {
        return false;
    }
}
