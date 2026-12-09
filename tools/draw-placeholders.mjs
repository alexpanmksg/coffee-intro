// Draws the placeholder illustration layers for every scene as flat SVG files.
//
//   node tools/draw-placeholders.mjs
//
// Output: site/assets/scene-NN/{back,mid,front}.svg plus a few sprites.
// These stand in for the ComfyUI layers (plan: "AI illustration pipeline").
// When the generated art is approved, drop it into the same folders and update
// the src attributes in site/index.html; positions use the same coordinates.
//
// Coordinate system (matches site/css/style.css):
//   the stage is 1920 x 1080. Layers bleed 86 units above and below it so they
//   can drift vertically; back layers also bleed 192 units left and right.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'assets');

const C = {
  parchment: '#F4E9D8', cream: '#FBF5EA', sand: '#E6D3B3', straw: '#E9C77B',
  leaf: '#3E6B48', leafDark: '#2C4E35', leafMid: '#4E7A52', leafLight: '#6E9A63', sage: '#9DB88F',
  cherry: '#B5382F', cherryDark: '#8E2A24', honey: '#D9A441',
  roast: '#6B4226', roastLight: '#8A5A3A', roastDark: '#4A2E1B', espresso: '#2B1B14',
  sky: '#8FB3C4', skyLight: '#CFE0E6', mist: '#E8EEE6', steel: '#B9BDB8',
};
const SKIN = ['#8D5A3B', '#C68A5E', '#5C3A26', '#E0B48F', '#A86E47'];

const Y0 = -86, Y1 = 1167;
const VB = { back: [-192, Y0, 2304, 1253], mid: [0, Y0, 1920, 1253], front: [0, Y0, 1920, 1253] };

// ---------- helpers ----------
const r1 = (n) => Math.round(n * 10) / 10;

function rng(seed) { // mulberry32
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smooth(pts) {
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)},${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)},${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]} `;
  }
  return d;
}
const ground = (pts, fill, extra = '') =>
  `<path d="M${pts[0][0]},${Y1} L${pts[0][0]},${pts[0][1]} ${smooth(pts)}L${pts.at(-1)[0]},${Y1} Z" fill="${fill}" ${extra}/>`;

const linGrad = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</linearGradient>`;
const radGrad = (id, stops) =>
  `<radialGradient id="${id}">${stops
    .map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</radialGradient>`;

