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
let toastTimer;
function toast(message) { if (!message)
    return; clearTimeout(toastTimer); $('toast').textContent = String(message); toastTimer = setTimeout(() => $('toast').textContent = '', 3600); }
function modal(title, html) {
    if (!$('dialog').open)
        lastOpener = document.activeElement?.id || '';
    $('dialog').className = title === 'Search Catalyst' ? 'commandDlg' : /^(Revise proof|Create proof|New campaign|Campaign settings|Reuse this brief|Version history|Task history|Edit task|New task|Pass QA|Sign off|Return for changes|Workspace tools)/.test(title) ? 'drawer' : '';
    $('dialog').innerHTML = `<div class="row between modhead"><h2 id="modtitle">${esc(title)}</h2><button class="ghost square" aria-label="Close" onclick="closeModal()">${icon('x')}</button></div><div class="modbody">${html}</div>`;
    if (!$('dialog').open)
        $('dialog').showModal();
    $('dialog').scrollTop = 0;
}
function closeModal() { $('dialog').close(); $('dialog').innerHTML = ''; }
function download(name, text, type = 'text/plain') {
    const u = URL.createObjectURL(new Blob([text], { type })), panel = document.createElement('dialog');
    panel.setAttribute('aria-label', 'Save export');
    panel.innerHTML = `<div class="row between modhead"><h2>Save export</h2><button class="ghost square" aria-label="Close export">${icon('x')}</button></div>
 <div class="modbody stack"><div><h3>${esc(name)}</h3><p>If the download did not start, use the file link below or copy the contents into a private text file.</p></div>
 <div class="row"><a class="savefile" download="${esc(name)}">Download file</a><button type="button" class="copyfile">Copy contents</button><button type="button" class="selectfile">Select all</button></div>
 <textarea aria-label="Export contents" rows="7" readonly spellcheck="false"></textarea><p role="status" class="small"></p><button class="primary donefile">Done</button></div>`;
    const a = panel.querySelector('a'), box = panel.querySelector('textarea'), status = panel.querySelector('[role=status]');
    a.href = u;
    box.value = String(text).replace(/^\uFEFF/, '');
    panel.querySelector('.selectfile').onclick = () => { box.focus(); box.select(); };
    panel.querySelector('.copyfile').onclick = async () => {
        try {
            await navigator.clipboard.writeText(box.value);
            status.textContent = 'Copied. Keep your export private.';
        }
        catch {
            box.focus();
            box.select();
            status.textContent = 'Use your device’s Copy command on the selected text.';
        }
    };
    panel.querySelector('.donefile').onclick = panel.querySelector('.square').onclick = () => panel.close();
    panel.onclose = () => { panel.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
    document.body.append(panel);
    panel.showModal();
    a.click();
}
