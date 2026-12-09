// 網站節日外觀產生器：每個節日一組配色＋背景粒子＋右上角場景（含 SVG 動畫）＋導覽列下飾條＋頁尾場景
// 用法：node tools/seasons.mjs src/seasons src/seasons/seasons.json；每個節日一個 <id>.css（只有當天那個會被載入），json 是日期表，build.mjs 把它寫進 head 小程式判斷今天套哪一個（聖誕的 CSS 在 style.css，不在這裡產）
// 2026-12-09 使用者裁決：網站跟圖卡一起依節日換風格；跨年 v1 被否決「太幼稚」，一律走成熟質感、不用卡通道具
import fs from 'node:fs';

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f1 = (n) => (+n).toFixed(1);
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/"/g, "'"))}")`;
const svg = (w, h, body, extra = '') => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'${extra}>${body}</svg>`;
const BLUR = (id, d) => `<filter id='${id}' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='${d}'/></filter>`;

// ---------- 粒子圖塊 ----------
const P = {
  dot: (x, y, r, c, o) => `<circle cx='${f1(x)}' cy='${f1(y)}' r='${f1(r)}' fill='${c}' opacity='${o}'/>`,
  petal: (x, y, r, c, o, a) => `<ellipse cx='${f1(x)}' cy='${f1(y)}' rx='${f1(r * 1.6)}' ry='${f1(r)}' fill='${c}' opacity='${o}' transform='rotate(${a} ${f1(x)} ${f1(y)})'/>`,
  spark: (x, y, r, c, o) => `<path d='M${f1(x)} ${f1(y - r)}Q${f1(x + r * .15)} ${f1(y - r * .15)} ${f1(x + r)} ${f1(y)}Q${f1(x + r * .15)} ${f1(y + r * .15)} ${f1(x)} ${f1(y + r)}Q${f1(x - r * .15)} ${f1(y + r * .15)} ${f1(x - r)} ${f1(y)}Q${f1(x - r * .15)} ${f1(y - r * .15)} ${f1(x)} ${f1(y - r)}Z' fill='${c}' opacity='${o}'/>`,
  floret: (x, y, r, c, o) => [0, 1, 2, 3].map((i) => `<circle cx='${f1(x + Math.cos(i * 1.57) * r * .7)}' cy='${f1(y + Math.sin(i * 1.57) * r * .7)}' r='${f1(r * .6)}' fill='${c}' opacity='${o}'/>`).join(''),
};
function tile(seed, size, n, kinds, cols, op, rMin, rMax) {
  const g = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const k = kinds[Math.floor(g() * kinds.length)], c = cols[Math.floor(g() * cols.length)], r = rMin + g() * (rMax - rMin);
    s += P[k](g() * size, g() * size, r, c, f1(op * (.5 + g() * .5)), Math.floor(g() * 180));
  }
  return svg(size, size, s);
}