const fillAll = (kind, fill) => { const [x, y, w, h] = VB[kind]; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`; };
const circle = (cx, cy, r, fill, op = 1) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;

function svg(kind, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB[kind].join(' ')}" preserveAspectRatio="none">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`;
}
function sprite(viewBox, body, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`;
}

function cloud(x, y, s, op = 0.55) {
  return `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity="${op}">
<rect x="-150" y="-30" width="300" height="60" rx="30"/><circle cx="-50" cy="-40" r="55"/><circle cx="40" cy="-55" r="70"/></g>`;
}

function shrub(x, y, s, rnd, { berries = 0, tones = [C.leafDark, C.leaf, C.leafMid, C.leafLight] } = {}) {
  let out = `<ellipse cx="${x}" cy="${y}" rx="${80 * s}" ry="${12 * s}" fill="${C.espresso}" opacity=".15"/>`;
  const blobs = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + rnd() * Math.PI;
    const d = rnd() * 60 * s;
    blobs.push([x + Math.cos(a) * d * 1.3, y - 62 * s + Math.sin(a) * d * 0.9, s * (32 + rnd() * 22), Math.floor(i / 3)]);
  }
  for (const [bx, by, br, t] of blobs) out += circle(r1(bx), r1(by), r1(br), tones[Math.min(t, tones.length - 1)]);
  for (let i = 0; i < berries; i++) {
    const bx = x + (rnd() * 2 - 1) * 70 * s, by = y - (20 + rnd() * 80) * s;
    out += circle(r1(bx), r1(by), r1(7 * s), C.cherry) + circle(r1(bx - 2 * s), r1(by - 2 * s), r1(2.2 * s), '#fff', 0.5);
  }
  return out;
}

function leafPath(len, w) {
  return `M0,0 C${len * 0.3},${-w} ${len * 0.7},${-w} ${len},0 C${len * 0.7},${w} ${len * 0.3},${w} 0,0Z`;
}
function leaf(x, y, len, w, angle, fill, rib = true) {
  return `<g transform="translate(${x},${y}) rotate(${angle})"><path d="${leafPath(len, w)}" fill="${fill}"/>${rib ? `<path d="M6,0 L${len - 10},0" stroke="#fff" stroke-opacity=".25" stroke-width="${Math.max(2, w / 10)}" fill="none"/>` : ''}</g>`;
}

function cherryCluster(x, y, n, rnd, r = 20) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const cx = x + (rnd() * 2 - 1) * r * 1.6, cy = y + rnd() * r * 1.4;
    out += circle(r1(cx), r1(cy), r, i % 3 === 0 ? C.cherryDark : C.cherry) + circle(r1(cx - r * 0.35), r1(cy - r * 0.35), r1(r * 0.28), '#fff', 0.45);
  }
  return out;
}

// A simple standing figure. Feet at (0,0); about 370 units tall at scale 1.
// opts.arm: 'forward' (right hand out at 88,-205), 'down', 'up'.
function person({ skin = SKIN[0], top = C.honey, legs = C.espresso, hair = C.espresso, hat = null,
  apron = null, robe = false, arm = 'forward', armL = 'down', prop = '' } = {}) {
  const g = [];
  if (!robe) {
    g.push(`<rect x="-28" y="-150" width="22" height="150" rx="10" fill="${legs}"/>`,
      `<rect x="6" y="-150" width="22" height="150" rx="10" fill="${legs}"/>`);
    g.push(`<path d="M-46,-140 L-40,-270 Q0,-298 40,-270 L46,-140 Z" fill="${top}"/>`);
  } else {
    g.push(`<rect x="-22" y="-40" width="16" height="40" rx="7" fill="${skin}"/><rect x="6" y="-40" width="16" height="40" rx="7" fill="${skin}"/>`);
    g.push(`<path d="M-52,-30 L-40,-270 Q0,-298 40,-270 L52,-30 Z" fill="${top}"/>`);
    g.push(`<path d="M-30,-270 L-12,-100 L12,-100 L30,-270" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="8"/>`);
  }
  if (apron) g.push(`<path d="M-30,-245 L30,-245 L40,-100 L-40,-100 Z" fill="${apron}"/>`);
  const armsR = { forward: ['M38,-262 Q70,-232 88,-205', [88, -205]], down: ['M38,-262 Q62,-210 56,-160', [56, -160]], up: ['M38,-262 Q76,-300 82,-345', [82, -345]] };
  const armsL = { down: ['M-38,-262 Q-62,-210 -56,-160', [-56, -160]], forward: ['M-38,-262 Q-60,-230 -76,-200', [-76, -200]], staff: ['M-38,-262 Q-70,-240 -74,-215', [-74, -215]], up: ['M-38,-262 Q-70,-290 -60,-320', [-60, -320]] };
  const [dR, hR] = armsR[arm], [dL, hL] = armsL[armL];
  g.push(`<path d="${dL}" stroke="${top}" stroke-width="20" stroke-linecap="round" fill="none"/>`);
  g.push(`<path d="${dR}" stroke="${top}" stroke-width="20" stroke-linecap="round" fill="none"/>`);
  g.push(circle(hL[0], hL[1], 11, skin), circle(hR[0], hR[1], 11, skin));
  g.push(`<rect x="-9" y="-300" width="18" height="22" fill="${skin}"/>`, circle(0, -330, 36, skin));
  g.push(`<path d="M-37,-334 C-36,-372 36,-372 37,-334 C26,-352 -10,-356 -37,-334Z" fill="${hair}"/>`);
  if (hat === 'straw') g.push(`<ellipse cx="0" cy="-356" rx="66" ry="12" fill="${C.straw}"/><path d="M-32,-358 Q-30,-392 0,-394 Q30,-392 32,-358Z" fill="${C.straw}"/><rect x="-32" y="-366" width="64" height="8" fill="${C.cherry}"/>`);
  if (hat === 'wrap') g.push(`<path d="M-40,-340 C-42,-384 42,-384 40,-340 C20,-356 -20,-356 -40,-340Z" fill="${C.cream}"/>`);
  if (hat === 'cap') g.push(`<path d="M-36,-346 C-34,-378 34,-378 36,-346Z" fill="${C.leaf}"/><rect x="20" y="-352" width="34" height="8" rx="4" fill="${C.leaf}"/>`);
  g.push(prop);
  return g.join('');
}
const place = (x, y, s, inner, flip = false) =>
  `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})">${inner}</g>`;

function goat(col, dark) {
  return `<path d="M-40,-60 L-44,0 M-20,-60 L-18,0 M25,-60 L22,0 M42,-60 L46,0" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
<path d="M-60,-92 L-78,-114" stroke="${col}" stroke-width="10" stroke-linecap="round"/>
<ellipse cx="0" cy="-80" rx="64" ry="33" fill="${col}"/>
<path d="M36,-100 L60,-136 L84,-126 L60,-74Z" fill="${col}"/>
<ellipse cx="82" cy="-134" rx="26" ry="15" transform="rotate(28 82 -134)" fill="${col}"/>
<path d="M68,-142 L46,-128 L64,-132Z" fill="${dark}"/>
<path d="M72,-148 Q64,-180 44,-176" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="86" cy="-140" r="3.5" fill="${C.espresso}"/>
<path d="M98,-122 L97,-102 L89,-118Z" fill="${dark}"/>`;
}

