const shapes = {
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  report: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>',
  settings:
    '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  bars: '<path d="M5 20v-7M12 20V5M19 20v-11"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.700 3 5.500"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  alert: '<path d="M12 4 2.500 20h19zM12 10v4M12 17h.01"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H5a1 1 0 0 0-1 1v11"/>',
};

export function icon(name, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
}

/** The mark is the minute bar itself: used pieces, then what is left. */
export const logo =
  '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="8" fill="#0f5c4c"/><path fill="#fff" d="M6 9h3v12H6zM10.500 9h5v12h-5z"/><path fill="#fff" fill-opacity=".4" d="M17 9h7v12h-7z"/></svg>';