// ---------- 場景元件 ----------
function willow(seed, cx, cy, r, c, begin) {
  const g = rng(seed); let s = '';
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + g() * .15, len = r * (.8 + g() * .3);
    for (let k = 4; k <= 14; k += 2) { const t = k / 14; s += `<circle cx='${f1(cx + Math.cos(a) * len * t)}' cy='${f1(cy + Math.sin(a) * len * t + .5 * r * t * t)}' r='${f1(2 * (1 - t * .6))}' fill='${c}' opacity='${f1(1 - t * .7)}'/>`; }
  }
  return `<g opacity='0'><animate attributeName='opacity' values='0;1;.8;0;0' keyTimes='0;.08;.4;.75;1' dur='6s' begin='${begin}s' repeatCount='indefinite'/><g transform-origin='${cx} ${cy}'>${s}<animateTransform attributeName='transform' type='scale' values='.6;1;1.04' keyTimes='0;.3;1' dur='6s' begin='${begin}s' repeatCount='indefinite'/></g></g>`;
}
function lanternRed(x, y, s, sway) {
  const body = `<line x1='0' y1='-60' x2='0' y2='-34' stroke='#C9A24A' stroke-width='1.5'/><rect x='-14' y='-36' width='28' height='7' rx='2' fill='#C9A24A'/>
<ellipse cx='0' cy='0' rx='34' ry='30' fill='#C2272D'/><ellipse cx='0' cy='0' rx='34' ry='30' fill='url(#lg)'/>
<path d='M-22 -22 Q-30 0 -22 22 M-10 -29 Q-14 0 -10 29 M10 -29 Q14 0 10 29 M22 -22 Q30 0 22 22' stroke='#8C1218' stroke-width='1.2' fill='none' opacity='.6'/>
<rect x='-14' y='28' width='28' height='7' rx='2' fill='#C9A24A'/><path d='M-6 35 L-8 70 M0 35 L0 74 M6 35 L8 70' stroke='#E0B84E' stroke-width='1.6'/>
<circle cx='0' cy='0' r='46' fill='#FF8A3C' opacity='.25' filter='url(#b8)'/>`;
  return `<g transform='translate(${x} ${y}) scale(${s})'><g>${body}<animateTransform attributeName='transform' type='rotate' values='-${sway};${sway};-${sway}' dur='${4 + s}s' repeatCount='indefinite'/></g></g>`;
}
function skyLantern(x, y, s, dur, begin) {
  return `<g transform='translate(${x} ${y}) scale(${s})'><g><circle cx='0' cy='4' r='34' fill='#FFB347' opacity='.35' filter='url(#b8)'/><path d='M-16 -22 L16 -22 L20 18 L-20 18Z' fill='#F7A23B'/><path d='M-16 -22 L16 -22 L20 18 L-20 18Z' fill='url(#lg2)'/><ellipse cx='0' cy='18' rx='20' ry='3' fill='#7A3A10' opacity='.5'/>
<animateTransform attributeName='transform' type='translate' values='0 40;6 -10;0 -60' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/><animate attributeName='opacity' values='0;1;1;0' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/></g></g>`;
}
function rose(x, y, s, c, dark) {
  let p = '';
  for (let i = 0; i < 5; i++) { const r = 26 - i * 4.5, a = i * 47; p += `<path d='M${-r} 0 C${-r} ${-r * 1.1} ${r} ${-r * 1.1} ${r} 0 C${r * .8} ${r * .9} ${-r * .8} ${r * .9} ${-r} 0Z' fill='${i % 2 ? c : dark}' opacity='.92' transform='rotate(${a})'/>`; }
  return `<g transform='translate(${x} ${y}) scale(${s})'>${p}<circle r='5' fill='${dark}'/></g>`;
}
function leaf(x, y, s, a, c) { return `<path d='M0 0 C10 -14 34 -14 46 0 C34 14 10 14 0 0Z' fill='${c}' transform='translate(${x} ${y}) rotate(${a}) scale(${s})'/>`; }
function carnation(x, y, s, c, dark) {
  let p = ''; const g = rng(Math.floor(x * 7 + y));
  for (let i = 0; i < 14; i++) { const a = -150 + i * 22 + g() * 8, r = 20 + g() * 8; p += `<path d='M0 0 L${f1(Math.cos(a * Math.PI / 180) * r)} ${f1(Math.sin(a * Math.PI / 180) * r)} l${f1(4 - g() * 8)} ${f1(-4 + g() * 3)} Z' fill='${i % 3 ? c : dark}' stroke='${c}' stroke-width='5' stroke-linejoin='round' opacity='.95'/>`; }
  return `<g transform='translate(${x} ${y}) scale(${s})'><path d='M0 8 L0 120' stroke='#4E7A4A' stroke-width='3'/>${p}<path d='M-8 4 Q0 18 8 4' fill='#5E8A52'/></g>`;
}
function kite(x, y, s, c1, c2, sway) {
  let tail = 'M0 46'; for (let i = 1; i <= 10; i++) tail += ` Q${i % 2 ? 14 : -14} ${46 + i * 16 - 8} 0 ${46 + i * 16}`;
  return `<g transform='translate(${x} ${y}) scale(${s})'><g><path d='M0 -46 L30 0 L0 46 L-30 0Z' fill='${c1}'/><path d='M0 -46 L30 0 L0 0Z' fill='${c2}'/><path d='M0 0 L-30 0 L0 46Z' fill='${c2}' opacity='.7'/><path d='M0 -46 V46 M-30 0 H30' stroke='#fff' stroke-width='1.2' opacity='.6'/>
<path d='${tail}' stroke='${c1}' stroke-width='2' fill='none'/><path d='M0 0 L-160 260' stroke='#8A8A8A' stroke-width='.8' opacity='.6'/>
<animateTransform attributeName='transform' type='rotate' values='-${sway};${sway};-${sway}' dur='5s' repeatCount='indefinite'/></g></g>`;
}
function bat(x, y, s, dur, begin, c) {
  return `<g transform='translate(${x} ${y}) scale(${s})'><g><path d='M0 0 C-6 -6 -14 -8 -22 -4 C-30 -10 -40 -8 -46 -2 C-38 -2 -34 2 -32 8 C-26 2 -18 4 -14 8 C-10 4 -4 4 0 6 C4 4 10 4 14 8 C18 4 26 2 32 8 C34 2 38 -2 46 -2 C40 -8 30 -10 22 -4 C14 -8 6 -6 0 0Z' fill='${c}'>
<animate attributeName='d' values='M0 0 C-6 -6 -14 -8 -22 -4 C-30 -10 -40 -8 -46 -2 C-38 -2 -34 2 -32 8 C-26 2 -18 4 -14 8 C-10 4 -4 4 0 6 C4 4 10 4 14 8 C18 4 26 2 32 8 C34 2 38 -2 46 -2 C40 -8 30 -10 22 -4 C14 -8 6 -6 0 0Z;M0 0 C-6 -2 -14 4 -22 10 C-30 8 -40 14 -46 20 C-38 14 -34 10 -32 14 C-26 8 -18 8 -14 10 C-10 6 -4 4 0 6 C4 4 10 6 14 10 C18 8 26 8 32 14 C34 10 38 14 46 20 C40 14 30 8 22 10 C14 4 6 -2 0 0Z;M0 0 C-6 -6 -14 -8 -22 -4 C-30 -10 -40 -8 -46 -2 C-38 -2 -34 2 -32 8 C-26 2 -18 4 -14 8 C-10 4 -4 4 0 6 C4 4 10 4 14 8 C18 4 26 2 32 8 C34 2 38 -2 46 -2 C40 -8 30 -10 22 -4 C14 -8 6 -6 0 0Z' dur='.5s' repeatCount='indefinite'/></path>
<animateTransform attributeName='transform' type='translate' values='0 0;-120 30;-240 -10' dur='${dur}s' begin='${begin}s' repeatCount='indefinite'/></g></g>`;
}
function pumpkin(x, y, s) {
  return `<g transform='translate(${x} ${y}) scale(${s})'><circle r='40' fill='#FF8A1C' opacity='.35' filter='url(#b8)'/><ellipse cx='-14' cy='0' rx='18' ry='24' fill='#C2560E'/><ellipse cx='14' cy='0' rx='18' ry='24' fill='#C2560E'/><ellipse cx='0' cy='0' rx='18' ry='26' fill='#D9691A'/>
<path d='M-2 -24 Q0 -36 8 -38' stroke='#3E4A22' stroke-width='4' fill='none'/><path d='M-14 -4 L-8 -10 L-4 -2Z M14 -4 L8 -10 L4 -2Z' fill='#FFD27A'/><path d='M-14 8 Q0 18 14 8 Q8 12 4 10 L2 14 L-2 10 Q-8 12 -14 8Z' fill='#FFD27A'/>
<animate attributeName='opacity' values='1;.85;1;.92;1' dur='2.6s' repeatCount='indefinite'/></g>`;
}
function moonDisk(cx, cy, r, c1, c2, glow) {
  let cr = ''; const g = rng(cx + cy);
  for (let i = 0; i < 7; i++) { const a = g() * 6.28, d = g() * r * .7; cr += `<circle cx='${f1(cx + Math.cos(a) * d)}' cy='${f1(cy + Math.sin(a) * d)}' r='${f1(r * (.05 + g() * .1))}' fill='${c2}' opacity='.35'/>`; }
  return `<circle cx='${cx}' cy='${cy}' r='${r * 1.7}' fill='${glow}' opacity='.35' filter='url(#b30)'><animate attributeName='opacity' values='.25;.42;.25' dur='6s' repeatCount='indefinite'/></circle><circle cx='${cx}' cy='${cy}' r='${r}' fill='${c1}'/>${cr}`;
}
function cloud(x, y, s, c, o, dur) {
  return `<g transform='translate(${x} ${y}) scale(${s})' opacity='${o}'><g><path d='M0 20 Q10 0 34 6 Q46 -14 72 -2 Q96 -6 104 14 Q124 16 122 30 L0 30Z' fill='${c}'/><animateTransform attributeName='transform' type='translate' values='0 0;-40 0;0 0' dur='${dur}s' repeatCount='indefinite'/></g></g>`;
}
function milkyWay(seed, w, h) {
  const g = rng(seed); let s = `<path d='M${w} 0 L${w * .2} ${h} L${w * .45} ${h} L${w} ${h * .15}Z' fill='#B9A8FF' opacity='.12' filter='url(#b30)'/>`;
  for (let i = 0; i < 380; i++) { const t = g(), off = (g() - .5) * 140 * (1 - Math.abs(t - .5)); const x = w - t * w * .7 + off, y = t * h + off * .4; s += `<circle cx='${f1(x)}' cy='${f1(y)}' r='${f1(.4 + g() * 1.3)}' fill='${g() > .8 ? '#FFE9B8' : '#E6E0FF'}' opacity='${f1(.3 + g() * .7)}'/>`; }
  s += `<circle cx='${w * .7}' cy='${h * .2}' r='4' fill='#fff'><animate attributeName='opacity' values='1;.4;1' dur='3s' repeatCount='indefinite'/></circle><circle cx='${w * .78}' cy='${h * .2}' r='16' fill='#E6E0FF' opacity='.4' filter='url(#b8)'/>`;
  s += `<circle cx='${w * .28}' cy='${h * .72}' r='4' fill='#fff'><animate attributeName='opacity' values='.4;1;.4' dur='3s' repeatCount='indefinite'/></circle><circle cx='${w * .28}' cy='${h * .72}' r='16' fill='#FFE9B8' opacity='.4' filter='url(#b8)'/>`;
  return s;
}
function magpie(x, y, s, a) { return `<path d='M0 0 C8 -8 20 -10 30 -6 L44 -14 L38 -4 C46 0 52 6 54 12 C42 8 30 8 20 10 C12 8 4 6 0 0Z' fill='#1B1636' transform='translate(${x} ${y}) rotate(${a}) scale(${s})'/>`; }
function osmanthus(x, y, s, a) {
  let b = `<path d='M0 0 Q60 20 140 10 Q190 0 230 26' stroke='#5A4126' stroke-width='5' fill='none'/>`; const g = rng(x + y);
  for (let i = 0; i < 9; i++) { const t = i / 9, lx = t * 220, ly = 12 + Math.sin(t * 4) * 8; b += leaf(lx, ly, .9, (i % 2 ? -40 : 40) + g() * 20, i % 2 ? '#2F5D3A' : '#3E7048'); for (let k = 0; k < 4; k++) b += P.floret(lx + g() * 20 - 10, ly + g() * 20 - 4, 3.2, '#F2B33D', '.95'); }
  return `<g transform='translate(${x} ${y}) rotate(${a}) scale(${s})'>${b}</g>`;
}
function plum(x, y, s, a) {
  let b = `<path d='M0 0 Q50 -10 90 20 Q130 50 200 40 M90 20 Q110 -20 150 -30' stroke='#3A2418' stroke-width='5' fill='none' stroke-linecap='round'/>`; const g = rng(x * 3 + y);
  for (const [px, py] of [[40, -4], [86, 18], [120, 40], [170, 42], [196, 40], [110, -12], [140, -26], [62, 2]]) b += [0, 1, 2, 3, 4].map((i) => `<circle cx='${f1(px + Math.cos(i * 1.256) * 6)}' cy='${f1(py + Math.sin(i * 1.256) * 6)}' r='5' fill='${g() > .5 ? '#F6C1C7' : '#E88A97'}'/>`).join('') + `<circle cx='${px}' cy='${py}' r='2.4' fill='#C9A24A'/>`;
  return `<g transform='translate(${x} ${y}) rotate(${a}) scale(${s})'>${b}</g>`;
}
function bamboo(x, y, s, a) {
  let b = `<path d='M0 0 Q80 30 200 20' stroke='#2E4A2E' stroke-width='3' fill='none'/>`;
  for (let i = 0; i < 7; i++) b += `<path d='M0 0 C14 -6 60 -4 90 4 C60 8 14 8 0 0Z' fill='${i % 2 ? '#3D6B42' : '#2E5636'}' transform='translate(${30 + i * 26} ${14 + (i % 3) * 3}) rotate(${20 + i * 9})'/>`;
  return `<g transform='translate(${x} ${y}) rotate(${a}) scale(${s})'><g>${b}<animateTransform attributeName='transform' type='rotate' values='-2;2;-2' dur='6s' repeatCount='indefinite'/></g></g>`;
}
function dragonBoat(x, y, s, c, dur) {
  let rowers = ''; for (let i = 0; i < 9; i++) rowers += `<circle cx='${-80 + i * 20}' cy='-16' r='5' fill='${c}'/><path d='M${-80 + i * 20} -12 L${-92 + i * 20} 12' stroke='${c}' stroke-width='2.4'><animate attributeName='d' values='M${-80 + i * 20} -12 L${-92 + i * 20} 12;M${-80 + i * 20} -12 L${-70 + i * 20} 12;M${-80 + i * 20} -12 L${-92 + i * 20} 12' dur='1.1s' repeatCount='indefinite'/></path>`;
  return `<g transform='translate(${x} ${y}) scale(${s})'><g><path d='M-120 0 Q0 14 110 0 L126 -20 Q130 -34 118 -30 L110 -12 Q0 2 -110 -8 L-124 -14Z' fill='${c}'/>${rowers}<animateTransform attributeName='transform' type='translate' values='0 0;-30 0;0 0' dur='${dur}s' repeatCount='indefinite'/></g></g>`;
}
function skyline(seed, w, h, col, win, n = .86) {
  const g = rng(seed); let s = ''; let x = 0;
  while (x < w) { const bw = 18 + g() * 28, bh = h * (.3 + g() * .6); s += `<rect x='${f1(x)}' y='${f1(h - bh)}' width='${f1(bw)}' height='${f1(bh)}' fill='${col}'/>`; for (let wy = h - bh + 6; wy < h - 4; wy += 9) for (let wx = x + 4; wx < x + bw - 5; wx += 7) if (g() > n) s += `<rect x='${f1(wx)}' y='${f1(wy)}' width='3' height='4' fill='${win}'/>`; x += bw + 2; }
  return s;
}
function waves(w, h, c, o) { let d = `M0 ${h}`; for (let x = 0; x <= w; x += 30) d += ` Q${x + 15} ${h - 14} ${x + 30} ${h - 4}`; return `<path d='${d} L${w} ${h + 20} L0 ${h + 20}Z' fill='${c}' opacity='${o}'/>`; }
function seigaiha(w, h, c) { let s = ''; for (let y = 0; y < h + 10; y += 10) for (let x = (y / 10) % 2 ? 10 : 0; x < w + 20; x += 20) for (const r of [10, 6.5, 3]) s += `<path d='M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y}' stroke='${c}' stroke-width='1' fill='none'/>`; return s; }