function bean(x, y, s, rot, fill) {
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><ellipse rx="14" ry="10" fill="${fill}"/><path d="M-11,1 C-4,-4 4,5 11,-1" stroke="${C.espresso}" stroke-opacity=".45" stroke-width="2.4" fill="none"/></g>`;
}

function sack(x, y, s, rot = 0) {
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">
<path d="M-120,-70 Q-130,0 -116,70 Q0,86 116,70 Q130,0 120,-70 Q0,-86 -120,-70Z" fill="#C8A97A"/>
<path d="M-120,-70 Q0,-86 120,-70" stroke="#A9895C" stroke-width="6" fill="none"/>
<path d="M-112,-44 Q0,-58 112,-44 M-114,44 Q0,58 114,44" stroke="#B4956A" stroke-width="3" stroke-dasharray="10 8" fill="none"/>
<circle cx="0" cy="0" r="30" fill="none" stroke="${C.cherry}" stroke-width="6"/>
<ellipse cx="0" cy="0" rx="10" ry="16" fill="${C.cherry}"/><path d="M0,-14 C-5,-4 5,4 0,14" stroke="#C8A97A" stroke-width="3" fill="none"/>
<path d="M-60,-6 L-38,-6 M38,-6 L60,-6 M-60,6 L-38,6 M38,6 L60,6" stroke="${C.cherry}" stroke-width="5"/></g>`;
}

// ---------- scenes ----------
const scenes = {};

// 0 / 11: café table, cup
scenes['00'] = {
  back: svg('back', linGrad('sky', [[0, '#EDBF86'], [0.55, '#F5DCB3'], [1, C.parchment]]),
    fillAll('back', 'url(#sky)') + circle(1480, 250, 240, '#F8DFA6', 0.35) + circle(1480, 250, 140, '#FAE6B6', 0.95) +
    cloud(380, 190, 1) + cloud(1960, 120, 0.8) + cloud(1050, 330, 0.6, 0.4) +
    ground([[-192, 640], [200, 600], [600, 650], [1000, 610], [1400, 660], [1800, 620], [2112, 650]], '#E8CFA6') +
    ground([[-192, 730], [300, 695], [800, 735], [1300, 705], [1800, 740], [2112, 715]], '#DFC195')),
  mid: svg('mid', '',
    `<ellipse cx="1290" cy="1138" rx="190" ry="22" fill="${C.espresso}" opacity=".22"/>
<rect x="1262" y="790" width="56" height="350" fill="${C.roastDark}"/>
<path d="M1170,1142 L1410,1142 L1376,1108 L1204,1108Z" fill="${C.roastDark}"/>
<rect x="520" y="745" width="1500" height="38" rx="19" fill="${C.roastLight}"/>
<rect x="540" y="774" width="1460" height="26" rx="8" fill="${C.roast}"/>
<path d="M690,745 Q690,684 760,682 Q830,684 830,745Z" fill="${C.cream}"/><circle cx="760" cy="676" r="12" fill="${C.cream}"/>
<path d="M705,712 L815,712" stroke="${C.honey}" stroke-width="6"/>
<path d="M560,745 L585,660 L655,660 L680,745Z" fill="${C.cherry}"/>
${leaf(620, 662, 110, 26, -70, C.leaf)}${leaf(620, 662, 100, 24, -115, C.leafMid)}${leaf(620, 662, 90, 22, -30, C.leafLight)}${leaf(620, 662, 80, 20, -150, C.leaf)}`),
  front: svg('front', linGrad('cupShade', [[0, C.cream], [0.62, C.cream], [0.63, '#EBDDC6'], [1, '#E3D2B8']], [0, 0, 1, 0]),
    `<ellipse cx="1262" cy="768" rx="200" ry="22" fill="${C.espresso}" opacity=".18"/>
<ellipse cx="1250" cy="752" rx="205" ry="30" fill="#EADBC4"/><ellipse cx="1250" cy="746" rx="190" ry="24" fill="${C.cream}"/>
<path d="M1362,628 C1446,618 1440,712 1346,708" stroke="#EADBC4" stroke-width="20" fill="none" stroke-linecap="round"/>
<path d="M1126,600 L1374,600 C1372,684 1338,740 1292,744 L1208,744 C1162,740 1128,684 1126,600Z" fill="url(#cupShade)"/>
<path d="M1134,640 L1366,640" stroke="${C.cherry}" stroke-width="10"/>
<ellipse cx="1250" cy="600" rx="124" ry="20" fill="${C.cream}"/>
<ellipse cx="1250" cy="602" rx="110" ry="15" fill="${C.roast}"/><ellipse cx="1244" cy="601" rx="78" ry="9" fill="#9A6A3F"/>`),
};

