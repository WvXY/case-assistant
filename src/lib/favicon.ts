/** Only locally defined icons are offered. No remote images or user-supplied SVG. */
export const ICONS = [
  { name: 'Envelope', color: '#3155b4', path: 'M3 5h18v14H3z M3 6l9 7 9-7' },
  { name: 'Chat', color: '#08785b', path: 'M4 4h16v12H9l-5 4z M8 9h8 M8 12h4' },
  { name: 'Check', color: '#7046b4', path: 'M4 12l5 5 11-11' },
  { name: 'Lightning', color: '#bc491c', path: 'M14 2L4 14h7l-1 8 10-12h-7z' },
  { name: 'Notes', color: '#384454', path: 'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3' },
];

export function getFavicon(name?: string) {
  const icon = ICONS.find(i => i.name === name);
  if (!icon) return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${icon.color}"/><path d="${icon.path}" fill="none" stroke="white" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
