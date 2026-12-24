// Colours. SHELL is the figure on the dashboard; the four themes colour the images people share (C is the chosen one).
export const SHELL = { skin: 'rgb(112 152 226 / .5)', rim: 'rgb(150 185 250 / .34)', still: '#5a7ec4', hair: 'rgb(140 175 245 / .55)', idle: 'rgb(140 176 246 / .5)', line2: 'rgb(38 44 92 / .62)', rest: '#8b86ff', ready: '#22c3ff', empty: '#16264f', outline: '#ffffff', main: '#ff5490', also: '#ffcf66' };
export const HEAT = ['#6f93d8', '#ffcf66', '#ff9b57', '#ff5490'];   // untrained, 1-7, 8-15, 16 or more sets
const T = (name, c) => ({ name, c });
export const THEMES = {
  green: T(['Zelena', 'Green'], { ground: '#14261D', skin: '#1F3A2C', rim: '#4A6B57', still: '#294838', hair: '#0B1711', idle: '#34543F', rest: '#5E8A64', ready: '#B5D99C', empty: '#14261D', outline: '#F1EFE2',
    hink: '#F7F5EC', hmuted: '#BCCABD', lead: '#B5D99C', deep: '#2B5B3C', tint: '#F0F4EC', pill: '#DDE8D6', ink: '#16211A', muted: '#566259', line: '#DDE3D9' }),
  beige: T(['Bež', 'Beige'], { ground: '#EADFCF', skin: '#F7F0E5', rim: '#B79F80', still: '#EADCC8', hair: '#5B4430', idle: '#DCC9AF', rest: '#C49A6C', ready: '#7F4F2B', empty: '#FFFFFF', outline: '#5B3A21',
    hink: '#2E2118', hmuted: '#655243', lead: '#7A4B28', deep: '#7A4B28', tint: '#F8F2E9', pill: '#EBDCC8', ink: '#2E2118', muted: '#6A5A4D', line: '#E9DFD2' }),
  sweet: T(['Sladko roza', 'Sweet pink'], { ground: '#FFC9DC', skin: '#FFF1F6', rim: '#EE8FB2', still: '#FFDCE8', hair: '#8F1546', idle: '#FFBFD5', rest: '#F58BB3', ready: '#D92B66', empty: '#FFFFFF', outline: '#8F1546',
    hink: '#4A0F28', hmuted: '#752A48', lead: '#A5184E', deep: '#C2255F', tint: '#FFF0F5', pill: '#FFD9E6', ink: '#2D131E', muted: '#70525E', line: '#F6DCE6' }),
  rose: T(['Simple roza', 'Simple pink'], { ground: '#F5E6E7', skin: '#FFFFFF', rim: '#CDA2A9', still: '#F6EAEB', hair: '#6E3440', idle: '#EBD5D8', rest: '#D9A3AC', ready: '#A9515F', empty: '#FFFFFF', outline: '#6E3440',
    hink: '#332225', hmuted: '#6B5357', lead: '#99495A', deep: '#99495A', tint: '#FAF2F3', pill: '#F3DCDF', ink: '#2B2022', muted: '#68585B', line: '#EEE2E3' }),
};
export const C = { white: '#FFFFFF', ...THEMES.green.c };
export function setTheme(id) { Object.assign(C, (THEMES[id] || THEMES.green).c); }