// 1: Ethiopian highlands, shrub, Kaldi
{
  const rnd = rng(11);
  scenes['01'] = {
    back: svg('back', linGrad('sky', [[0, '#B9D3DD'], [1, '#EFE8D6']]),
      fillAll('back', 'url(#sky)') + cloud(1500, 150, 0.9) + cloud(400, 230, 0.7) +
      ground([[-192, 520], [100, 470], [300, 480], [420, 385], [640, 388], [760, 470], [1000, 450], [1150, 330], [1420, 335], [1540, 450], [1800, 420], [1950, 350], [2112, 360]], '#AFC4BB') +
      ground([[-192, 640], [200, 600], [500, 620], [700, 560], [900, 565], [1100, 630], [1500, 600], [1800, 560], [2112, 600]], '#8EAC97') +
      ground([[-192, 740], [400, 700], [900, 730], [1400, 690], [2112, 720]], C.sage)),
    mid: svg('mid', '',
      ground([[0, 820], [500, 790], [1000, 820], [1500, 790], [1920, 810]], C.leafLight) +
      `<rect x="1806" y="560" width="18" height="250" fill="${C.roastDark}"/><path d="M1815,620 L1760,575 M1815,650 L1870,590" stroke="${C.roastDark}" stroke-width="10"/>
<ellipse cx="1810" cy="560" rx="170" ry="34" fill="${C.leafDark}"/><ellipse cx="1770" cy="548" rx="90" ry="22" fill="${C.leaf}"/>` +
      shrub(1000, 830, 0.8, rnd, { berries: 6 }) + shrub(1500, 830, 1.35, rnd, { berries: 16 }) + shrub(1690, 815, 1.0, rnd, { berries: 10 })),
    front: svg('front', '',
      ground([[0, 990], [400, 965], [900, 985], [1400, 960], [1920, 980]], C.leaf) +
      place(1120, 975, 1.25, person({ skin: SKIN[2], top: C.honey, robe: true, hat: 'wrap', arm: 'up', armL: 'staff',
        prop: `<path d="M-74,-420 L-74,0" stroke="${C.roastDark}" stroke-width="10" stroke-linecap="round"/><path d="M-74,-420 Q-74,-450 -50,-448" stroke="${C.roastDark}" stroke-width="10" fill="none" stroke-linecap="round"/>` })) +
      [[300, 1000], [600, 1010], [1400, 990], [1750, 1000]].map(([x, y]) => `<path d="M${x},${y} l-14,-40 M${x},${y} l4,-50 M${x},${y} l18,-38" stroke="${C.leafDark}" stroke-width="7" stroke-linecap="round"/>`).join('')),
  };
}

// 2: sky, slope with terraces, foreground leaves
{
  const rnd = rng(22);
  let terraces = '';
  for (let i = 0; i < 6; i++) {
    const y0 = 760 + i * 70;
    terraces += `<path d="M${880 + i * 40},${y0 + 140} C${1200},${y0 - 40} ${1500},${y0 - 260} ${1920},${y0 - 420}" stroke="${C.leafDark}" stroke-opacity=".35" stroke-width="6" fill="none"/>`;
    for (let k = 0; k < 9; k++) {
      const t = k / 8, x = 1000 + i * 30 + t * 900, y = y0 + 80 - t * 520 + i * 8;
      if (x > 1950) continue;
      terraces += circle(r1(x), r1(y), 16 + i * 2, C.leafDark, 0.85);
      if (rnd() > 0.6) terraces += circle(r1(x + 6), r1(y + 4), 4, C.cherry);
    }
  }
  scenes['02'] = {
    back: svg('back', linGrad('sky', [[0, '#9FC0CF'], [1, C.mist]]),
      fillAll('back', 'url(#sky)') + cloud(600, 160, 0.8) + cloud(1700, 90, 0.6) +
      ground([[-192, 700], [300, 640], [700, 690], [1100, 600], [1500, 470], [1800, 380], [2112, 420]], '#B7CBC9')),
    mid: svg('mid', '', `<path d="M600,${Y1} L700,1010 ${smooth([[700, 1010], [1000, 900], [1300, 720], [1550, 560], [1750, 420], [1920, 330]])} L1920,${Y1}Z" fill="${C.leafMid}"/>` + terraces),
    front: svg('front', '',
      leaf(1720, 1150, 300, 70, -40, C.leafDark) + leaf(1820, 1150, 260, 60, -70, C.leaf) + leaf(1650, 1167, 220, 50, -15, C.leafMid) +
      leaf(40, 1150, 260, 60, -60, C.leaf) + leaf(0, 1100, 220, 50, -20, C.leafDark)),
  };
}

// 3: leaves, branch with cherries
{
  const rnd = rng(33);
  let bigLeaves = '';
  for (let i = 0; i < 16; i++) bigLeaves += leaf(r1(-192 + rnd() * 2304), r1(-60 + rnd() * 1200), 260 + rnd() * 200, 60 + rnd() * 40, rnd() * 360, rnd() > 0.5 ? '#CBD8BA' : '#BCCDA8', false);
  let branch = `<path d="M760,-90 C900,80 1300,140 1940,230" stroke="${C.roastDark}" stroke-width="20" fill="none" stroke-linecap="round"/>`;
  const nodes = [[900, 40], [1100, 105], [1320, 140], [1540, 170], [1760, 200]];
  nodes.forEach(([x, y], i) => {
    branch += leaf(x, y, 230, 52, -60 - (i % 2) * 20, C.leaf) + leaf(x, y, 220, 50, 140 + (i % 2) * 15, C.leafMid);
    branch += cherryCluster(x, y + 26, 5, rnd, 21);
  });
  scenes['03'] = {
    back: svg('back', linGrad('bg', [[0, '#DDE6CF'], [1, C.parchment]]), fillAll('back', 'url(#bg)') + bigLeaves),
    mid: svg('mid', '', branch),
    front: svg('front', '', leaf(1940, 1170, 320, 80, -150, C.leafDark) + leaf(1900, 1100, 260, 60, -120, C.leaf) + leaf(-20, 1180, 300, 70, -30, C.leaf)),
  };
}

