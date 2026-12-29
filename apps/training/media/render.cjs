/*
 * Meridian Summit / MS-V01
 * Original vector film for the offline Catalyst simulation.
 * Run from this folder with node render.cjs. Use --proof for review frames only.
 * Needs local Node, @napi-rs/canvas, FFmpeg with x264 and the OFL DM Sans fonts.
 * Set DM_FONT_DIR to the directory holding the two TTF files if needed.
 * No input footage, cloud calls, audio track or network downloads.
 */
'use strict';
const { GlobalFonts, createCanvas, Path2D } = require('@napi-rs/canvas');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const dir = process.env.DM_FONT_DIR || path.resolve(__dirname, '../../../assets/fonts');
for (const [f, name] of [['400Regular', 'MeridianText'], ['700Bold', 'MeridianBold']]) {
    const file = path.join(dir, 'DMSans_' + f + '.ttf');
    if (!GlobalFonts.registerFromPath(file, name))
        throw Error('Install DM Sans locally: ' + file);
}
const W = 1920, H = 1080, fps = 30, seconds = 15, N = seconds * fps;
const surface = createCanvas(W, H), x = surface.getContext('2d');
let seed = 33027;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const limit = u => Math.max(0, Math.min(1, u));
const smooth = u => limit(u) ** 2 * (3 - 2 * limit(u));
const out = u => 1 - (1 - limit(u)) ** 4;
const tau = 2 * Math.PI;
const stops = (g, a) => { for (const [v, c] of a)
    g.addColorStop(v, c); return g; };
