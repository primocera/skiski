// Every picture in the HUD is an SVG drawn here. Gradients live once in DEFS so repeated icons stay cheap.
const stops = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
const rad = (id, s) => `<radialGradient id="${id}">${stops(s)}</radialGradient>`;
const lin = (id, s, dir = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops(s)}</linearGradient>`;

export const DEFS = `<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
${rad('bSlash', [[0, '#6b4420'], [.7, '#24150f'], [1, '#120a0a']])}
${rad('bEmber', [[0, '#b3441a'], [.6, '#4a1a12'], [1, '#1e0a0a']])}
${rad('bFrost', [[0, '#2a86b8'], [.6, '#12395f'], [1, '#0a1a33']])}
${rad('bBloom', [[0, '#1f9c70'], [.6, '#0c4a3d'], [1, '#062320']])}
${rad('bCres', [[0, '#147f8c'], [.6, '#0b3a49'], [1, '#061a26']])}
${rad('bRift', [[0, '#7035c8'], [.6, '#2c1468'], [1, '#120830']])}
${rad('bStar', [[0, '#4660d8'], [.6, '#1d2470'], [1, '#0c0f34']])}
${rad('bCyc', [[0, '#5b83c4'], [.6, '#233a72'], [1, '#0d1736']])}
${rad('bEcl', [[0, '#b0355c'], [.55, '#481238'], [1, '#17061c']])}
${rad('gGold', [[0, '#ffd98a', .9], [1, '#ff9a2e', 0]])}
${rad('gFire', [[0, '#ffdf7a', .95], [.5, '#ff6a1e', .5], [1, '#ff3a10', 0]])}
${rad('gIce', [[0, '#c9f6ff', .8], [1, '#3fb6ff', 0]])}
${rad('gLeaf', [[0, '#c8ffd8', .8], [1, '#2ee08a', 0]])}
${rad('gTeal', [[0, '#b7fff4', .7], [1, '#1fd0d0', 0]])}
${rad('gVio', [[0, '#e6c4ff', .8], [1, '#9a4bff', 0]])}
${rad('gRose', [[0, '#ffe0a8', 1], [.45, '#ff7a5c', .7], [1, '#ff2e6a', 0]])}
${lin('lGold', [[0, '#fff6cf'], [.5, '#ffcf70'], [1, '#e58a2a']])}
${lin('lSteel', [[0, '#ffffff'], [.5, '#cfe6f2'], [1, '#7fa0b8']])}
${lin('lFire', [[0, '#fff0a0'], [.45, '#ff9b2f'], [1, '#e2331a']], 'x1="0" y1="1" x2="0" y2="0"')}
${lin('lIceA', [[0, '#ffffff'], [1, '#a9ecff']])}${lin('lIceB', [[0, '#7fd8ff'], [1, '#3a9be0']])}${lin('lIceC', [[0, '#4fb4ee'], [1, '#1f66b8']])}
${lin('lLeaf', [[0, '#eafff0'], [.4, '#7df2ad'], [1, '#18a868']])}
${lin('lTeal', [[0, '#f0fffd'], [.5, '#7ff0e6'], [1, '#17a7b4']])}
${lin('lVio', [[0, '#fbeaff'], [.5, '#c08bff'], [1, '#6a35e0']])}
${lin('lMoon', [[0, '#ffffff'], [.5, '#bfe0ff'], [1, '#6c9bea']])}
${lin('lCry', [[0, '#e6fdff'], [.5, '#7fdcf2'], [1, '#2f9ccc']])}
${rad('pSky', [[0, '#d8fbff'], [1, '#54b7d8']])}${rad('pLeafy', [[0, '#e9f3c2'], [1, '#7fae5b']])}${rad('pPlum', [[0, '#ffe3d2'], [1, '#c987a8']])}
</defs></svg>`;

const flame = a => `<path d="M24 25C21 16 27 11 24 3c10 5 14 13 8 21-2 3-5 3-8 1Z" transform="rotate(${a} 24 25)"/>`;
const spark = (x, y) => `<path d="M${x} ${y}l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>`;
const bg = (b, g, o, x = 24, y = 24, r = 21) => `<rect width="48" height="48" fill="url(#${b})"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})" opacity="${o}"/>`;
const art = {
  slash: `${bg('bSlash', 'gGold', .55, 26, 24, 19)}<path d="M30 4C44 11 47 29 34 41 26 47 14 46 8 41 24 42 38 28 30 4Z" fill="url(#lGold)"/>
    <path d="M35 12C40 21 37 32 26 39" stroke="#fffbe6" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <path d="M9 32 26 15l5-2-2 5-17 17Z" fill="url(#lSteel)"/><path d="M8 28l8 8M10 34l-4 4" stroke="#ffb64a" stroke-width="2.6" stroke-linecap="round"/><g fill="#fff3c0">${spark(12, 9)}</g>`,
  ember: `${bg('bEmber', 'gFire', .7)}<g fill="url(#lFire)">${flame(0)}${flame(120)}${flame(240)}</g><circle cx="24" cy="25" r="5" fill="#fff7c4"/>
    <circle cx="24" cy="25" r="17.5" fill="none" stroke="#ffd27a" stroke-width="1.3" stroke-dasharray="10 7" opacity=".9"/><g fill="#ffe9a0"><circle cx="7" cy="11" r="1.3"/><circle cx="41" cy="9" r="1"/><circle cx="42" cy="38" r="1.5"/><circle cx="8" cy="40" r="1"/></g>`,
  frost: `${bg('bFrost', 'gIce', .6)}<circle cx="24" cy="24" r="18" fill="none" stroke="#dff8ff" stroke-width="1.6" opacity=".85"/>
    <path d="M24 9l12 6.6-12 6.8-12-6.8Z" fill="url(#lIceA)"/><path d="M12 15.6l12 6.8V38l-12-7Z" fill="url(#lIceB)"/><path d="M36 15.6 24 22.4V38l12-7Z" fill="url(#lIceC)"/>
    <path d="M15 20l5 3M15 24l3 1.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M24 22.4V38M12 15.6l12 6.8 12-6.8" stroke="#f2fdff" fill="none"/><g fill="#fff">${spark(40, 5)}${spark(8, 34)}</g>`,
  bloom: `${bg('bBloom', 'gLeaf', .6)}<path d="M24 40C10 31 7 23 9 16c2.500-7 11-7.500 15-1 4-6.500 12.500-6 15 1 2 7-1 15-15 24Z" fill="url(#lLeaf)"/>
    <path d="M24 40V19M24 28l-7-6M24 32l8-7" stroke="#0c7a4e" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".75"/><path d="M13 17c1-3 4-4 6-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g fill="#eafff0">${spark(40, 32)}<circle cx="8" cy="33" r="1.4"/><circle cx="24" cy="6" r="1.4"/><circle cx="42" cy="12" r="1"/></g>`,
  crescent: `${bg('bCres', 'gTeal', .5, 29, 21, 20)}<path d="M22 4c18 2 26 20 14 36 3-15-1-28-14-36Z" fill="url(#lTeal)"/><path d="M15 12c13 2 19 14 11 27 1-12-2-20-11-27Z" fill="url(#lTeal)" opacity=".65"/><path d="M9 20c8 2 12 9 8 18 0-8-2-13-8-18Z" fill="url(#lTeal)" opacity=".38"/>
    <path d="M30 8c8 6 11 16 9 26" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M4 44l10-6M3 36l6-3M14 45l6-3" stroke="#9ff5ec" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`,
  rift: `${bg('bRift', 'gVio', .55)}<circle cx="24" cy="24" r="14.500" fill="#150634" stroke="url(#lVio)" stroke-width="3.4"/><circle cx="24" cy="24" r="19" fill="none" stroke="#d9b0ff" stroke-width="1.2" stroke-dasharray="16 9 4 9" opacity=".9"/>
    <path d="M6 33 29 22l13-9-9 13L10 36Z" fill="url(#lVio)"/><path d="M12 32 37 17" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><g fill="#f0dcff"><circle cx="19" cy="17" r="1.2"/><circle cx="29" cy="32" r="1.4"/><circle cx="8" cy="9" r="1"/><circle cx="41" cy="40" r="1.2"/></g>`,
  starfall: `${bg('bStar', 'gGold', .65, 18, 30, 17)}<path d="M22 24 44 3 27 31Z" fill="url(#lGold)" opacity=".75"/><path d="M14 22 30 3 20 27Z" fill="#ff9ecb" opacity=".6"/><path d="M26 33 46 20 28 38Z" fill="#8ad8ff" opacity=".55"/>
    <path d="M18 17l4 8.500 9.300 1.200-6.800 6.500 1.700 9.300L18 38l-8.200 4.500 1.700-9.300-6.800-6.500L14 25.500Z" fill="url(#lGold)" stroke="#fffbe0" stroke-width="1.1" stroke-linejoin="round"/><g fill="#fff"><circle cx="9" cy="8" r="1.2"/><circle cx="41" cy="32" r="1.2"/><circle cx="37" cy="43" r="1"/></g>`,
  cyclone: `${bg('bCyc', 'gIce', .4)}<g fill="none" stroke="url(#lMoon)" stroke-linecap="round"><path d="M7 12c8 6 27 6 34-1" stroke-width="4"/><path d="M10 20c7 5 21 5 27 0" stroke-width="3.6"/><path d="M14 28c5 4 15 4 19 0" stroke-width="3.2"/><path d="M18 35c4 3 8 3 11 0" stroke-width="2.8"/><path d="M22 41c2 1 3 1 4 0" stroke-width="2.2"/></g>
    <path d="M28 5a6 6 0 1 0 5 9 7 7 0 0 1-5-9Z" fill="#fffbe0"/><path d="M4 30l5 2M40 33l4-2M38 26l6-1" stroke="#dcefff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`,
  eclipse: `${bg('bEcl', 'gRose', 1, 24, 24, 23)}<g fill="#ffd9a0" opacity=".9">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<path d="M24 ${i % 2 ? 4 : 1}l2 9h-4Z" transform="rotate(${a} 24 24)"/>`).join('')}</g>
    <circle cx="24" cy="24" r="13" fill="#fff0cf"/><circle cx="24.800" cy="24.800" r="12" fill="#1a0718"/><path d="M15 20c3-6 8-8 13-6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".6"/>`,
};
const svg = (inner, vb = 48) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${inner}</svg>`;
export const skillIcon = id => svg(art[id] || art.slash);

const line = d => svg(`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, 24);
const potion = (a, b) => svg(`<path d="M9.500 3h5v5.200c3 1.200 5 3.700 5 6.800a7.500 7.500 0 0 1-15 0c0-3.100 2-5.600 5-6.800Z" fill="#fff" stroke="#6d5a50" stroke-width="1.3"/><path d="M5.900 13.500h12.200a6.100 6.100 0 1 1-12.200 0Z" fill="${a}"/><circle cx="9.500" cy="16" r="1.5" fill="${b}"/><circle cx="13" cy="18.500" r="1" fill="${b}"/><rect x="8.800" y="1.500" width="6.400" height="3" rx="1.200" fill="#a8764a"/>`, 24);
export const glyph = {
  stats: line('<circle cx="12" cy="7.500" r="4"/><path d="M5 21c0-5 3-7 7-7s7 2 7 7"/>'),
  bag: line('<path d="M5 9h14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM8.500 9V7a3.500 3.500 0 0 1 7 0v2M9 13h6"/>'),
  skills: line('<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8Z"/>'),
  map: line('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14"/>'),
  settings: line('<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>'),
  menu: line('<path d="M5 7h14M5 12h14M5 17h14"/>'), close: line('<path d="M6 6l12 12M18 6 6 18"/>'), plus: line('<path d="M12 5v14M5 12h14"/>'),
  lock: svg('<path d="M7.500 10V8a4.500 4.500 0 0 1 9 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="5" y="10" width="14" height="10.500" rx="3" fill="currentColor"/><circle cx="12" cy="15" r="1.6" fill="#efe6d8"/>', 24),
  dash: svg('<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5l7 7-7 7"/><path d="M5 5l7 7-7 7" opacity=".55"/></g>', 24),
  twin: svg('<g stroke-linecap="round"><path d="M4 4l12 12M20 4 8 16" stroke="currentColor" stroke-width="3"/><path d="M13 19l6-6M11 19l-6-6M17.500 17.500 20 20M6.500 17.500 4 20" stroke="#ffc65c" stroke-width="2.2"/></g>', 24),
  hp: potion('#e8413f', '#ff9a8a'), mp: potion('#3578dc', '#9accff'),
  coin: svg('<circle cx="12" cy="12" r="9.500" fill="#e79a25"/><circle cx="12" cy="11.300" r="8.700" fill="#ffd35f"/><path d="M14.500 6.500a5.500 5.500 0 1 0 2.500 8 6 6 0 0 1-2.500-8Z" fill="#e79a25"/>', 24),
};
export const swordIcon = c => {
  const n = typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : String(c), col = /^#[0-9a-f]{3,8}$/i.test(n) ? n : '#9adcf0';
  return svg(`<circle cx="24" cy="24" r="21" fill="${col}" opacity=".25"/><path d="M14 30 35 8l6-1-1 6-22 21Z" fill="${col}" stroke="#51434a" stroke-width=".8"/><path d="M17 31 38 9.500" stroke="#fff" stroke-width="1.6" opacity=".85"/><path d="M11 26l11 11" stroke="#d99a35" stroke-width="4" stroke-linecap="round"/><path d="M14.500 33.500 8 40" stroke="#7a4a30" stroke-width="4" stroke-linecap="round"/><circle cx="7.500" cy="40.500" r="2.6" fill="#ffd267"/>`);
};