const DEFS = `<defs>${BLUR('b8', 8)}${BLUR('b30', 30)}${BLUR('b3', 3)}<radialGradient id='lg' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#FF8A6A' stop-opacity='.7'/><stop offset='1' stop-color='#5A0A10' stop-opacity='.6'/></radialGradient><linearGradient id='lg2' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#FFE2A8' stop-opacity='.7'/><stop offset='1' stop-color='#C25A10' stop-opacity='.5'/></linearGradient></defs>`;
const scene = (w, h, body) => svg(w, h, DEFS + body);

// ---------- 各節日 ----------
// light/dark：網站 CSS 變數；drift：粒子飄動方向（down／up／side／none）；corner：右上角場景；foot：頁尾場景（420 寬的可重複條）；navLine：導覽列下緣顏色
const S = [];
S.push({ id: 'new-year', name: '跨年', from: ['2026-12-27', '2027-12-27'], to: ['2027-01-03', '2028-01-02'],
  light: { bg: '#f6f4ee', card: '#fcfaf4', accent: '#23306e', line: '#e3dcc6', onAcc: '#fff' },
  dark: { bg: '#080b1e', fg: '#f3eee2', mute: '#b3b3cc', accent: '#f0cd78', line: '#232a52', card: '#121733', code: '#060818', onAcc: '#080b1e' },
  tiles: [tile(1, 420, 16, ['spark', 'dot'], ['#C9A24A', '#E8A87C'], .55, 2, 6), tile(2, 420, 22, ['spark', 'dot'], ['#F3D58A', '#FFF4D6', '#E8A87C'], .8, 1.5, 6)], drift: 'none',
  corner: scene(560, 420, willow(1, 380, 150, 130, '#F3D58A', 0) + willow(2, 170, 110, 90, '#E8A87C', 2) + willow(3, 470, 300, 80, '#C9D8FF', 4) + willow(4, 280, 260, 70, '#F3D58A', 3)),
  navLine: '#C9A24A', foot: svg(420, 96, skyline(9, 420, 96, '#1b2350', '#FFD9A0')) });
