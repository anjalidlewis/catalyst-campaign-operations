// Refuse unrecognized files. A backup never supplies HTML, paths to load or code.
function validState(s) {
    if (!s || s.format !== 1 || !['guided', 'shared', 'practice'].includes(s.mode) || !Object.hasOwn(routes, s.route) || !markets.includes(s.selected) || !Number.isInteger(s.minute) || s.minute < 860 || s.minute > 1439 || !Array.isArray(s.log) || !s.event || !s.production || !s.playbooks || !s.receipts || !s.proofs || !Array.isArray(s.event.sessions) || !s.event.sessions.length)
        throw Error('Incompatible run');
    for (let m of markets) {
        let p = s.proofs[m];
        if (!p || !Number.isInteger(p.version) || !Number.isInteger(p.rev) || !markets.some(k => target(k) === p.target))
            throw Error('Invalid proof');
    }
    for (let [id, r] of Object.entries(s.receipts)) {
        if (!/^M\d{5}$/.test(id) || !markets.includes(r.market) || !Number.isInteger(r.time) || !Number.isInteger(r.version))
            throw Error('Invalid receipts');
    }
    function scan(obj) { if (!obj || typeof obj !== 'object')
        return; for (const k of Object.keys(obj)) {
        if (/['"<>&]/.test(k) || ['__proto__', 'constructor', 'prototype'].includes(k))
            throw Error('Incorrect key');
        scan(obj[k]);
    } }
    scan(s);
    return s;
}
function restore(s) {
    let old = S;
    try {
        S = validState(s);
        const last = S.route;
        renderProduction();
        renderEvent();
        renderPlaybooks();
        totals();
        S.route = last;
        go(last);
        toast('Restored saved run');
    }
    catch {
        S = old;
        refresh('Unable to load. Current run retained.');
    }
}
$('backupfile').onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f)
        return;
    try {
        if (f.size > 10000000)
            throw Error();
        const s = validState(JSON.parse(await f.text()));
        if (confirm('Replace the current run with your saved Catalyst file?'))
            restore(s);
    }
    catch {
        toast('Choose a valid Catalyst workspace backup.');
    }
};
$('dialog').onclick = e => { if (e.target === $('dialog')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closeModal();
} };
try {
    S = validState(JSON.parse(localStorage.getItem(key) || 'null'));
}
catch {
    S = fresh();
}
try {
    refresh();
}
catch (error) {
    console.error(error);
    S = fresh();
    refresh('Saved data unavailable. Opened a new case.');
}
