Object.assign(paths, {
    layers: 'M12 3L2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
    mark: 'M4 7a3 3 0 0 1 3-3h3v16H7a3 3 0 0 1-3-3zm6-3h7a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-7M4 10h6',
    mountain: 'M2 19l7-14 3 6 3-4 7 12H2ZM9 19l3-8',
    flash: 'M14 2L4 14h7l-1 8 10-13h-7l1-7Z',
    cloud: 'M6 18a5 5 0 1 1 1-10 7 7 0 0 1 13 1 4.6 4.6 0 0 1-1 9M9 15l3 3 5-6',
    pencil: 'M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M10 11l8-8 3 3-8 8-4 1 1-4Z',
    expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
    settings: 'M4 7h4m4 0h8M4 17h8m4 0h4M8 5v4h4V5zM12 15v4h4v-4Z',
    activity2: 'M3 12h4l3-8 4 16 3-8h4',
    menu: 'M4 6h16M4 12h16M4 18h16',
    panelv: 'M3 6Q3 3 6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3zM3 9h18M10 9v12',
    person: 'M5 20v-2q0-5 7-5t7 5v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    history: 'M3 11a9 9 0 1 1 1 6M3 5v6h6M12 7v5l3 2',
    tag: 'M3 4h9l9 9-8 8-10-10zM8 8h.2',
    link: 'M9 15l6-6m-4-2 2-2a4.25 4.25 0 1 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 1 1-6-6l2-2',
    checkList: 'M4 6l2 2 3-4M4 13l2 2 3-4M5 20h2M12 6h8m-8 7h8m-8 7h8',
    boxes: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
    hash: 'M9 3 5 21M18 3l-4 18M4 9h17M3 15h17'
});
const spin = `<svg aria-hidden="true" width="33" height="33" viewBox="0 0 40 40">${Array.from({ length: 16 }, (_, i) => `<path fill="hsl(${233 + i * 2} 85% ${52 + i * 1.4}%)" transform="rotate(${i * 22.5},20,20)" d="M20 0Q25 3 22 10L19.2 15Q21 8 17.5 2Z"/>`).join('')}</svg>`;
const flags = {
    CA: '<path fill="#eb2038" d="M0 0h7v20H0zM23 0h7v20h-7zM15 2l1.5 3.5 1.6-1-.8 5L20 7l.4 1.7 2-.4-1 2 .8.9-4.8 3 .4 1.2-2.5-.5v3.2h-.6v-3.2l-2.5.5.4-1.2-4.8-3 .8-.9-1-2 2 .4L10 7l2.7 2.5-.8-5 1.6 1z"/>',
    US: '<path stroke="#d93c50" stroke-width="1.54" d="M0 .77h30M0 3.84h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30"/><path fill="#2d468b" d="M0 0h14v10.77H0z"/>' + Array.from({ length: 30 }, (_, i) => `<circle fill="white" cx="${1.45 + i % 6 * 2.22}" cy="${1.26 + 2.03 * Math.floor(i / 6)}" r=".56"/>`).join(''),
    GB: '<path fill="#163886" d="M0 0h30v20H0z"/><path stroke="white" stroke-width="4.5" d="M0 0l30 20M0 20 30 0"/><path stroke="#da2945" stroke-width="1.65" d="M0 0l30 20M0 20 30 0"/><path stroke="white" stroke-width="6.6" d="M0 10h30M15 0v20"/><path stroke="#da2945" stroke-width="3.7" d="M0 10h30M15 0v20"/>'
};
function flag(r) {
    let code = r.locale.split('-').pop().toUpperCase();
    return `<span class="flagicon" aria-hidden="true">${flags[code] ? `<svg viewBox="0 0 30 20" width="30" height="20">${flags[code]}</svg>` : icon('globe', 19)}</span>`;
}
function shortDate(v, full = false) {
    const d = new Date(v);
    return isNaN(+d) ? 'No date' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: full ? 'numeric' : undefined });
}
function cover(c) {
    const themes = [0, 45, 122, 222, 301];
    return `<div class="campaign-art" aria-hidden="true" style="filter:hue-rotate(${c.demo ? 0 : themes[c.code.charCodeAt(c.code.length - 1) % 5]}deg)"><svg viewBox="0 0 62 62" width="62" height="62"><path fill="#222065" d="M0 0h62v62H0z"/><circle cx="43" cy="22" r="11.5" fill="#ffdcc7"/>${Array.from({ length: 22 }, (_, i) => `<path d="M-3 ${39 + i * 1.15}Q${18 + i * 1.2} ${5 + i * 1.8} 65 ${51 + i}V65H-3Z" fill="hsl(${245 + i / 2} 95% ${73 - i * 2}%)" stroke="#e4ddff" stroke-opacity=".5" stroke-width=".5"/>`).join('')}${Array.from({ length: 22 }, (_, i) => `<path d="M-3 ${51 + i}C23 ${47 + i * .9} 33 ${16 + i * 2} 66 ${22 + i * 1.6}V66H-3Z" fill="hsl(${224 + i * .9} 96% ${69 - i * 2.2}%)" stroke="#eceeff" stroke-width=".45" stroke-opacity=".72"/>`).join('')}</svg></div>`;
}
// A campaign-specific wire sculpture. Every strand follows the same 3D torus,
// projected into the proof stage. The same proof renders identically in print and offline.
const artwork = new Map();
function sculpture(market) {
    const kind = market.locale.toLowerCase().startsWith('fr') ? 0 : market.locale.toLowerCase().includes('gb') ? 1 : 2;
    if (artwork.has(kind))
        return artwork.get(kind);
    const { sin, cos, PI } = Math;
    let strands = '';
    for (let i = 0; i < 152; i++) {
        const t = (i / 152) * 2 * PI - 1.5, turn = t * 2 + .6 + kind * .13;
        const x = 252 + 146 * cos(t) + 22 * cos(2 * t + 1.4), y = 166 + 106 * sin(t) - 48 * cos(2 * t - .4);
        const dx = 104 + 15 * sin(turn), dy = 52 + 24 * cos(turn);
        const angle = (t * 180 / PI) + 32 + 37 * sin(turn + kind * .23);
        const color = 236 + 32 * sin(turn - .8), lit = 60 + 20 * sin(turn * 2 + .7);
        strands += `<ellipse cx="0" cy="0" rx="${dx.toFixed(1)}" ry="${dy.toFixed(1)}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})" stroke="url(#silk${kind})" stroke-width="1.2" fill="hsl(${Math.round(color)} 90% ${Math.round(lit)}%)" fill-opacity=".14"/>`;
    }
    const s = `<svg viewBox="0 0 500 365" class="sculpt" overflow="visible" aria-hidden="true"><defs><linearGradient id="silk${kind}" x1=".1" x2=".9" y1=".9" y2=".18"><stop stop-color="#4959ff"/><stop offset=".21" stop-color="#82ddff"/><stop offset=".34" stop-color="#cee7ff"/><stop offset=".45" stop-color="#6963ff"/><stop offset=".60" stop-color="#b0a4ff"/><stop offset=".73" stop-color="#ffcaf1"/><stop offset=".9" stop-color="#ffffff"/><stop offset="1" stop-color="#697cfe"/></linearGradient></defs><g transform="rotate(-26 247 181)">${strands}</g></svg>`;
    artwork.set(kind, s);
    return s;
}