S.push({ id: 'cny', name: '春節', from: ['2027-01-30'], to: ['2027-02-12'],
  light: { bg: '#f8f1e7', card: '#fdf8f0', accent: '#a3161f', line: '#ead8c0', onAcc: '#fff' },
  dark: { bg: '#1a0607', fg: '#f6ece0', mute: '#d1b8a8', accent: '#f2c45a', line: '#3e1a16', card: '#2a0d0c', code: '#120404', onAcc: '#1a0607' },
  tiles: [tile(3, 420, 18, ['petal', 'dot'], ['#E88A97', '#C9A24A', '#F6C1C7'], .6, 2, 5), tile(4, 420, 20, ['petal', 'dot'], ['#F6C1C7', '#E0B84E', '#E88A97'], .75, 2, 5)], drift: 'down',
  corner: scene(560, 420, lanternRed(470, 90, 1.25, 4) + lanternRed(360, 60, .95, 5) + lanternRed(250, 100, .75, 3) + plum(120, 300, 1.4, -15) + `<path d='M60 380 q20 -20 40 0 q20 -20 40 0 q14 -14 30 0' stroke='#C9A24A' stroke-width='2' fill='none' opacity='.7'/>`),
  navLine: '#C9A24A', foot: svg(420, 96, `<rect width='420' height='96' fill='#8C1218' opacity='.0'/>` + Array.from({ length: 7 }, (_, i) => `<g transform='translate(${30 + i * 60} 56)'><circle r='22' fill='none' stroke='#C9A24A' stroke-width='1.5'/><path d='M-22 0 Q0 -22 22 0 Q0 22 -22 0Z M0 -22 Q22 0 0 22 Q-22 0 0 -22Z' fill='none' stroke='#C2272D' stroke-width='1.5'/></g>`).join('')) });
