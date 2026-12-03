const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m8 16 2-6 6-2-2 6z"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2.5 2 2.5 6 0 8m3-11c4.8 4 4.8 10 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
  book: '<path d="M3 5c3.5-1.5 6.5-1 9 1 2.5-2 5.5-2.5 9-1v14c-3-1.2-6.5-.8-9 1-2.6-1.8-6-2.2-9-1zM12 6v14"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  journal:
    '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18m3-13h5m-5 4h5 M3 7h4m-4 5h4m-4 5h4"/>',
  record:
    '<path d="m12 2 8 4v7c0 4-5 7-8 9-3-2-8-5-8-9V6z"/><path d="m12 7 1.5 3 3.5.6-2.5 2.4.6 3.5-3.1-1.6-3.1 1.6.6-3.5L7 10.6l3.5-.6z"/>',
  star: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  ring: '<ellipse cx="12" cy="12" rx="7.5" ry="9.5" transform="rotate(33 12 12)"/><path d="m4 18 4-2m8-8 4-2"/>',
  wing: '<path d="m12 19-2-7L2 6l8 1 2 3 2-3 8-1-8 6zM4 10l4 3m12-3-4 3"/>',
  echo: '<circle cx="12" cy="12" r="1.4"/><path d="M8 7a6 6 0 0 0 0 10m8-10a6 6 0 0 1 0 10M5 4a10 10 0 0 0 0 16M19 4a10 10 0 0 1 0 16"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  dome: '<path d="M3 18h18M5 17v-3a7 7 0 0 1 14 0v3M12 4v3m-6 4h12M4 21h16"/>',
  wind: '<path d="M2 9h12c4 0 4-6 0-6-1 0-2 1-2 2M2 13h16c4 0 4-5 1-5M4 17h8c4 0 4 5 1 5"/>',
  water: '<path d="M12 2s-7 8.5-7 13a7 7 0 0 0 14 0c0-4.5-7-13-7-13zM9 16c.5 2 2 3 4 3"/>',
  stars:
    '<path d="m4 15 6-8 7 4 4-7"/><circle cx="4" cy="15" r="2"/><circle cx="10" cy="7" r="2"/><circle cx="17" cy="11" r="2"/><circle cx="21" cy="4" r="1.5"/>',
  camp: '<path d="m2 19 10-15 10 15zM12 9l4.5 10h-9z"/>',
  archive: '<path d="M3 4h18v4H3zM5 8v12h14V8m-10 4h6"/>',
  mirrors: '<path d="m12 2 6 8-6 8-6-8zM12 18v3m-5 0h10M2 10h4m12 0h4"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  jump: '<path d="M12 20V4m-6 6 6-6 6 6M3 20h4m10 0h4"/>',
  run: '<circle cx="15" cy="5" r="2"/><path d="m9 12 3-5 4 5h4M5 10l4-1m3 2-1 4-5 5m6-6 4 2 1 4"/>',
  hand: '<path d="M8 13V5c0-2 3-2 3 0v6-8c0-2 3-2 3 0v8-6c0-2 3-2 3 0v7-4c0-2 3-2 3 0v7c0 5-3.5 7-7.5 7-3 0-5-2-6.5-4l-3-5c-1-2 1.5-3 3-1z"/>',
  save: '<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  arrow: '<path d="m12 3 7 13-7-3-7 3z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
export function icon(name, cls = '') {
  return (
    '<svg class="icon ' +
    cls +
    '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || paths.compass) +
    '</svg>'
  );
}
export const siteIcon = (key) =>
  ({
    dome: 'dome',
    race: 'ring',
    camp: 'camp',
    archive: 'archive',
    mirrors: 'mirrors',
    wind: 'wind',
    water: 'water',
    stars: 'stars',
  })[key] || 'echo';
