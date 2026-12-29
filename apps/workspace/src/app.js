const routes = { overview: ['Workspace', 'panelv', 'Review'], audience: ['Audience', 'users', 'Audience'], work: ['Production', 'layers', 'Work'], events: ['Events', 'calendar', 'Events'], desk: ['Release desk', 'release', 'Release'], report: ['Reports', 'report', 'Reports'], list: ['Campaigns', 'boxes', 'All'] };
let commandMatches = [], lastView = '', lastPage = '', lastOpener = '';
const commandModifier = /Mac|iPhone|iPad/.test(typeof navigator !== 'undefined' ? navigator.platform : '') ? '⌘' : 'Ctrl';
function go(key, sub) {
    closeModal();
    page = key;
    if (key === 'list')
        archiveView = false;
    refresh(sub);
    window.scrollTo(0, 0);
    $('main').focus({ preventScroll: true });
}
function utilities() {
    const cloud = mode === 'cloud';
    modal('Storage and backup', `<div class="stack"><div><h3>${cloud ? 'Private workspace' : mode === 'local' ? 'On this device' : 'Session only'}</h3><p>${cloud ? 'Confirmed changes save to your signed-in account. Reload to see changes from another device. Your offline copy stays separate.' : mode === 'local' ? 'Your campaigns live in this browser. Back up before clearing data or changing devices.' : 'Browser storage is unavailable. Export a backup before leaving.'}</p></div>
 ${failures.size ? '<div class="notice">Back up your unsaved edits before refreshing.</div>' : ''}
 ${C() ? `<div class="inset"><b>${esc(C().name)}</b><p>${revisions.has(C().id) ? 'Saved revision ' + revisions.get(C().id) : 'New campaign'} · ${num(C().people.length)} contacts</p></div><button class="primary" onclick="backup()">${icon('download')} Back up campaign</button>` : ''}
 <button onclick="restoreDialog()">${icon('upload')} Restore a backup</button></div>`);
}
function findCommand() {
    modal('Search Catalyst', `<div class="finder"><label class="searchPlace">${icon('search', 20)}<input type="search" id="find" oninput="searchCommands(this.value)" placeholder="Find campaigns, markets, tasks or actions" autocomplete="off" aria-label="Search Catalyst"></label><div id="matches"></div><p class="small">Use the up and down keys to move. Press Enter to open or Esc to close.</p></div>`);
    searchCommands('');
    $('find').focus();
}
function searchCommands(q) {
    const c = C(), matches = [], normalized = q.toLowerCase().trim();
    function add(title, type, ico, action) { if ((title + ' ' + type).toLowerCase().includes(normalized))
        matches.push({ title, type, ico, action }); }
    add('New campaign', 'Action', 'plus', () => editor());
    add('All campaigns', 'Navigate', 'boxes', () => go('list'));
    if (Live.enabled())
        add('Firebase launch board', 'Google sign-in', 'cloud', () => Live.open());
    if (c) {
        for (const [key, [name, ico]] of Object.entries(routes).slice(0, 6))
            add(name, 'Navigate', ico, () => go(key));
        add('Launch timeline', 'Calendar · Deadlines', 'calendar', () => go('work', 'timeline'));
        add('Export calendar', 'Action', 'download', () => { go('work', 'timeline'); Plan.preview(); });
        add('Edit brief', 'Action', 'edit', () => editor('edit'));
        add('New task', 'Production', 'plus', () => { go('work', 'tasks'); Work.editTask(); });
        add('Import CSV', 'Audience', 'upload', () => { go('audience'); Audience.openImport(); });
        add('Back up campaign', 'Action', 'save', () => backup());
        for (const r of c.regions)
            add(r.label + ' · ' + r.locale, 'Market', 'globe', () => selectProof(r.id));
        for (const [i, t] of c.tasks.entries())
            add(t.title, 'Task · ' + t.owner, 'checkList', () => { go('work', 'tasks'); Work.taskLog(i); });
        if (normalized.length > 1)
            for (const p of c.people.filter(x => x.key.toLowerCase().includes(normalized)).slice(0, 6))
                add(p.key, 'Contact', 'person', () => Audience.jumpTo('', '', p.key));
    }
    for (const pr of data.filter(x => !x.archived))
        add(pr.name, 'Campaign · ' + pr.code, 'layers', () => openCampaign(pr.id));
    add('Restore a backup', 'Action', 'upload', () => restoreDialog());
    add('Training lab', 'Practice', 'play', () => training());
    add('How it works', 'Support', 'info', () => help());
    commandMatches = matches.slice(0, 30);
    $('matches').innerHTML = commandMatches.map(({ title, type, ico }, i) => `<button class="menurow" onclick="runCommand(${i})">${icon(ico)}<span>${esc(title)}</span><small>${esc(type)}</small></button>`).join('') || '<p class="inset">No matches. Try the campaign name or a market.</p>';
}
function runCommand(i) { const m = commandMatches[i]; if (m) {
    closeModal();
    m.action();
} }
window.addEventListener('keydown', e => {
    const inDialog = document.querySelector('dialog[open]');
    if (!(page in routes) || mode === 'starting')
        return;
    if (inDialog) {
        const list = $('matches');
        if (list && $('dialog').open && ['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
            const items = Array.from(list.querySelectorAll('button')), i = items.indexOf(document.activeElement);
            if (!items.length)
                return;
            if (e.key === 'Enter' && document.activeElement === $('find')) {
                e.preventDefault();
                runCommand(0);
            }
            if (e.key !== 'Enter' && (i >= 0 || document.activeElement === $('find'))) {
                e.preventDefault();
                if (e.key === 'ArrowUp' && i <= 0)
                    $('find').focus();
                else
                    items[Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))]?.focus();
            }
        }
        return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        findCommand();
        return;
    }
    if (document.activeElement?.classList?.contains('marketItem') && ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        const { shown } = selectedReview(), idx = shown.findIndex(r => r.id === reviewId);
        setReview(shown[(idx + shown.length + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1)) % shown.length].id);
    }
});
function brandbar() {
    return `<div class="topwrap"><div class="identity"><button class="wordmark" onclick="go('list')" aria-label="Catalyst campaigns">${spin}<span>Catalyst</span></button><i></i>
 <button class="campaignSwitcher" onclick="go('list')" title="Switch campaigns">Campaigns ${icon('boxes', 15)}</button></div>
 <button class="spot" onclick="findCommand()" aria-label="Search Catalyst">${icon('search', 17)}<span>Search Catalyst</span><kbd>${commandModifier} K</kbd></button>
 <div class="topitems"><button class="saveitem" onclick="utilities()" aria-label="Storage and backup" title="Storage and backup">${icon('cloud', 19)}<span id="saveStatus" aria-live="polite"></span></button>
 <i></i><button class="lab" onclick="training()">${icon('play', 17)} Training lab</button>
 <button onclick="more()" class="avatarBtn" title="Workspace tools" aria-label="Workspace tools">CO</button></div></div>`;
}
function heading(c) {
    const open = c.tasks.filter(t => t.status !== 'done').length;
    const { ready: count, held } = rollup(c);
    const action = page === 'overview' ? `<button class="${held ? 'secondaryHandoff' : 'primary'} readybutton" onclick="go('desk')">${icon('release', 16)} Review release ${count ? `<b>${num(count)}</b>` : ''}</button>` : '';
    return `<section class="heading"><div class="width">
 <div class="heroLine"><div class="campaignTitle">${cover(c)}<div class="titletext"><div class="row"><h1>${esc(c.name)}</h1>${c.demo ? '<span class="sample">Example</span>' : ''}</div>
 <div class="byline"><button class="link planLink" title="Open launch timeline" onclick="go('work','timeline')">${icon('calendar', 15)} Due ${shortDate(c.due, true)}</button><i></i><span>${icon('person', 15)} ${esc(c.owner)}</span><i></i><span>${icon('layers', 15)} ${esc(c.channel)}</span></div>
 </div></div>
 <div class="topactions"><button class="editbrief" onclick="editor('edit')">${icon('pencil', 16)} Edit brief</button>${action}<button class="square" title="Campaign menu" aria-label="Campaign menu" onclick="more()">${icon('more', 18)}</button></div>
 </div>
 <nav class="sections" aria-label="Campaign sections">${Object.entries(routes).slice(0, 6).map(([k, [title, ico]]) => `<button ${page === k ? 'aria-current="page"' : ''} onclick="go('${k}')">${icon(ico, 17)} ${title} ${k === 'work' && open ? `<b>${open}</b>` : ''}</button>`).join('')}</nav></div></section>`;
}
function refresh(sub) {
    const focus = document.activeElement?.id, same = lastView === active && lastPage === page;
    let c = C();
    if (!c || c.archived) {
        page = 'list';
        c = null;
    }
    previous = c ? JSON.stringify(c) : '';
    const listing = page === 'list';
    $('bar').innerHTML = brandbar();
    $('rail').innerHTML = '';
    const compact = ['overview', 'audience', 'work', 'desk'];
    $('dock').innerHTML = listing ? '' : compact.map(k => `<button ${page === k ? 'aria-current="page"' : ''} onclick="go('${k}')">${icon(routes[k][1], 19)}${routes[k][2]}</button>`).join('') + `<button onclick="more()" ${!compact.includes(page) ? 'aria-current="page"' : ''}>${icon('more', 20)} More</button>`;
    $('main').innerHTML = (listing ? '' : heading(c)) + `<div class="width canvas"><div id="warnings"></div><div id="studioContent" class="page-${page}">${({ list: listView, overview: home, work: () => Work.render(sub), audience: Audience.render, events: Events.render, desk, report })[page]()}</div></div>`;
    if (listing)
        listCards();
    if (page === 'report')
        activity();
    showSave();
    document.title = (listing ? 'Campaigns' : c.name + ' · ' + routes[page][0]) + ' — Catalyst';
    if (page === 'overview' && window.innerWidth < 811) {
        const item = $('market-' + reviewId);
        if (item?.offsetLeft > 0)
            $('queueRows').scrollLeft = Math.max(0, item.offsetLeft - 4);
    }
    if (same && focus && $(focus))
        $(focus).focus({ preventScroll: true });
    else if (same && page === 'overview' && lastOpener && $(lastOpener))
        $(lastOpener).focus({ preventScroll: true });
    lastOpener = '';
    lastPage = page;
    lastView = active;
}
function training() {
    const embedded = $('training-copy');
    if (!embedded) {
        window.open('training.html', '_blank', 'noopener');
        return;
    }
    const bytes = Uint8Array.from(atob(embedded.textContent), c => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([bytes], { type: 'text/html;charset=utf-8' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}
init().catch(() => { $('main').innerHTML = '<div class="panel"><h2>Could not open this workspace</h2><p>Refresh in a full browser. Existing data has been left in place.</p><button onclick="location.reload()">Reload</button></div>'; });