S.push({ id: 'valentine', name: '情人節', from: ['2027-02-13'], to: ['2027-02-15'],
  light: { bg: '#faf1f1', card: '#fffafa', accent: '#8c1c3c', line: '#efd9dc', onAcc: '#fff' },
  dark: { bg: '#1a070e', fg: '#f7e9ec', mute: '#d4b2bb', accent: '#f29bb0', line: '#3e1824', card: '#2a0d17', code: '#12040a', onAcc: '#1a070e' },
  tiles: [tile(5, 420, 18, ['petal'], ['#D6436A', '#F29BB0', '#B21E46'], .55, 3, 6), tile(6, 420, 18, ['petal', 'dot'], ['#F29BB0', '#FFD1DC', '#D6436A'], .7, 3, 6)], drift: 'down',
  corner: scene(560, 420, `<circle cx='420' cy='120' r='120' fill='#F29BB0' opacity='.25' filter='url(#b30)'/>` + [[420, 120, 1.5], [360, 190, 1.1], [480, 220, 1], [300, 110, .8]].map(([x, y, s], i) => leaf(x - 30, y + 30, 1, 140 + i * 30, '#3E6B45') + rose(x, y, s, i % 2 ? '#C2185B' : '#D6436A', '#7A0E2E')).join('')),
  navLine: '#D6436A', foot: svg(420, 96, `<path d='M0 70 Q105 40 210 70 T420 70' stroke='#7A9A6A' stroke-width='2' fill='none'/>` + [60, 170, 290, 390].map((x, i) => rose(x, 66 - (i % 2) * 10, .5, '#C2185B', '#7A0E2E') + leaf(x + 10, 72, .5, 30, '#4E7A4A')).join('')) });
S.push({ id: 'lantern', name: '元宵', from: ['2027-02-18'], to: ['2027-02-21'],
  light: { bg: '#f7f2ea', card: '#fcf9f3', accent: '#8a4210', line: '#e8dac4', onAcc: '#fff' },
  dark: { bg: '#0a0c22', fg: '#f4ece0', mute: '#c2b8a6', accent: '#ffb35c', line: '#262646', card: '#14163a', code: '#06071a', onAcc: '#0a0c22' },
  tiles: [tile(7, 420, 18, ['dot'], ['#F7A23B', '#FFD27A'], .55, 1.5, 3.5), tile(8, 420, 24, ['dot'], ['#FFB347', '#FFD27A', '#FFF1C9'], .75, 1.2, 3.5)], drift: 'up',
  corner: scene(560, 420, moonDisk(440, 110, 70, '#FFF3CF', '#E8D49A', '#FFE7A8') + [[340, 300, .9, 14, 0], [250, 340, .7, 18, 3], [420, 330, .6, 16, 6], [160, 300, .55, 20, 9], [480, 380, .8, 15, 11]].map(([x, y, s, d, b]) => skyLantern(x, y, s, d, b)).join('')),
  navLine: '#E09A3C', foot: svg(420, 96, waves(420, 60, '#2B3A6A', '.5') + Array.from({ length: 12 }, (_, i) => `<rect x='${20 + i * 34}' y='${72 + (i % 3) * 7}' width='${12 + (i % 4) * 6}' height='2' rx='1' fill='#FFB347' opacity='.55'/>`).join('')) });