// 4: hillside rows, pickers, branch + basket
{
  let rows = '';
  for (let r = 0; r < 7; r++) {
    for (let k = 0; k < 26; k++) {
      const t = k / 25, x = -192 + t * 2304, y = 560 + r * 70 - t * 140 + Math.sin(k + r) * 4;
      rows += circle(r1(x), r1(y), 10 + r * 4, r % 2 ? C.leafLight : '#7FA06A');
    }
  }
  const rnd = rng(44);
  scenes['04'] = {
    back: svg('back', linGrad('sky', [[0, C.skyLight], [1, C.parchment]]),
      fillAll('back', 'url(#sky)') + cloud(1300, 140, 0.8) +
      ground([[-192, 560], [400, 500], [900, 470], [1400, 430], [2112, 380]], C.sage) + rows),
    mid: svg('mid', '',
      ground([[0, 800], [600, 770], [1200, 760], [1920, 740]], '#7FA06A') +
      shrub(960, 790, 1.4, rnd, { berries: 14 }) + shrub(1660, 770, 1.3, rnd, { berries: 12 }) +
      place(1080, 800, 0.85, person({ skin: SKIN[0], top: C.cherry, hat: 'straw', arm: 'up', armL: 'forward',
        prop: `<path d="M-110,-210 L-40,-210 L-50,-140 L-100,-140Z" fill="${C.straw}"/><path d="M-108,-196 L-42,-196 M-104,-170 L-46,-170" stroke="${C.roastLight}" stroke-width="4"/>` })) +
      place(1800, 780, 0.78, person({ skin: SKIN[4], top: C.sky, hat: 'straw', arm: 'up', armL: 'forward',
        prop: `<path d="M-110,-210 L-40,-210 L-50,-140 L-100,-140Z" fill="${C.straw}"/>` }), true)),
    front: svg('front', '',
      `<path d="M1950,330 C1700,360 1450,430 1180,560" stroke="${C.roastDark}" stroke-width="16" fill="none" stroke-linecap="round"/>` +
      [[1850, 345, -150], [1700, 372, 160], [1560, 410, -160], [1420, 455, 150], [1290, 505, -165], [1200, 548, 175]].map(([x, y, a]) => leaf(x, y, 170, 40, a, C.leaf)).join('') +
      `<ellipse cx="1560" cy="1048" rx="190" ry="20" fill="${C.espresso}" opacity=".2"/>
<path d="M1420,930 L1700,930 L1660,1040 L1460,1040Z" fill="${C.straw}"/>
<path d="M1428,955 L1692,955 M1436,985 L1684,985 M1446,1015 L1674,1015" stroke="${C.roastLight}" stroke-width="5"/>
<ellipse cx="1560" cy="930" rx="140" ry="18" fill="${C.roastLight}"/><ellipse cx="1560" cy="930" rx="128" ry="12" fill="#6F4A2E"/>` +
      ground([[0, 1080], [700, 1060], [1300, 1075], [1920, 1060]], C.leaf)),
  };
}

// 5: processing station
scenes['05'] = {
  back: svg('back', linGrad('sky', [[0, '#EBCB98'], [1, C.parchment]]),
    fillAll('back', 'url(#sky)') +
    ground([[-192, 620], [500, 580], [1100, 600], [1700, 560], [2112, 590]], '#DCC59C') +
    `<rect x="1580" y="360" width="560" height="300" fill="#C9A57A"/><path d="M1540,370 L1860,240 L2180,370Z" fill="${C.roastLight}"/>
<rect x="1680" y="460" width="90" height="200" fill="${C.roast}"/><rect x="1850" y="450" width="140" height="90" fill="${C.cream}" opacity=".7"/>
<rect x="-60" y="470" width="260" height="190" fill="#C9A57A"/><path d="M-90,480 L70,400 L230,480Z" fill="${C.roastLight}"/>`),
  mid: svg('mid', '',
    `<rect x="0" y="690" width="1920" height="${Y1 - 690}" fill="${C.sand}"/>` +
    Array.from({ length: 12 }, (_, i) => `<path d="M${i * 180},690 L${i * 260 - 600},${Y1}" stroke="#D5BF98" stroke-width="4"/>`).join('') +
    `<path d="M0,760 L1920,760 M0,880 L1920,880 M0,1030 L1920,1030" stroke="#D5BF98" stroke-width="4"/>`),
  front: svg('front', '', `<rect x="0" y="1040" width="1920" height="${Y1 - 1040}" fill="${C.roast}"/><rect x="0" y="1040" width="1920" height="14" fill="${C.roastLight}"/>`),
};