const eyes = (y, c, dx = 6.5) => [-dx, dx].map(d => `<ellipse cx="${32 + d}" cy="${y}" rx="2.7" ry="3.9" fill="${c}"/><circle cx="${33 + d}" cy="${y - 1.5}" r="1.2" fill="#fff"/>`).join('');
export const portrait = {
  hero: svg(`<rect width="64" height="64" fill="url(#pSky)"/><path d="M14 64c1-11 8-14 18-14s17 3 18 14Z" fill="#8c2f35"/><path d="M24 51h16l-8 8Z" fill="#f3d9a0"/>
    <path d="M9 28 11 5l13 10h16L53 5l2 23c2 12-4 24-10 26H19C13 52 7 40 9 28Z" fill="url(#lCry)" stroke="#f0feff" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M11 5l13 10-10 9ZM53 5 40 15l10 9Z" fill="#c4f5ff"/><path d="M14.500 11l5 5-4 4ZM49.500 11l-5 5 4 4Z" fill="#3f9fd0"/><path d="M24 15h16l-8 12Z" fill="#f2feff"/><path d="M24 15 14 24l18 3ZM40 15l10 9-18 3Z" fill="#8fe2f6" opacity=".8"/>
    <path d="M9 28l5-4 2 12-5 6ZM55 28l-5-4-2 12 5 6Z" fill="#3f9fd0" opacity=".7"/><path d="M16 36c0-7 7-10 16-10s16 3 16 10c0 10-7 17-16 17S16 46 16 36Z" fill="#ffd9b8"/>
    <path d="M16 37c-1-8 6-12 16-12s17 4 16 12c-3-3-5-5-6-7-2 3-4 4-6 4 1-2 1-3 1-4-4 4-11 5-15 4-3 0-5 2-6 3Z" fill="#6b3d2a"/>${eyes(41, '#26394a')}
    <path d="M22 35.500l6 1.200M42 35.500l-6 1.200" stroke="#5a3020" stroke-width="1.7" stroke-linecap="round"/><path d="M29.500 48q3 1.800 5.500-.4" stroke="#a8503e" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="21.500" cy="45.500" r="2.2" fill="#ff9e86" opacity=".5"/><circle cx="42.500" cy="45.500" r="2.2" fill="#ff9e86" opacity=".5"/>`, 64),
  rowan: svg(`<rect width="64" height="64" fill="url(#pLeafy)"/><path d="M8 64c1-14 10-17 24-17s23 3 24 17Z" fill="#2f6b52"/><path d="M12 32C10 13 20 7 32 7s22 6 20 25c0 10-4 18-9 21H21c-5-3-9-11-9-21Z" fill="#3b8264"/>
    <path d="M17 33c0-10 6-15 15-15s15 5 15 15-6 19-15 19-15-9-15-19Z" fill="#f5c9a2"/><path d="M17 32c0-11 8-15 16-15 9 0 15 5 14 15-2-4-5-7-9-8-5 4-14 4-18 3-1 1-2 3-3 5Z" fill="#c0562a"/>
    <path d="M18 38c3 3 6 3 9 2 3-1.500 7-1.500 10 0 3 1 6 1 9-2 0 11-6 19-14 19s-14-8-14-19Z" fill="#c0562a"/><path d="M28 44q4 3 8 0" stroke="#6d2415" stroke-width="1.8" fill="none" stroke-linecap="round"/>${eyes(34, '#2b3a24')}<path d="M21 28.500l7-.8M43 28.500l-7-.8" stroke="#8e3a1b" stroke-width="2" stroke-linecap="round"/>`, 64),
  tilda: svg(`<rect width="64" height="64" fill="url(#pPlum)"/><path d="M9 64c1-13 10-16 23-16s22 3 23 16Z" fill="#e0a33c"/><path d="M13 35C9 14 20 8 32 8s23 6 19 27c0 9-2 14-5 18H18c-3-4-5-9-5-18Z" fill="#4b2d49"/>
    <path d="M17 35c0-11 6-16 15-16s15 5 15 16-6 18-15 18-15-7-15-18Z" fill="#e9b48c"/><path d="M13 27C13 12 22 6 32 6s19 6 19 21c-9-7-29-7-38 0Z" fill="#8d4fa8"/><path d="M14 26c9-6 27-6 36 0" stroke="#f5d48a" stroke-width="2.6" fill="none"/><path d="M48 24c6 1 9 5 8 10-3-3-6-5-9-5Z" fill="#8d4fa8"/>
    ${eyes(38, '#3a2138')}<path d="M27.500 46q4.500 4.500 9 0Z" fill="#a83e48"/><circle cx="21.500" cy="43.500" r="2.6" fill="#ff8d80" opacity=".55"/><circle cx="42.500" cy="43.500" r="2.6" fill="#ff8d80" opacity=".55"/>`, 64),
};
