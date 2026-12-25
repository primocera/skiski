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
${rad('bGuard', [[0, '#c98a2a'], [.6, '#5a3310'], [1, '#221006']])}
${rad('bTide', [[0, '#1d93b0'], [.6, '#0f3f66'], [1, '#081a33']])}
${rad('bEcho', [[0, '#8c93c8'], [.6, '#3a3f78'], [1, '#141636']])}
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
${rad('pSky', [[0, '#d8fbff'], [1, '#54b7d8']])}${rad('pLeafy', [[0, '#e9f3c2'], [1, '#7fae5b']])}${rad('pLake', [[0, '#d5f6f0'], [1, '#3f9fb0']])}${rad('pForge', [[0, '#ffe0a8'], [1, '#c96a3a']])}${rad('pNight', [[0, '#8f8ae8'], [1, '#2a2f78']])}${rad('pPlum', [[0, '#ffe3d2'], [1, '#c987a8']])}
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
art.guard = `${bg('bGuard', 'gGold', .8)}<path d="M24 5 40 11c1 15-4 26-16 32C12 37 7 26 8 11Z" fill="#fff0b8" fill-opacity=".22" stroke="url(#lGold)" stroke-width="2.6" stroke-linejoin="round"/><path d="M19 14h10l2 4v13l-3 3h-8l-3-3V18Z" fill="url(#lGold)"/><path d="M24 18c4 5 4 9 0 13-4-4-4-8 0-13Z" fill="#ff8a2e"/><path d="M24 23c2 3 2 5 0 7-2-2-2-4 0-7Z" fill="#fffbe0"/><path d="M21 14c0-5 6-5 6 0" stroke="#fff3c0" stroke-width="1.8" fill="none"/>`;
art.tide = `${bg('bTide', 'gIce', .5)}<g fill="none" stroke="#bff6ff" stroke-linecap="round"><path d="M6 30a19 19 0 0 1 0-14M42 30a19 19 0 0 0 0-14" stroke-width="2.6"/><path d="M11 28a13 13 0 0 1 0-10M37 28a13 13 0 0 0 0-10" stroke-width="2.2" opacity=".8"/></g><path d="M24 7c8 0 8 9 9 17l4 7H11l4-7c1-8 1-17 9-17Z" fill="url(#lGold)"/><path d="M19 13c2-3 5-4 7-3" stroke="#fffbe6" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M13 27h22" stroke="#b86f1f" stroke-width="2"/><circle cx="24" cy="35.500" r="3.600" fill="#8ff3ff"/><path d="M5 42c4-4 7-4 10 0s6 4 9 0 6-4 9 0 6 4 10 0" stroke="#8ff3ff" stroke-width="2.400" fill="none" stroke-linecap="round"/>`;
art.echo = `${bg('bEcho', 'gIce', .45)}<path d="M37 8a14 14 0 1 0 5 20A16 16 0 0 1 37 8Z" fill="#fff6d0" opacity=".85"/><path d="M9 38 28 17l5-2-1 6-19 21Z" fill="url(#lMoon)"/><path d="M9 32l8 8M11 40l-4 3" stroke="#ffcf70" stroke-width="2.600" stroke-linecap="round"/><path d="M4 30 21 9l5-2-1 6L8 34Z" fill="#dfe6ff" opacity=".42"/><g fill="#fff">${spark(40, 34)}${spark(12, 6)}</g>`;
const svg = (inner, vb = 48) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${inner}</svg>`;
export const skillIcon = id => svg(art[id] || art.slash);

const line = d => svg(`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, 24);
const potion = (a, b) => svg(`<path d="M9.500 3h5v5.200c3 1.200 5 3.700 5 6.800a7.500 7.500 0 0 1-15 0c0-3.100 2-5.600 5-6.800Z" fill="#fff" stroke="#6d5a50" stroke-width="1.3"/><path d="M5.900 13.500h12.200a6.100 6.100 0 1 1-12.200 0Z" fill="${a}"/><circle cx="9.500" cy="16" r="1.5" fill="${b}"/><circle cx="13" cy="18.500" r="1" fill="${b}"/><rect x="8.800" y="1.500" width="6.400" height="3" rx="1.200" fill="#a8764a"/>`, 24);
export const glyph = {
  journal: line('<path d="M6 3.500h11a2 2 0 0 1 2 2v15H7.500A2.500 2.500 0 0 1 5 18V5M5 18a2.500 2.500 0 0 1 2.500-2.500H19M9 8h6M9 11.500h4"/>'),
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
const CH = {
  whistle: '<path d="M8 27c0-9 7-13 14-13h18v8H31c1 12-5 17-11 17S8 35 8 27Z" fill="#8be05a"/><circle cx="20" cy="27" r="6" fill="#3f8a34"/><circle cx="14" cy="15" r="4" fill="#8be05a"/><circle cx="24" cy="12" r="4" fill="#8be05a"/><circle cx="14" cy="14.500" r="1.700" fill="#22301c"/><circle cx="24" cy="11.500" r="1.700" fill="#22301c"/><path d="M34 14v8" stroke="#d8ffb8" stroke-width="2"/>',
  core: '<path d="M24 10c12-4 17 6 13 17-3 8-8 13-13 11-5 2-10-3-13-11C7 16 12 6 24 10Z" fill="#ffcf4a" stroke="#d98a1c" stroke-width="2"/><path d="M24 18c5 4 5 11 0 16-5-5-5-12 0-16Z" fill="#fff6c8"/><path d="M24 22v7" stroke="#8a4a1c" stroke-width="3" stroke-linecap="round"/><path d="M24 10c0-4 2-6 5-7" stroke="#7a4a2c" stroke-width="2.600" fill="none" stroke-linecap="round"/>',
  stone: '<ellipse cx="24" cy="39" rx="17" ry="6" fill="#7d8296"/><ellipse cx="22" cy="29" rx="12.500" ry="5.500" fill="#a9a6bf"/><path d="M10 29.500c7 4 17 4 24 0" stroke="#e0533f" stroke-width="2.600" fill="none" stroke-linecap="round"/><ellipse cx="26" cy="20" rx="9" ry="4.500" fill="#d2ccdb"/><ellipse cx="24" cy="12.500" rx="5.500" ry="3.600" fill="#8d93ac"/><path d="M24 9c0-3 2-5 5-5-1 3-2 4-5 5Z" fill="#9ccc4a"/>',
  scale: '<path d="M24 5c11 5 16 13 15 22-1 8-7 13-15 17-8-4-14-9-15-17C8 18 13 10 24 5Z" fill="#3560c8" stroke="#cfe0ff" stroke-width="2.400" stroke-linejoin="round"/><path d="M24 5c-7 6-10 13-9 21 1 7 4 13 9 18" fill="none" stroke="#7fb0f2" stroke-width="2"/><path d="M29 17a9 9 0 1 0 5 12 8.500 8.500 0 0 1-5-12Z" fill="#ffeec0"/>',
  tusk: '<path d="M24 9a15 15 0 1 0 14 9" fill="none" stroke="#f6ecd6" stroke-width="8" stroke-linecap="round"/><path d="M24 9a15 15 0 0 0-14 11" fill="none" stroke="#c9ab78" stroke-width="3" stroke-linecap="round"/><path d="M33 7l10 2-7 8Z" fill="#f6ecd6"/><path d="M14 35l5-6M29 38l-2-7" stroke="#d99a35" stroke-width="3"/>',
  crown: '<path d="M7 36 5 15l10 8 9-14 9 14 10-8-2 21Z" fill="#7dd8a0" stroke="#2f8a5c" stroke-width="2" stroke-linejoin="round"/><path d="M8 33h32" stroke="#ffd76a" stroke-width="4"/><circle cx="24" cy="24" r="3.500" fill="#ffd76a"/><circle cx="5.500" cy="14" r="3" fill="#ffd76a"/><circle cx="42.500" cy="14" r="3" fill="#ffd76a"/><circle cx="24" cy="8" r="3.200" fill="#ffd76a"/>',
  feather: '<path d="M10 40C8 22 20 8 41 6 42 26 30 38 14 37Z" fill="#8fd8ff"/><path d="M7 43C15 30 24 20 36 11" stroke="#fff" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M19 31l-7-3M25 24l-8-4M31 18l-7-4M22 28l9 3M28 21l9 2" stroke="#3f8fc8" stroke-width="1.800" stroke-linecap="round"/>',
  coin: '<circle cx="24" cy="24" r="17" fill="#7a68c8"/><circle cx="24" cy="23" r="16" fill="#c9b8ff"/><circle cx="24" cy="23" r="12" fill="none" stroke="#7a68c8" stroke-width="1.600"/><path d="M29 14a10 10 0 1 0 4 14 11 11 0 0 1-4-14Z" fill="#7a68c8"/>',
  bell: '<path d="M24 9c10 0 9 10 11 19l4 6H9l4-6c2-9 1-19 11-19Z" fill="#ff9a6a" stroke="#c0562a" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="38" r="4" fill="#ffd267"/><path d="M20 9c0-6 8-6 8 0" stroke="#d99a35" stroke-width="3" fill="none"/><path d="M13 27h22" stroke="#ffe0a8" stroke-width="3"/>',
};
export const charmIcon = (id, c) => svg(`<circle cx="24" cy="24" r="22" fill="${c}" opacity=".22"/>${CH[id] || ''}`);
const MT = {
  reed: '<path d="M24 44C22 30 18 20 10 10M24 44c0-14 1-26 4-38M24 44c2-12 7-20 14-26" stroke="COL" stroke-width="3.600" fill="none" stroke-linecap="round"/><path d="M27 6l3 10" stroke="#8a5230" stroke-width="6" stroke-linecap="round"/>',
  wisp: '<path d="M24 4c10 12 13 18 13 25a13 13 0 0 1-26 0C11 22 14 16 24 4Z" fill="COL"/><circle cx="24" cy="30" r="7" fill="#fff"/>',
  plate: '<path d="M6 30C6 14 16 7 24 7s18 7 18 23c-6 9-30 9-36 0Z" fill="COL" stroke="#b8563a" stroke-width="2"/><path d="M24 8v28M14 12l4 23M34 12l-4 23" stroke="#b8563a" stroke-width="2"/>',
  fang: '<path d="M12 8c16 0 24 12 22 34C22 36 12 24 12 8Z" fill="#f6f0ff" stroke="COL" stroke-width="3" stroke-linejoin="round"/><circle cx="14" cy="9" r="5" fill="COL"/>',
  rune: '<path d="M14 6h20l7 14-6 22H13L7 20Z" fill="#8d93ac"/><path d="M24 12v24M24 18l8-5M24 26l-8-5" stroke="COL" stroke-width="4" stroke-linecap="round"/>',
  dust: '<path d="M10 40c-2-16 6-20 14-20s16 4 14 20Z" fill="COL"/><g fill="COL"><circle cx="12" cy="14" r="2.500"/><circle cx="24" cy="9" r="3.500"/><circle cx="36" cy="15" r="2.200"/></g><path d="M16 34c2-6 5-8 9-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  star: '<path d="M24 4l5 14 15 6-15 6-5 14-5-14-15-6 15-6Z" fill="COL" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M24 12v24M12 24h24" stroke="#fff" stroke-width="1.500"/>',
};
export const matIcon = (id, c) => svg((MT[id] || '').replaceAll('COL', c));
const face = (skin, y = 35) => `<path d="M17 ${y}c0-11 6-16 15-16s15 5 15 16-6 18-15 18-15-7-15-18Z" fill="${skin}"/>`, blush = (c, y = 43) => `<circle cx="21.500" cy="${y}" r="2.600" fill="${c}" opacity=".5"/><circle cx="42.500" cy="${y}" r="2.600" fill="${c}" opacity=".5"/>`;
Object.assign(portrait, {
  maren: svg(`<rect width="64" height="64" fill="url(#pLake)"/><path d="M9 64c1-13 10-16 23-16s22 3 23 16Z" fill="#2a8f9a"/><path d="M22 50h20l-10 9Z" fill="#f2f0e6"/><path d="M15 34C13 18 22 12 32 12s19 6 17 22c0 8-1 12-3 15H18c-2-3-3-7-3-15Z" fill="#b9bfcd"/><path d="M44 34c6 3 6 12 3 20-1 3-4 3-4 0 1-7-1-12-2-16Z" fill="#cfd3dc"/>
    ${face('#ffd9b8')}<path d="M17 34c-1-9 5-14 15-14s16 5 15 14c-3-2-5-5-6-8-6 4-14 4-19 1-1 3-3 6-5 7Z" fill="#dfe3ea"/><path d="M4 23c8-3 14-4 17-4 1-9 5-14 11-14s10 5 11 14c3 0 9 1 17 4-9 4-18 5-28 5S13 27 4 23Z" fill="#e4b95c"/><path d="M20.500 18c7 3 16 3 23 0l.6 3.600c-8 3-16 3-24 0Z" fill="#e0574f"/>
    ${eyes(38, '#1f5f80')}<path d="M22 32.500l6-.6M42 32.500l-6-.6" stroke="#8d93a2" stroke-width="1.700" stroke-linecap="round"/><path d="M28 46q4 3 8 0" stroke="#b0503e" stroke-width="1.700" fill="none" stroke-linecap="round"/>${blush('#ff8d80')}`, 64),
  bram: svg(`<rect width="64" height="64" fill="url(#pForge)"/><path d="M5 64c1-14 11-18 27-18s26 4 27 18Z" fill="#5a5f78"/><path d="M20 50h24v14H20Z" fill="#6b4329"/>${face('#f0bd92', 33)}<path d="M15 30C13 13 22 8 32 8s19 5 17 22c-10-4-24-4-34 0Z" fill="#7a4a34"/><path d="M14 28c10-4 26-4 36 0" stroke="#e0574f" stroke-width="4" fill="none"/><circle cx="25" cy="18" r="5" fill="#8fd0e0" stroke="#c9ced8" stroke-width="2"/><circle cx="39" cy="18" r="5" fill="#8fd0e0" stroke="#c9ced8" stroke-width="2"/>
    <path d="M15 36c3 4 6 4 9 3 3-2 13-2 16 0 3 1 6 1 9-3 1 13-4 25-17 25S14 49 15 36Z" fill="#c4552c"/><path d="M27 45q5 3 10 0" stroke="#6d2415" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M29 55h6v4h-6Z" fill="#e7b64c"/>${eyes(35, '#4a3216')}<path d="M20 29.500l8 .6M44 29.500l-8 .6" stroke="#9c3c1c" stroke-width="2.800" stroke-linecap="round"/><path d="M29 40q3 2 6 0" fill="#e0a078"/>`, 64),
  pip: svg(`<rect width="64" height="64" fill="url(#pLeafy)"/><path d="M12 64c1-11 9-14 20-14s19 3 20 14Z" fill="#f6ead2"/><path d="M16 50c8 6 24 6 32 0l-2 9c-8 4-20 4-28 0Z" fill="#ffce3a"/><path d="M10 34C8 16 19 10 32 10s24 6 22 24c-1 8-3 13-6 16H16c-3-3-5-8-6-16Z" fill="#58a83c"/><circle cx="20" cy="11" r="7" fill="#58a83c"/><circle cx="44" cy="11" r="7" fill="#58a83c"/><circle cx="20" cy="10.500" r="4.600" fill="#fff"/><circle cx="44" cy="10.500" r="4.600" fill="#fff"/><circle cx="21" cy="11" r="2.300" fill="#22301c"/><circle cx="43" cy="11" r="2.300" fill="#22301c"/>
    <path d="M15 38c0-11 7-16 17-16s17 5 17 16-7 16-17 16-17-5-17-16Z" fill="#ffd9b8"/><path d="M15 38c-1-10 6-17 17-17s18 7 17 17c-3-3-4-6-5-9l-3 5c-2-2-3-4-3-6-3 4-6 6-9 6l1-4c-4 4-8 5-11 4-1 1-3 2-4 4Z" fill="#e88a2e"/>${eyes(41, '#2f6a36', 7)}<path d="M27 47q5 5.500 10 0Z" fill="#a83e48"/><path d="M30 47h4v2h-4Z" fill="#fff"/>${blush('#ff8d80', 46)}<path d="M30 43.500l1 .5M34 43.500l-1 .5" stroke="#d98a5c" stroke-width="1.300"/>`, 64),
  orsel: svg(`<rect width="64" height="64" fill="url(#pNight)"/><g fill="#fff6d0"><circle cx="8" cy="12" r="1.200"/><circle cx="55" cy="9" r="1.500"/><circle cx="58" cy="26" r="1"/><circle cx="6" cy="34" r="1"/></g><path d="M8 64c1-14 10-17 24-17s23 3 24 17Z" fill="#5a4ac8"/><path d="M8 62c8-9 40-9 48 0" stroke="#f0c052" stroke-width="2.600" fill="none"/><circle cx="32" cy="9" r="7.500" fill="#4a3d5e"/><path d="M13 36C10 17 20 11 32 11s22 6 19 25c0 7-2 11-4 14H17c-2-3-4-7-4-14Z" fill="#3a2f4a"/>
    ${face('#9a6242')}<path d="M17 34c-1-9 5-15 15-15s16 6 15 15c-3-2-5-4-7-8-5 4-13 5-18 2-1 2-3 4-5 6Z" fill="#4a3d5e"/><path d="M26 20c3-2 8-2 11 0" stroke="#e9e2ff" stroke-width="2" fill="none"/>${eyes(37, '#5b3f9a')}<g fill="none" stroke="#f0c052" stroke-width="1.800"><circle cx="25.500" cy="37" r="5.600"/><circle cx="38.500" cy="37" r="5.600"/><path d="M31 36.500h2"/></g><path d="M28 47q4 2.800 8 0" stroke="#5a2a20" stroke-width="1.800" fill="none" stroke-linecap="round"/>${blush('#e0705a', 45)}<circle cx="16" cy="45" r="2" fill="#f0c052"/><circle cx="48" cy="45" r="2" fill="#f0c052"/>`, 64),
  'moon dragon': svg(`<rect width="64" height="64" fill="url(#pNight)"/><circle cx="32" cy="27" r="22" fill="#ffe2a0" opacity=".9"/><path d="M19 20C14 15 13 8 15 3c1 5 4 7 7 9 0-3 0-5 2-8 1 6 3 9 3 14ZM45 20c5-5 6-12 4-17-1 5-4 7-7 9 0-3 0-5-2-8-1 6-3 9-3 14Z" fill="#f6f1e2"/><path d="M8 33c5-1 8-4 10-9 3-6 8-8 14-8s11 2 14 8c2 5 5 8 10 9-4 1-6 3-7 6 2 0 4 0 5 1-6 2-8 6-10 11l-12 11-12-11c-2-5-4-9-10-11 1-1 3-1 5-1-1-3-3-5-7-6Z" fill="#f3f6ff"/><path d="M20 28c0-6 5-10 12-10s12 4 12 10c0 7-3 11-5 16-1 5-4 8-7 8s-6-3-7-8c-2-5-5-9-5-16Z" fill="#5d7fc4"/><path d="M26 42c0-3 3-5 6-5s6 2 6 5c0 5-3 9-6 9s-6-4-6-9Z" fill="#cfdcf8"/><path d="M22 29l8 3c-1 3-7 3-8-3ZM42 29l-8 3c1 3 7 3 8-3Z" fill="#ffd45e"/><path d="M27 30v2.600M37 30v2.600" stroke="#2a2030" stroke-width="1.800"/><circle cx="29.500" cy="42" r="1.100" fill="#3a4a78"/><circle cx="34.500" cy="42" r="1.100" fill="#3a4a78"/><path d="M28 46.500c3 1.500 5 1.500 8 0" stroke="#3a4a78" stroke-width="1.300" fill="none"/>`),
  'moon gate': svg(`<rect width="64" height="64" fill="url(#pNight)"/><path d="M14 60V32a18 18 0 0 1 36 0v28" fill="none" stroke="#a4a9ba" stroke-width="9"/><path d="M19 60V32a13 13 0 0 1 26 0v28Z" fill="#6fd8ff"/><path d="M36 26a9 9 0 1 0 5 14 10 10 0 0 1-5-14Z" fill="#fff6d0"/>`, 64),
  'blue stone': svg(`<rect width="64" height="64" fill="url(#pLeafy)"/><path d="M16 60V24a16 16 0 0 1 32 0v36Z" fill="#5f7fc0" stroke="#3f5a94" stroke-width="2"/><path d="M36 14a8 8 0 1 0 4 12 9 9 0 0 1-4-12Z" fill="#fff1b0"/><path d="M23 36h18M23 43h14M23 50h18" stroke="#bfe9ff" stroke-width="3" stroke-linecap="round"/>`, 64),
  clue: svg(`<rect width="64" height="64" fill="url(#pLeafy)"/><circle cx="28" cy="27" r="14" fill="#eafcff" stroke="#8a5230" stroke-width="5"/><path d="M39 38 53 53" stroke="#8a5230" stroke-width="8" stroke-linecap="round"/><g fill="#58a83c"><ellipse cx="28" cy="31" rx="5" ry="4"/><circle cx="22" cy="24" r="2.200"/><circle cx="28" cy="21" r="2.400"/><circle cx="34" cy="24" r="2.200"/></g>`, 64),
});
