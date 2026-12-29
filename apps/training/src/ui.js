'use strict';
const $ = id => document.getElementById(id);
const fmt = n => Number(n).toLocaleString('en-US'), esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paths = {
    'home': 'M3 4a1 1 0 011-1h5a1 1 0 011 1v6H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
    'production': 'M3 7h18v13H3zM9 7V4h6v3M3 12Q12 16 21 12M12 13v2',
    'event': 'M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 6v12a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0',
    'release': 'M4 11l16-8-5 18-4-7-7-3ZM11 14l9-11',
    'playbooks': 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    'report': 'M4 3v17h17M9 15V9m5 6V5m5 10v-4',
    'clock': 'M12 5v7l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    'check': 'M5 12l5 5L20 6', 'check-circle': 'M7 12l3 3 6-6M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    'plus': 'M12 4v16M4 12h16', 'x': 'M5 5l14 14M19 5L5 19',
    'download': 'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4', 'upload': 'M12 16V3M7 8l5-5 5 5M4 16v4h16v-4',
    'alert-triangle': 'M10 4Q12 1 14 4l8 14q1 2-2 2H4q-3 0-2-2zM12 9v4m0 3v.3',
    'users': 'M16 20v-2q0-4-7-4t-7 4v2M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M16 4q6 3 0 7M18 14q4 1 4 4v2',
    'calendar': 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
    'arrow-right': 'M4 12h16M14 6l6 6-6 6', 'arrow-left': 'M20 12H4M10 6l-6 6 6 6', 'arrow-up-right': 'M6 18L18 6H6m12 0v12',
    'chevron-right': 'M10 6l6 6-6 6', 'chevron-down': 'M6 10l6 6 6-6',
    'search': 'M11 3a8 8 0 1 0 0 16 8 8 0 1 0 0-16M17 17l5 5', 'filter': 'M3 6h18M6 12h12M9 18h6',
    'globe': 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
    'eye': 'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'edit': 'M4 16L17 3l4 4-13 13-5 1zM15 5l4 4',
    'file-text': 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h5', 'mail': 'M3 5h18v14H3zM3 6l9 7 9-7',
    'info': 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
    'refresh-cw': 'M21 10a9 9 0 1 0-1 7M21 4v6h-6',
    'more': 'M5 12h.1m6.9 0h.1m6.9 0h.1', 'menu': 'M4 6h16M4 12h16M4 18h16', 'play': 'M9 8v8l7-4zM22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    'pause': 'M9 9v6m6-6v6M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    'panel': 'M3 4h18v16H3ZM9 4v16',
    'save': 'M4 3h13l4 4v14H4ZM8 3v7h8V3M8 21v-7h9v7',
    'activity': 'M2 12h5l3-8 5 16 3-8h4'
};
function icon(name, size = 18) { return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'more' ? 4 : 1.75}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name] || paths.info}"/></svg>`; }
const brand = `<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<path d="M20 1L23 1.5 21.4 13 18.5 13Z" transform="rotate(${i * 29 + 32} 20 20)" fill="${i < 3 ? '#9e86ff' : '#5345df'}"/>`).join('')}</svg>`;
const markets = ['US', 'GB', 'CA'], country = { US: 'United States', GB: 'United Kingdom', CA: 'Canada' }, locale = { US: 'en-US', GB: 'en-GB', CA: 'fr-CA' };
const routes = { home: 'Overview', production: 'Production', event: 'Event data', release: 'Release desk', report: 'Reports', playbooks: 'Playbooks' };
const key = 'Catalyst.Meridian.1.0';
let S, toastTimer, sub = null;
function clock(t = S.minute) { return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t) % 60).padStart(2, '0'); }
function logEvent(role, action, detail) { S.log.push({ time: S.minute, role, action, detail }); }
function advance(t) {
    if (!Number.isInteger(t) || t <= S.minute || t > 1439)
        return;
    const prev = S.minute;
    if (prev < 900 && t >= 900)
        lockDenominator();
    S.minute = t;
    productionTick();
    logEvent('Coordinator', 'Clock advanced', clock(prev) + ' to ' + clock(t) + ' UTC');
}
function invalidate(m, reason) {
    const p = S.proofs[m];
    if (!p)
        return;
    p.rev++;
    p.qa = null;
    p.approval = null;
    logEvent('Data steward', m + ' review reset', reason + ' · Audience revision ' + p.rev);
}
function fresh(mode = 'guided') {
    const practice = mode === 'practice';
    const proofs = Object.fromEntries(markets.map(m => [m, { rev: 1, version: 2, target: '/' + (m === 'CA' ? 'en-US' : locale[m]) + '/sessions', qa: m === 'CA' || practice ? null : '2.1', approval: m === 'CA' || practice ? null : '2.1', history: [] }]));
    return { format: 1, mode, minute: 860, route: practice ? 'production' : 'home', proofs, selected: 'CA', receiptTotal: 0, receipts: {}, cutoff: null, isolated: mode !== 'shared', releaseDone: false, draft: '', draftTime: null, log: practice ? [] : [{ time: 790, role: 'Intake lead', action: 'Brief v2 accepted', detail: 'All three destinations specified.' }, { time: 804, role: 'Producer', action: 'Work order acknowledged', detail: 'Manila studio accepted the initial build.' }, { time: 850, role: 'Marketing lead', action: 'US and UK approved', detail: 'Proof v2 · Snapshot 1' }, { time: 860, role: 'Coordinator', action: 'Canadian proof held', detail: 'The French invitation leads to the US session page.' }], production: productionInit(practice), event: eventInit(), playbooks: playbooksInit() };
}
function toast(message) { if (!message)
    return; clearTimeout(toastTimer); $('toast').textContent = String(message); toastTimer = setTimeout(() => $('toast').textContent = '', 3600); }
function modal(title, html) {
    $('dialog').innerHTML = `<div class="row between modhead"><h2 id="modtitle">${esc(title)}</h2><button class="ghost square" aria-label="Close" onclick="closeModal()">${icon('x')}</button></div><div class="modbody">${html}</div>`;
    if (!$('dialog').open)
        $('dialog').showModal();
    $('dialog').scrollTop = 0;
}
function closeModal() { $('dialog').close(); }
function download(name, text, type = 'text/plain') {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type }));
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
}
function save() {
    try {
        localStorage.setItem(key, JSON.stringify(S));
        $('storage').textContent = 'Saved in this browser · Export a backup to move your work';
    }
    catch {
        $('storage').textContent = 'Session only · Download a backup before closing';
        if (!$('storage').dataset.warn) {
            $('storage').dataset.warn = 1;
            toast('Storage unavailable. Use Backup before closing.');
        }
    }
}
function go(route, tab) {
    if (!Object.hasOwn(routes, route))
        return;
    closeModal();
    S.route = route;
    sub = tab;
    refresh();
    window.scrollTo(0, 0);
    $('main').focus({ preventScroll: true });
}
function navBtn(id) { return `<button class="navlink ${S.route === id ? 'active' : ''}" ${S.route === id ? 'aria-current="page"' : ''} onclick="go('${id}')">${icon(id, 19)}${routes[id]}${id === 'release' && S.proofs.CA.target !== target('CA') ? '<i class="alertdot"></i>' : ''}</button>`; }
function modeName() { return { practice: 'Operator practice', shared: 'Shared audience', guided: 'Guided review' }[S.mode]; }
function shell() {
    $('rail').innerHTML = `<div class="logo">${brand}Catalyst</div><button class="switcher" onclick="caseMenu()"><i class="mini"></i><span><b>Meridian Summit</b><small>${modeName()}</small></span>${icon('chevron-down', 15)}</button>
 <div class="navgroup">Workspace</div>${['home', 'production', 'event', 'release'].map(navBtn).join('')}
 <div class="navgroup">Insights</div>${['report', 'playbooks'].map(navBtn).join('')}
 <div class="railbottom"><button class="navlink" onclick="tour(0)">${icon('play')}Project tour</button><button class="navlink" onclick="fileMenu()">${icon('save')}Backup & reset</button>
 <div class="profile"><span class="avatar">AL</span><div><b>Anjali D. Lewis</b><small>Program lead</small></div></div></div>`;
    $('bar').innerHTML = `<div class="row small"><div class="row mob"><button class="ghost square" aria-label="Open navigation" onclick="mobileNav()">${icon('menu', 22)}</button>${brand}</div><div class="row desktop"><button class="ghost square" aria-label="Toggle sidebar" onclick="document.body.classList.toggle('fold')">${icon('panel')}</button><span class="subline"></span><button class="ghost plain sm" onclick="caseMenu()">Meridian Summit</button>${icon('chevron-right', 14)}<b>${routes[S.route]}</b></div></div>
 <div class="row topright"><span class="pill blue"><i class="simdot"></i>Simulation</span><span class="subline desktop"></span><button class="ghost clock" onclick="clockMenu()">${icon('clock', 17)}${clock()} UTC ${icon('chevron-down', 15)}</button><button class="ghost square" aria-label="Workspace options" onclick="fileMenu()">${icon('more')}</button></div>`;
    $('dock').innerHTML = ['home', 'production', 'event', 'release', 'report'].map(id => `<button onclick="go('${id}')" class="ghost ${S.route === id ? 'current' : ''}">${icon(id, 19)}${({ production: 'Requests', release: 'Release', event: 'Data' })[id] || routes[id]}</button>`).join('') + `<button onclick="go('playbooks')" class="ghost ${S.route === 'playbooks' ? 'current' : ''}">${icon('playbooks', 19)}Guides</button>`;
}
function refresh(message) {
    const was = document.activeElement;
    const prev = was?.getAttribute('onclick');
    const keyboard = was?.matches(':focus-visible');
    const view = { home: homeView, release: releaseView, report: reportView, production: renderProduction, event: renderEvent, playbooks: renderPlaybooks };
    const titles = { home: 'Launch overview', report: 'Campaign report' };
    let body = view[S.route](sub);
    sub = null;
    shell();
    const title = titles[S.route] || routes[S.route];
    document.title = title + ' · Catalyst';
    $('main').innerHTML = `<div class="row between pagetitle"><h1>${title}</h1><div class="row">${S.route === 'home' ? `<button onclick="tour(0)">${icon('play')}Start tour</button><button class="primary" onclick="go('release')">Release desk ${icon('arrow-right', 16)}</button>` : S.route === 'report' ? `<button id="exportLog" onclick="exportLog()">${icon('download', 16)}Export log</button><button class="primary" onclick="printReport()">Print report</button>` : `<button class="sm" onclick="tour(${({ production: 1, event: 2, release: 3, playbooks: 5 })[S.route] || 0})">${icon('info', 16)}View guide</button>`}</div></div>` + body;
    if (keyboard && prev) {
        const to = [...document.querySelectorAll('button')].find(el => el.getAttribute('onclick') === prev);
        if (to)
            to.focus({ preventScroll: true });
        else if (was.id === 'doQA' || was.id === 'ackFix' || was.id === 'fixProof')
            ($('doApprove') || $('doQA') || $('fixProof'))?.focus({ preventScroll: true });
    }
    save();
    toast(message);
}
function mobileNav() { modal('Catalyst', `<div class="stack"><button onclick="caseMenu()">Meridian Summit · ${modeName()}</button><div>${Object.keys(routes).map(navBtn).join('')}</div><button onclick="tour(0)">Project tour</button><button onclick="fileMenu()">Backup & reset</button></div>`); }
function clockMenu() { modal('Simulation clock', `<div class="stack"><div class="inset"><div class="label">30 March 2027</div><div class="metric">${clock()} UTC</div><p>${clock(S.minute - 300)} in Southaven · 15:00 UTC release target</p></div><p>Advance the case without waiting. Deadlines stay fixed. Reset the scenario to rewind.</p><div class="row">${[1, 5, 15, 30].map(n => `<button onclick="tick(${S.minute + n})" ${S.minute + n > 1439 ? 'disabled' : ''}>+${n} min</button>`).join('')}</div><div class="grid2">${[865, 870, 880, 881, 900, 910, 920, 930].map(n => `<button onclick="tick(${n})" ${S.minute >= n ? 'disabled' : ''}>${clock(n)} UTC</button>`).join('')}</div></div>`); }
function tick(t) { advance(t); closeModal(); refresh('Clock set to ' + clock() + ' UTC'); }
function menuBtn(ic, title, desc, action) { return `<button class="menurow" onclick="${esc(action)}">${icon(ic, 22)}<span><b>${esc(title)}</b><small>${esc(desc)}</small></span></button>`; }
function caseMenu() { modal('Choose a scenario', `<div class="stack"><p>MS-01 · Meridian Summit session invitations. Each new run starts at 14:20 UTC. Download a backup first to keep your current run.</p>${menuBtn('play', 'Guided review', 'Three independent lists. Find the broken link and release the safe markets.', "resetAsk('guided')")}${menuBtn('edit', 'Operator practice', 'Start with a missing field. Complete intake, hand off the build and review all proofs.', "resetAsk('practice')")}${menuBtn('users', 'Shared audience', 'The three lists cannot be separated. Hold until all reviews pass.', "resetAsk('shared')")}<button onclick="program()">View the event plan</button><button onclick="backup()">Save current run</button></div>`); }
function resetAsk(mode) { modal('Start a fresh run?', `<div class="stack"><p>This replaces the campaign, event records, coaching scores and report stored in this browser. Previously downloaded backups stay unchanged.</p><button class="primary" id="confirmReset" onclick="resetCase('${mode}')">Start new run</button><button onclick="closeModal()">Cancel</button></div>`); }
function resetCase(mode) { S = fresh(mode); go(S.route); toast('New run started'); }
function fileMenu() { modal('Workspace options', `<div class="stack">${menuBtn('download', 'Save backup', 'Save all changes, decisions and training results in a local JSON file.', 'backup()')}${menuBtn('upload', 'Restore a backup', 'Use a Catalyst v1 file you saved.', 'closeModal();$(\'backupfile\').click()')}${menuBtn('refresh-cw', 'Reset or change scenario', 'Try an alternate case or start again.', 'caseMenu()')}${menuBtn('info', 'About this project', 'Scope, simulation limits and portfolio credits.', 'about()')}</div>`); }
function backup() { download('Catalyst-' + S.mode + '-' + clock().replace(':', '') + '.json', JSON.stringify(S), 'application/json'); }