// 6: sea, drying beds, sacks
{
  const rnd = rng(66);
  const bed = (x1, x2, y, h, depth) => {
    let beans = '';
    for (let i = 0; i < 60; i++) beans += `<ellipse cx="${r1(x1 + 20 + rnd() * (x2 - x1 - 40))}" cy="${r1(y + 6 + rnd() * (h - 12))}" rx="${5 + depth}" ry="${3 + depth / 2}" fill="${rnd() > 0.5 ? '#E8D9B0' : '#D9C38E'}"/>`;
    return `<rect x="${x1 + 20}" y="${y + h}" width="10" height="${90 + depth * 20}" fill="${C.roastDark}"/><rect x="${x2 - 30}" y="${y + h}" width="10" height="${90 + depth * 20}" fill="${C.roastDark}"/>
<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${h}" fill="#BFA77C"/>
<path d="${Array.from({ length: Math.floor((x2 - x1) / 30) }, (_, i) => `M${x1 + i * 30},${y} L${x1 + i * 30},${y + h}`).join(' ')}" stroke="#A58E64" stroke-width="2"/>${beans}
<rect x="${x1}" y="${y + h}" width="${x2 - x1}" height="${10 + depth * 2}" fill="${C.roast}"/>`;
  };
  scenes['06'] = {
    back: svg('back', linGrad('sky', [[0, '#A9C7D4'], [1, '#EEE7D7']]) + linGrad('sea', [[0, '#8FB3C4'], [1, '#6F98AB']]),
      fillAll('back', 'url(#sky)') + circle(1700, 380, 90, '#FAE6B6', 0.9) + cloud(500, 180, 0.8) +
      `<rect x="-192" y="500" width="2304" height="${Y1 - 500}" fill="url(#sea)"/>` +
      Array.from({ length: 14 }, () => `<path d="M${r1(-192 + rnd() * 2304)},${r1(540 + rnd() * 300)} l60,0" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>`).join('')),
    mid: svg('mid', '', ground([[0, 640], [700, 620], [1300, 630], [1920, 610]], '#D9C7A3') + bed(880, 1500, 640, 50, 0) + bed(760, 1700, 770, 70, 2)),
    front: svg('front', '', sack(1560, 950, 1.0, -3) + sack(1810, 956, 1.0, 4) + sack(1690, 822, 1.0, 1) + sack(1940, 840, 1.0, -4)),
  };
}

// 7: roaster drum (dark)
{
  let rivets = '';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rivets += circle(r1(1250 + Math.cos(a) * 382), r1(520 + Math.sin(a) * 382), 9, '#8A6A4A'); }
  const rnd = rng(77);
  let tray = '';
  for (let i = 0; i < 70; i++) { const a = Math.PI + rnd() * Math.PI, d = rnd() * 400; tray += bean(r1(1560 + Math.cos(a) * d * 1.1), r1(1120 + Math.sin(a) * d * 0.18), 0.9, r1(rnd() * 180), rnd() > 0.5 ? '#5A3720' : C.roast); }
  scenes['07'] = {
    back: svg('back', linGrad('bg', [[0, '#3A271C'], [1, C.espresso]]),
      fillAll('back', 'url(#bg)') +
      `<path d="M1130,-100 L1370,-100 L1320,130 L1180,130Z" fill="#5A3720"/>
<circle cx="1250" cy="520" r="400" fill="${C.roast}"/><circle cx="1250" cy="520" r="360" fill="#5A3720"/>${rivets}
<circle cx="1250" cy="520" r="322" fill="#C9A57A"/><circle cx="1250" cy="520" r="300" fill="#1E130E"/>
<rect x="1180" y="920" width="140" height="180" fill="#4A2E1B"/>
<path d="M1200,1000 Q1215,960 1230,1000 Q1250,950 1270,1000 Q1285,965 1300,1000Z" fill="${C.honey}"/>
<rect x="1720" y="300" width="160" height="240" rx="14" fill="#4A2E1B"/>${circle(1770, 360, 18, C.cherry)}${circle(1830, 360, 18, C.honey)}
<rect x="1745" y="420" width="110" height="60" rx="6" fill="#1E130E"/>`),
    mid: svg('mid', radGrad('glow', [[0, '#E28A3B', 0.45], [1, '#E28A3B', 0]]), `<circle cx="1250" cy="520" r="300" fill="url(#glow)"/>`),
    front: svg('front', '', `<ellipse cx="1560" cy="1130" rx="470" ry="86" fill="#3A2418"/><ellipse cx="1560" cy="1122" rx="440" ry="72" fill="#2B1B14"/>` + tray),
  };
}