S.push({ id: 'children', name: '兒童節', from: ['2027-03-31'], to: ['2027-04-04'],
  light: { bg: '#f1f6f7', card: '#fbfdfd', accent: '#13557a', line: '#d6e4e8', onAcc: '#fff' },
  dark: { bg: '#0c1a24', fg: '#eef4f4', mute: '#a9bec6', accent: '#8fd3e8', line: '#203845', card: '#132733', code: '#08131a', onAcc: '#0c1a24' },
  tiles: [tile(9, 420, 18, ['petal'], ['#F6C1C7', '#FFFFFF', '#F3D5DA'], .7, 3, 6), tile(10, 420, 16, ['petal'], ['#F6C1C7', '#FFE6EA'], .65, 3, 6)], drift: 'side',
  corner: scene(560, 420, `<circle cx='470' cy='80' r='90' fill='#FFE3A8' opacity='.4' filter='url(#b30)'/>` + kite(420, 90, 1.1, '#E0574F', '#F2A14A', 6) + kite(280, 150, .8, '#2B8DB0', '#7BC6D9', 8) + kite(500, 230, .6, '#4E9A6A', '#A8D69A', 7) + cloud(150, 60, 1.3, '#FFFFFF', .7, 30)),
  navLine: '#7BC6D9', foot: svg(420, 96, `<path d='M0 70 Q100 40 210 66 T420 62 V96 H0Z' fill='#9CC98A' opacity='.75'/><path d='M0 82 Q120 62 240 80 T420 76 V96 H0Z' fill='#6FAA62' opacity='.85'/>` + [40, 110, 200, 290, 370].map((x, i) => `<circle cx='${x}' cy='${78 - (i % 2) * 6}' r='4' fill='${['#F6C1C7', '#FFFFFF', '#F2D04A'][i % 3]}'/>`).join('')) });
S.push({ id: 'mother', name: '母親節', from: ['2027-05-06'], to: ['2027-05-09'],
  light: { bg: '#faf3f0', card: '#fffbf9', accent: '#9a2848', line: '#efdcd6', onAcc: '#fff' },
  dark: { bg: '#1c0d12', fg: '#f7ebe8', mute: '#d2b8b8', accent: '#f6a7b8', line: '#3e2228', card: '#2b141b', code: '#13070b', onAcc: '#1c0d12' },
  tiles: [tile(11, 420, 16, ['petal'], ['#E46A86', '#F6B7C4', '#FFFFFF'], .55, 3, 6), tile(12, 420, 16, ['petal', 'dot'], ['#F6B7C4', '#E46A86'], .6, 2.5, 6)], drift: 'down',
  corner: scene(560, 420, `<circle cx='430' cy='130' r='130' fill='#F6B7C4' opacity='.25' filter='url(#b30)'/>` + [[440, 120, 1.3, '#E04A6E', '#9A1E3C'], [360, 170, 1, '#F6B7C4', '#D0607C'], [500, 210, .9, '#FFFFFF', '#E8C6CE'], [300, 100, .8, '#E04A6E', '#9A1E3C']].map(([x, y, s, c, d]) => carnation(x, y, s, c, d)).join('') + leaf(380, 260, 1.4, 150, '#5E8A52') + leaf(470, 280, 1.2, 120, '#4E7A4A')),
  navLine: '#E46A86', foot: svg(420, 96, [50, 150, 250, 350].map((x, i) => carnation(x, 50, .42, i % 2 ? '#F6B7C4' : '#E04A6E', '#9A1E3C')).join('')) });
S.push({ id: 'dragon', name: '端午', from: ['2027-06-05'], to: ['2027-06-10'],
  light: { bg: '#f2f4ef', card: '#fbfcf8', accent: '#1e5a4a', line: '#d9e0d2', onAcc: '#fff' },
  dark: { bg: '#0a1614', fg: '#eef3ee', mute: '#a8bcb4', accent: '#7fd1b4', line: '#1e3530', card: '#112420', code: '#060e0c', onAcc: '#0a1614' },
  tiles: [tile(13, 420, 14, ['petal'], ['#5E8A52', '#3D6B42', '#9CC98A'], .45, 3, 7), tile(14, 420, 14, ['dot'], ['#D9E6DC', '#FFFFFF'], .5, 1, 2.5)], drift: 'side',
  corner: scene(560, 420, `<path d='M0 320 Q120 200 240 300 Q330 220 420 280 Q500 230 560 270 V420 H0Z' fill='#4A6A5E' opacity='.35'/><path d='M0 360 Q150 280 300 350 Q420 300 560 340 V420 H0Z' fill='#2E4A40' opacity='.45'/>` + `<circle cx='440' cy='90' r='50' fill='#F2B33D' opacity='.5' filter='url(#b30)'/><circle cx='440' cy='90' r='32' fill='#F7D27A' opacity='.85'/>` + bamboo(560, 20, 1.3, 160) + bamboo(560, 120, 1, 170)),
  navLine: '#2E7A62', foot: svg(420, 96, `<g opacity='.5'>${seigaiha(420, 96, '#2E7A62')}</g>` + dragonBoat(210, 66, .9, '#1B2F2A', 8)) });
