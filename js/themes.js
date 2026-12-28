// Spalvų deriniai. Juvelyras pasirenka skydelyje.
export const THEMES = {
  electric: { name: 'Juoda, balta, elektrinė žalia', bg: '#ffffff', soft: '#eceeec', paper: '#ffffff', ink: '#050505', muted: '#5c615d', line: '#d3d7d4', accent: '#00f050', deep: '#050505', glow: '#00f050' },
  rose:     { name: 'Rožinis kvarcas', bg: '#f8ebee', soft: '#efcfd8', paper: '#fffafb', ink: '#3c1024', muted: '#80596a', line: '#e3c8d0', accent: '#a62a58', deep: '#4d0f2b', glow: '#ffd9e2' },
  emerald:  { name: 'Smaragdas', bg: '#e9f3ee', soft: '#c3dfd3', paper: '#fafdfb', ink: '#0b302a', muted: '#4d6f66', line: '#c2d8ce', accent: '#0c7460', deep: '#0a3d35', glow: '#d5f5e6' },
  sapphire: { name: 'Safyras', bg: '#eaf0fa', soft: '#c5d5f0', paper: '#fafcff', ink: '#13203f', muted: '#56658a', line: '#c7d3e8', accent: '#2b52ad', deep: '#13265c', glow: '#d9e6ff' },
  amethyst: { name: 'Ametistas', bg: '#f2ecf9', soft: '#dac8f0', paper: '#fdfbff', ink: '#2a1545', muted: '#6d5a87', line: '#d8cae8', accent: '#7538ac', deep: '#371a5e', glow: '#ecdcff' },
  pearl:    { name: 'Perlas ir auksas', bg: '#f1f1f3', soft: '#dedbdc', paper: '#ffffff', ink: '#25222a', muted: '#6a656f', line: '#d5d2d8', accent: '#86621f', deep: '#2c2833', glow: '#fff1cf' }
};
export const DEFAULT_THEME = 'electric';
let current = THEMES[DEFAULT_THEME];
export const theme = () => current;
export function applyTheme(id) {
  id = THEMES[id] ? id : DEFAULT_THEME;
  current = THEMES[id];
  document.documentElement.dataset.theme = id;
  for (const [k, v] of Object.entries(current)) if (k !== 'name') document.documentElement.style.setProperty('--' + k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', current.bg);
}
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