// 8: counter, pour-over, espresso machine, kettle
{
  let tiles = '';
  for (let y = 300; y < 760; y += 60) tiles += `<path d="M-192,${y} L2112,${y}" stroke="#E2D2B6" stroke-width="3"/>`;
  for (let x = -192; x < 2112; x += 90) tiles += `<path d="M${x},300 L${x},760" stroke="#E2D2B6" stroke-width="3"/>`;
  scenes['08'] = {
    back: svg('back', '',
      fillAll('back', '#F1E4CC') + `<rect x="-192" y="300" width="2304" height="460" fill="#EFDFC3"/>` + tiles +
      `<rect x="760" y="230" width="1200" height="18" fill="${C.roastLight}"/>
<rect x="840" y="150" width="70" height="80" rx="10" fill="${C.cream}"/><rect x="930" y="120" width="70" height="110" rx="10" fill="${C.honey}"/><rect x="1650" y="160" width="90" height="70" rx="10" fill="${C.leafLight}"/>
<rect x="-192" y="760" width="2304" height="40" fill="${C.roastLight}"/><rect x="-192" y="800" width="2304" height="${Y1 - 800}" fill="${C.roast}"/>`),
    mid: svg('mid', linGrad('glass', [[0, '#ffffff', 0.55], [1, '#ffffff', 0.2]], [0, 0, 1, 0]),
      // server + dripper
      `<path d="M1080,640 L1220,640 L1240,760 L1060,760Z" fill="url(#glass)" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>
<path d="M1072,710 L1228,710 L1240,760 L1060,760Z" fill="${C.roast}" opacity=".85"/>
<path d="M1070,560 L1230,560 L1180,630 L1120,630Z" fill="${C.cream}"/><rect x="1100" y="628" width="100" height="14" fill="${C.cream}"/>
<path d="M1088,566 L1212,566 L1172,620 L1128,620Z" fill="#F4E6C8"/>` +
      // espresso machine
      `<rect x="1470" y="420" width="360" height="340" rx="18" fill="${C.espresso}"/><rect x="1470" y="420" width="360" height="60" rx="18" fill="${C.steel}"/>
<rect x="1500" y="510" width="300" height="70" rx="8" fill="#3A271C"/>${circle(1560, 545, 18, C.steel)}${circle(1650, 545, 18, C.steel)}
<rect x="1600" y="580" width="90" height="40" fill="${C.steel}"/><rect x="1690" y="594" width="110" height="14" rx="7" fill="${C.espresso}"/>
<path d="M1612,720 L1678,720 L1670,760 L1620,760Z" fill="${C.cream}"/><rect x="1490" y="740" width="320" height="20" fill="${C.steel}"/>` +
      // gooseneck kettle (spout tip at 1112,478)
      `<path d="M910,560 Q900,450 990,430 Q1080,450 1070,560Z" fill="${C.steel}"/><rect x="930" y="410" width="120" height="22" rx="11" fill="#9EA39D"/>
<path d="M1060,520 C1100,500 1090,470 1112,478" stroke="${C.steel}" stroke-width="12" fill="none" stroke-linecap="round"/>
<path d="M915,470 C850,470 850,540 912,545" stroke="${C.espresso}" stroke-width="14" fill="none"/>`),
    front: svg('front', '',
      `<path d="M1780,770 L1900,770 L1920,1000 L1760,1000Z" fill="${C.honey}"/><path d="M1780,770 L1900,770 L1890,800 L1790,800Z" fill="#C08E36"/>
<circle cx="1840" cy="880" r="34" fill="none" stroke="${C.espresso}" stroke-width="6"/>` +
      [[960, 1010], [1000, 1030], [1060, 1012], [1700, 1040], [1660, 1060]].map(([x, y], i) => bean(x, y, 1.1, i * 40, C.roast)).join('')),
  };
}

// 9: cupping table, bowls, score sheet
scenes['09'] = {
  back: svg('back', '',
    fillAll('back', '#E9DCC4') + `<rect x="1500" y="40" width="420" height="420" rx="12" fill="#F6EEDD"/><path d="M1710,40 L1710,460 M1500,250 L1920,250" stroke="#E2D2B6" stroke-width="12"/>
<rect x="-192" y="700" width="2304" height="34" fill="#8A5A3A"/><rect x="-192" y="734" width="2304" height="${Y1 - 734}" fill="#6B4226"/>`),
  mid: svg('mid', '', [900, 1090, 1280, 1470, 1660, 1850].map((x) =>
    `<ellipse cx="${x}" cy="790" rx="70" ry="12" fill="${C.espresso}" opacity=".2"/><path d="M${x - 70},720 L${x + 70},720 Q${x + 66},788 ${x},790 Q${x - 66},788 ${x - 70},720Z" fill="${C.cream}"/>
<ellipse cx="${x}" cy="720" rx="70" ry="12" fill="${C.cream}"/><ellipse cx="${x}" cy="722" rx="60" ry="8" fill="${C.roast}"/>`).join('')),
  front: svg('front', '', `<g transform="rotate(-6 1060 980)"><rect x="900" y="900" width="320" height="200" fill="${C.cream}"/>
${[930, 960, 990, 1020, 1050].map((y) => `<path d="M930,${y} L1100,${y}" stroke="#D5C4A6" stroke-width="5"/><circle cx="1150" cy="${y}" r="7" fill="none" stroke="${C.roast}" stroke-width="3"/>`).join('')}</g>
<path d="M1240,1000 L1420,960" stroke="${C.honey}" stroke-width="12" stroke-linecap="round"/><path d="M1420,960 L1440,956" stroke="${C.espresso}" stroke-width="12" stroke-linecap="round"/>`),
};