S.push({ id: 'qixi', name: '七夕', from: ['2027-08-05'], to: ['2027-08-09'],
  light: { bg: '#f3f1f8', card: '#fcfbfe', accent: '#4a2f8a', line: '#e0dbee', onAcc: '#fff' },
  dark: { bg: '#0b0920', fg: '#efedf8', mute: '#b8b2d6', accent: '#c6b4ff', line: '#26214a', card: '#151231', code: '#060514', onAcc: '#0b0920' },
  tiles: [tile(15, 420, 26, ['dot', 'spark'], ['#B9A8FF', '#E6E0FF', '#FFE9B8'], .55, 1, 4), tile(16, 420, 30, ['dot', 'spark'], ['#E6E0FF', '#FFFFFF', '#FFE9B8'], .85, 1, 4)], drift: 'none',
  corner: scene(560, 420, milkyWay(17, 560, 420) + [[230, 230, .5, -10], [270, 210, .45, 5], [310, 196, .5, -5], [350, 186, .45, 10], [390, 176, .5, -8]].map(([x, y, s, a]) => magpie(x, y, s, a)).join('')),
  navLine: '#8A78E0', foot: svg(420, 96, `<path d='M0 70 L60 40 L120 64 L190 30 L260 60 L330 36 L420 66 V96 H0Z' fill='#1E1A3E'/><path d='M0 84 L80 62 L170 80 L250 58 L340 78 L420 64 V96 H0Z' fill='#12102A'/>`) });
S.push({ id: 'moon', name: '中秋', from: ['2027-09-10'], to: ['2027-09-16'],
  light: { bg: '#f6f2e8', card: '#fcfaf3', accent: '#7a4a10', line: '#e6dcc6', onAcc: '#fff' },
  dark: { bg: '#0a0f24', fg: '#f4efe2', mute: '#bdb7a4', accent: '#f2c25a', line: '#242a4a', card: '#131a36', code: '#060918', onAcc: '#0a0f24' },
  tiles: [tile(18, 420, 18, ['floret'], ['#F2B33D', '#E8A020'], .6, 2.5, 4), tile(19, 420, 18, ['floret', 'dot'], ['#F7D27A', '#F2B33D', '#FFF1C9'], .75, 2, 4)], drift: 'down',
  corner: scene(560, 420, moonDisk(400, 150, 110, '#FFF4D2', '#E6D2A0', '#FFE7A8') + `<g opacity='.22' fill='#B89A5A'><ellipse cx='420' cy='170' rx='18' ry='12'/><ellipse cx='408' cy='150' rx='4' ry='14' transform='rotate(-15 408 150)'/><ellipse cx='416' cy='148' rx='4' ry='14' transform='rotate(8 416 148)'/></g>` + cloud(250, 200, 1.4, '#C9CFE6', .5, 40) + cloud(380, 270, 1.1, '#AEB6D6', .45, 34) + osmanthus(560, 330, 1.2, 200)),
  navLine: '#D9A53A', foot: svg(420, 96, `<path d='M0 60 L80 60 L100 46 L180 46 L200 60 L420 60 V96 H0Z' fill='#1B2142'/><path d='M90 46 Q140 30 190 46' stroke='#1B2142' stroke-width='6' fill='none'/>` + [60, 230, 340].map((x) => `<g transform='translate(${x} 70)'><ellipse rx='9' ry='12' fill='#E0402E'/><circle r='18' fill='#FF8A3C' opacity='.3'/></g>`).join('')) });
S.push({ id: 'halloween', name: '萬聖節', from: ['2027-10-27'], to: ['2027-11-01'],
  light: { bg: '#f4f1f4', card: '#fcfbfc', accent: '#9a3d06', line: '#e2dbe2', onAcc: '#fff' },
  dark: { bg: '#100a18', fg: '#f2ecf2', mute: '#bdb0c4', accent: '#ff9a3c', line: '#2c2238', card: '#1b1426', code: '#08050d', onAcc: '#100a18' },
  tiles: [tile(20, 420, 12, ['dot'], ['#B47AE0', '#FF9A3C'], .4, 1.5, 3), tile(21, 420, 14, ['dot'], ['#FF9A3C', '#C9A0F0'], .6, 1.5, 3)], drift: 'up',
  corner: scene(560, 420, moonDisk(420, 120, 80, '#F7B267', '#D98A40', '#FF9A3C') + `<path d='M560 0 Q500 60 470 160 M500 70 Q460 80 440 60 M480 120 Q440 140 420 120 M520 40 Q540 80 520 120' stroke='#1A1022' stroke-width='6' fill='none' stroke-linecap='round'/>` + [[330, 160, .7, 9, 0], [260, 220, .5, 11, 2], [400, 250, .6, 10, 5], [200, 140, .45, 12, 7]].map(([x, y, s, d, b]) => bat(x, y, s, d, b, '#1A1022')).join('') + `<g stroke='#6A5A7A' stroke-width='1' fill='none' opacity='.6'>${[30, 60, 90, 120].map((r) => `<path d='M560 0 m-${r} 0 a${r} ${r} 0 0 0 ${r} ${r}'/>`).join('')}<path d='M560 0 L440 0 M560 0 L470 80 M560 0 L560 120 M560 0 L520 110'/></g>`),
  navLine: '#B4561C', foot: svg(420, 96, `<path d='M0 96 V60 L30 60 L40 30 L50 60 L120 60 L120 40 L140 20 L160 40 L160 60 L260 60 L270 34 L280 60 L420 60 V96Z' fill='#1A1022'/>` + pumpkin(80, 76, .45) + pumpkin(220, 80, .55) + pumpkin(350, 78, .4)) });