function disk(px, py, r, color) { x.beginPath(); x.arc(px, py, r, 0, tau); x.fillStyle = color; x.fill(); }
function glow(px, py, r, color, mid) {
    let g = x.createRadialGradient(px, py, 0, px, py, r);
    disk(px, py, r, stops(g, [[0, color], [.38, mid], [1, '#ff997500']]));
}
function drawText(s, px, py, sz, style, spacing, max) {
    x.font = (style ? 'bold ' : '') + sz + 'px ' + (style ? 'MeridianBold' : 'MeridianText');
    x.letterSpacing = spacing + 'px';
    const m = x.measureText(s);
    if (m.width > max || px + m.width > 1800 || px < 94 || py - m.actualBoundingBoxAscent < 60 || py + m.actualBoundingBoxDescent > 1010)
        throw Error('Bounds: ' + s + ' ' + m.width);
    x.fillText(s, px, py);
}
function ridge(color, keys, j) {
    const points = [], v = 410 + j * 28;
    function line(a, b, c, d) {
        if (c - a < 2.5) {
            points.push([a, b]);
            return;
        }
        const X = (a + c) / 2, Y = (b + d) / 2 + (c - a) ** .68 * (random() - .5) * 1.92;
        line(a, b, X, Y);
        line(X, Y, c, d);
    }
    for (let k = 0; k < keys.length - 2; k += 2)
        line(...keys.slice(k, k + 4));
    const p = new Path2D();
    p.moveTo(-360, H + 10);
    points.forEach(([a, b]) => p.lineTo(a, b));
    p.lineTo(2450, H + 10);
    p.closePath();
    if (j >= 5)
        for (const [a, b] of points) {
            if (random() > .66)
                continue;
            const h = (j - 4) ** 1.96 * (1 + random() * 3.2);
            p.moveTo(a, b - h);
            p.lineTo(a + h * .23, b + 10);
            p.lineTo(a - h * .23, b + 10);
            p.closePath();
        }
    return { p, color };
}
const r = [
    ['#d77fa9', [-360, 431, 80, 225, 310, 337, 580, 297, 737, 209, 931, 338, 1131, 304, 1362, 472, 1490, 420, 1650, 528, 1900, 342, 2120, 259, 2420, 402]],
    ['#bf76b4', [-360, 470, 50, 385, 330, 322, 670, 455, 917, 362, 1190, 531, 1410, 559, 1640, 478, 1840, 420, 2010, 355, 2420, 434]],
    ['#9563b6', [-360, 562, 55, 363, 381, 385, 552, 313, 914, 451, 1060, 404, 1295, 560, 1603, 608, 1890, 432, 2210, 415, 2420, 492]],
    ['#794fc4', [-360, 656, 350, 507, 637, 374, 752, 545, 820, 524, 1030, 638, 1150, 578, 1310, 628, 1520, 717, 1830, 550, 2130, 475, 2420, 334]],
    ['#5741ab', [-360, 625, 300, 520, 554, 685, 810, 546, 1030, 634, 1120, 684, 1580, 800, 1800, 731, 2140, 532, 2420, 502]],
    ['#3b349a', [-360, 528, 290, 612, 430, 536, 565, 667, 870, 720, 1090, 684, 1330, 795, 1602, 869, 1900, 778, 2150, 615, 2420, 564]],
    ['#262264', [-360, 612, 200, 711, 456, 688, 631, 718, 975, 749, 1220, 826, 1530, 968, 1810, 838, 1900, 833, 2100, 715, 2420, 553]],
    ['#131440', [-360, 738, 150, 785, 410, 716, 740, 824, 880, 761, 1200, 965, 1400, 990, 1620, 1068, 1930, 937, 2070, 852, 2420, 720]]
].map(([color, points], i) => ridge(color, points, i));
const specks = Array.from({ length: 230 }, () => [random() * W, random() * H, random() * tau, random() * 1.6 + .7]);
function backdrop(t) {
    const u = t / seconds;
    const cx = 1490 + u * 34, cy = 441 - 157 * smooth(u);
    x.fillStyle = stops(x.createLinearGradient(180, 0, 0, H * .61), [[0, '#5956dd'], [.4, '#ae8aed'], [.71, '#f5a3bb'], [1, '#ffc18d']]);
    x.fillRect(0, 0, W, H);
    glow(cx, cy, 650, '#ffda99', '#ff987bdb');
    disk(cx, cy, 165, stops(x.createLinearGradient(0, cy - 166, 0, cy + 166), [[0, '#ffffe6'], [1, '#ffe6a9']]));
    for (let j = 0; j < r.length; j++) {
        const { p, color } = r[j];
        x.save();
        x.translate(-(11 + j * j * 4.9) * u, 0);
        x.fillStyle = color;
        x.fill(p);
        x.restore();
    }
    x.fillStyle = stops(x.createLinearGradient(0, 0, W, -40), [[0, '#101039fb'], [.38, '#171447d5'], [.58, '#2013528a'], [.77, '#331d680c'], [1, '#7b338300']]);
    x.fillRect(0, 0, W, H);
    x.fillStyle = stops(x.createLinearGradient(0, 630, 0, 1080), [[0, '#15133500'], [1, '#0c0d32af']]);
    x.fillRect(0, 630, W, H - 630);
    for (const [a, b, p, r] of specks) {
        x.globalAlpha = (.56 + .39 * Math.sin(p + t * .78)) * (a > 950 ? .83 : .25);
        disk(a + 11 * Math.sin(p + t * .48), (b - t * r * 6 + H) % H, r, '#fffde7');
    }
    x.globalAlpha = 1;
}
function contours(t) {
    x.save();
    x.translate(1844 + 74 * Math.sin(.48 * t), 543 + 37 * Math.cos(.7 * t));
    const grad = stops(x.createLinearGradient(-560, -468, -280, 513), [[0, '#ffe8e700'], [.29, '#ffede7ce'], [.69, '#ffe6e4'], [1, '#958fff80']]);
    for (let i = 0; i < 33; i++) {
        const k = i / 32, theta = .29 + .55 * k + .34 * Math.sin(t * .45 + 2.5 * k);
        x.beginPath();
        x.ellipse(30 * k, 0, 536 - k * 291, 770 - 56 * k, theta, 0, tau);
        x.strokeStyle = grad;
        x.lineWidth = 1.1 + Math.sin(k * Math.PI);
        x.globalAlpha = .44 + .3 * Math.sin(8 * k + t * 1.24);
        x.stroke();
        if (i % 8 === 1) {
            const a = Math.PI + .63 * Math.sin(t * .69 + .4 * i);
            x.save();
            x.rotate(theta);
            x.globalAlpha = .83;
            disk((536 - k * 291) * Math.cos(a) + 30 * k * Math.cos(theta), (770 - 56 * k) * Math.sin(a) - 30 * k * Math.sin(theta), 4.1, '#fffee8');
            x.restore();
        }
    }
    x.restore();
}
const panels = [
    [0, 4.55, 'Meridian Summit', 'The next horizon.', 135],
    [5, 9.57, 'Choose your sessions', 'Explore the summit program.', 107],
    [10, 15, 'Reserve a seat', 'Join us on April 30.', 135]
];
function lettering(t) {
    x.save();
    x.strokeStyle = '#ffe4cb';
    x.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.arc(177, 152, 17 + i * 9, Math.PI, tau);
        x.stroke();
    }
    x.beginPath();
    x.moveTo(135, 159);
    x.lineTo(218, 159);
    x.stroke();
    x.fillStyle = '#fff7ec';
    drawText('MERIDIAN   /   2027', 248, 155, 32, true, 7, 560);
    for (const [start, end, title, sub, size] of panels) {
        const dt = t - start, ex = start === 10 ? 0 : smooth((t - end) / .36);
        if (dt < 0 || ex >= 1)
            continue;
        const intro = out(dt / .97);
        x.globalAlpha = smooth(dt / .65) * (1 - ex);
        x.fillStyle = 'white';
        drawText(title, 132 + 15 * (1 - intro), 563 + 60 * (1 - intro) - 38 * ex, size, true, -3.7, 1160);
        x.globalAlpha = smooth((dt - .23) / .54) * (1 - ex);
        x.fillStyle = '#eee8ff';
        drawText(sub, 141, 662 + 30 * (1 - out((dt - .24) / .96)) - 22 * ex, 54, false, -1, 990);
        if (start === 10) {
            x.globalAlpha = smooth((dt - .7) / .7);
            x.strokeStyle = '#ffdbc6';
            x.lineWidth = 5;
            const a = 142 + out((dt - .7) / .97) * 186;
            x.beginPath();
            x.moveTo(142, 766);
            x.lineTo(a, 766);
            x.lineTo(a - 22, 744);
            x.moveTo(a, 766);
            x.lineTo(a - 22, 788);
            x.stroke();
        }
    }
    x.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
        const left = 141 + i * 124;
        x.fillStyle = '#ffffff3d';
        x.fillRect(left, 930, 107, 5);
        x.fillStyle = '#ffd6b2';
        x.fillRect(left, 930, 107 * limit((t - i * 5) / 5), 5);
    }
    x.restore();
}
function frame(i) {
    const t = i / fps;
    backdrop(t);
    contours(t);
    lettering(t);
}
async function main() {
    if (process.argv.includes('--proof')) {
        for (const n of [57, 202, 408, 449]) {
            frame(n);
            fs.writeFileSync(path.join(__dirname, 'review' + n + '.png'), surface.toBuffer('image/png'));
        }
        return;
    }
    const encoder = spawn('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', W + 'x' + H, '-framerate', String(fps), '-i', 'pipe:0', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-c:v', 'libx264', '-threads', '4', '-preset', 'veryfast', '-crf', '17', '-movflags', '+faststart', path.join(__dirname, 'MS-V01.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const finish = once(encoder, 'exit');
    for (let i = 0; i < N; i++) {
        frame(i);
        if (!encoder.stdin.write(surface.data()))
            await once(encoder.stdin, 'drain');
        if (i % 90 === 0)
            console.log('Frame', i, '/', N);
    }
    encoder.stdin.end();
    const [code] = await finish;
    if (code)
        throw Error('Encoder status ' + code);
}
main().catch(e => { console.error(e.message); process.exit(1); });