// 10: farm landscape, road, grass
{
  const rnd = rng(1010);
  scenes['10'] = {
    back: svg('back', linGrad('sky', [[0, '#A9C7D4'], [1, '#F0E9D8']]),
      fillAll('back', 'url(#sky)') + cloud(700, 160, 0.9) + cloud(1800, 110, 0.7) +
      ground([[-192, 520], [300, 470], [800, 500], [1300, 440], [1800, 470], [2112, 430]], '#AFC4BB') +
      ground([[-192, 640], [400, 600], [900, 620], [1400, 580], [2112, 610]], C.sage) +
      `<rect x="1640" y="520" width="140" height="90" fill="${C.cream}"/><path d="M1620,525 L1710,470 L1800,525Z" fill="${C.cherry}"/><rect x="1690" y="560" width="30" height="50" fill="${C.roast}"/>` +
      Array.from({ length: 18 }, (_, i) => shrub(-150 + i * 130, 700 + (i % 3) * 14, 0.45, rnd, { berries: 2 })).join('')),
    mid: svg('mid', '', ground([[0, 760], [960, 740], [1920, 760]], '#7FA06A') + `<path d="M0,900 C600,870 1300,880 1920,860 L1920,960 C1300,980 600,970 0,1000Z" fill="#D9C7A3"/>`),
    front: svg('front', '', ground([[0, 1100], [600, 1080], [1200, 1095], [1920, 1075]], C.leaf) +
      Array.from({ length: 14 }, (_, i) => `<path d="M${60 + i * 140},1100 l-12,-36 M${60 + i * 140},1100 l4,-46 M${60 + i * 140},1100 l16,-34" stroke="${C.leafDark}" stroke-width="6" stroke-linecap="round"/>`).join('')),
  };
}

// ---------- sprites ----------
const sprites = {
  'scene-01/goat-a.svg': sprite('-95 -190 210 195', goat('#F1E8DA', '#B8A58A')),
  'scene-01/goat-b.svg': sprite('-95 -190 210 195', goat('#9A6A3F', C.roastDark)),
  'scene-01/goat-c.svg': sprite('-95 -190 210 195', goat('#3A2A22', '#1A110C')),
  'scene-06/ship.svg': sprite('0 0 600 200',
    `<path d="M20,120 L580,120 L540,190 L70,190Z" fill="${C.espresso}"/><rect x="20" y="112" width="560" height="10" fill="${C.cherry}"/>
${[[60, C.cherry], [140, C.honey], [220, C.leaf], [300, C.sky], [380, C.cherry]].map(([x, c]) => `<rect x="${x}" y="70" width="74" height="42" fill="${c}"/><rect x="${x}" y="28" width="74" height="40" fill="${c === C.honey ? C.leaf : C.honey}"/>`).join('')}
<rect x="470" y="40" width="70" height="72" fill="${C.cream}"/><rect x="490" y="10" width="20" height="32" fill="${C.espresso}"/>`),
  'scene-06/rake.svg': sprite('0 0 160 420',
    `<path d="M120,10 L60,360" stroke="${C.roastLight}" stroke-width="14" stroke-linecap="round"/><rect x="0" y="350" width="140" height="18" rx="6" fill="${C.roastDark}" transform="rotate(-8 70 360)"/>
${[10, 35, 60, 85, 110].map((x) => `<rect x="${x + 4}" y="366" width="8" height="40" fill="${C.roastDark}" transform="rotate(-8 70 360)"/>`).join('')}`),
};
const chain = [
  ['farmer', { skin: SKIN[0], top: C.leafLight, hat: 'straw', armL: 'forward', prop: `<path d="M-120,-215 L-40,-215 L-52,-150 L-108,-150Z" fill="${C.straw}"/>${circle(-96, -220, 10, C.cherry)}${circle(-76, -222, 10, C.cherryDark)}${circle(-58, -219, 10, C.cherry)}` }],
  ['processor', { skin: SKIN[1], top: C.sky, apron: C.cream, hat: 'cap', armL: 'down', prop: `<path d="M-100,-170 Q-60,-120 -20,-170Z" fill="${C.roastLight}"/>` }],
  ['exporter', { skin: SKIN[2], top: C.cherry, armL: 'up', prop: '' }],
  ['roaster', { skin: SKIN[3], top: '#5A3720', apron: C.roast, armL: 'down', prop: `<path d="M-70,-165 L-40,-150 L-50,-120 L-86,-140Z" fill="${C.steel}"/>` }],
  ['barista', { skin: SKIN[4], top: C.cream, apron: C.espresso, armL: 'down' }],
  ['you', { skin: SKIN[1], top: C.honey, legs: '#3B4A5C', armL: 'down' }],
];
for (const [name, opts] of chain) {
  let inner = person(opts);
  if (name === 'exporter') inner = sack(-46, -318, 0.42, -20) + person(opts);
  sprites[`scene-10/${name}.svg`] = sprite('-130 -410 260 420', inner);
}

// ---------- write ----------
let count = 0;
for (const [id, layers] of Object.entries(scenes)) {
  const dir = join(ROOT, `scene-${id}`);
  mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(layers)) { writeFileSync(join(dir, `${name}.svg`), body); count++; }
}
for (const [path, body] of Object.entries(sprites)) {
  mkdirSync(dirname(join(ROOT, path)), { recursive: true });
  writeFileSync(join(ROOT, path), body); count++;
}
console.log(`wrote ${count} files to ${ROOT}`);