// ---------- 對比檢查 ----------
const L = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
let bad = [];
for (const s of S) {
  const l = s.light, d = s.dark;
  for (const [n, a, b] of [['light accent/bg', l.accent, l.bg], ['light accent/card', l.accent, l.card], ['light onAcc', l.onAcc, l.accent], ['dark accent/bg', d.accent, d.bg], ['dark accent/card', d.accent, d.card], ['dark fg/card', d.fg, d.card], ['dark mute/card', d.mute, d.card], ['dark mute/bg', d.mute, d.bg], ['dark onAcc', d.onAcc, d.accent]]) if (cr(a, b) < 4.5) bad.push(`${s.id} ${n} ${cr(a, b).toFixed(2)}`);
}
// 日期表不可重疊
const ranges = S.flatMap((s) => s.from.map((f, i) => [f, s.to[i], s.id])).concat([['2026-12-09', '2026-12-26', 'xmas'], ['2027-12-09', '2027-12-26', 'xmas']]).sort();
for (let i = 1; i < ranges.length; i++) if (ranges[i][0] <= ranges[i - 1][1]) bad.push(`重疊 ${ranges[i - 1][2]} ${ranges[i][2]}`);

// ---------- 輸出 CSS ----------
const anim = { down: ['0 840px,0 520px', 50], up: ['0 -840px,0 -520px', 60], side: ['420px 840px,-260px 520px', 70], none: null };
const HEAD = `/* ---- 節日外觀（由 tools/seasons.mjs 產生，不要手改；2026-12-09 使用者裁決：網站跟圖卡一起依節日換風格）----
   head 小程式依日期表幫 <html> 加 data-season 並只載入當天這一個檔；網址 ?season=<id> 可強制預覽、?season=off 強制關。裝飾一律 pointer-events:none，減少動態時全部靜止 */\n`;
fs.mkdirSync(process.argv[2], { recursive: true }); let total = 0;
for (const s of S) {
  let css = HEAD;
  const h = `html[data-season=${s.id}]`, l = s.light, d = s.dark;
  css += `${h}{--bg:${l.bg};--card:${l.card};--accent:${l.accent};--line:${l.line};--on-acc:${l.onAcc}}\n`;
  css += `@media (prefers-color-scheme:dark){${h}{--bg:${d.bg};--fg:${d.fg};--mute:${d.mute};--accent:${d.accent};--line:${d.line};--card:${d.card};--code:${d.code};--on-acc:${d.onAcc}}}\n`;
  const a = anim[s.drift];
  css += `${h} body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:${uri(s.tiles[0])} 0 0/420px 420px${a ? `;animation:season-${s.id} ${a[1]}s linear infinite` : ''}}\n`;
  css += `@media (prefers-color-scheme:dark){${h} body::before{background:${uri(s.tiles[1])} 0 0/420px 420px,${uri(s.tiles[1])} 210px 210px/260px 260px}}\n`;
  if (a) css += `@keyframes season-${s.id}{to{background-position:${a[0]}}}\n`;
  css += `${h} body::after{content:"";position:fixed;top:56px;right:0;width:min(560px,70vw);height:min(420px,52vw);z-index:-1;pointer-events:none;opacity:.8;background:${uri(s.corner)} right top/contain no-repeat}\n`;
  css += `@media (prefers-color-scheme:dark){${h} body::after{opacity:.95}}\n`;
  css += `${h} nav.nav{border-bottom:2px solid ${s.navLine}}\n`;
  css += `${h} .card:hover{border-color:var(--accent)}\n`;
  css += `${h} footer.foot{position:relative;border-top:2px solid ${s.navLine};padding-bottom:96px}\n`;
  css += `${h} footer.foot::after{content:"";position:absolute;left:0;right:0;bottom:0;height:96px;pointer-events:none;background:${uri(s.foot)} repeat-x left bottom/420px 96px}\n`;
  css += `@media (prefers-reduced-motion:reduce){${h} body::before{animation:none}${h} body::after,${h} footer.foot::after{background-image:none}}
`;
  fs.writeFileSync(`${process.argv[2]}/${s.id}.css`, css); total += css.length;
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(ranges.map(([f, t, id]) => [f, t, id])) + '\n');
console.log(`ok ${S.length} 個節日，平均 ${(total / S.length / 1024).toFixed(0)} KB`);
if (bad.length) { console.log('問題：\n' + bad.join('\n')); process.exit(2); }
