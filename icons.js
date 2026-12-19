// Shared by the static page generator and the interactive graph.
const symbols = {
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
  shrink: "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5",
  share:
    "M8 9H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3M12 15V2m-4 4 4-4 4 4",
  locate:
    "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  folder:
    "M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18",
  dots: "M5 12h.6m6.1 0h.6m6.1 0h.6",
  coffee:
    "M3 8h14v6a6 6 0 01-6 6H9a6 6 0 01-6-6ZM17 9h2a3 3 0 010 6h-2M6 2v2m4-2v2m4-2v2",
  bookmark: "M6 3h12a1 1 0 011 1v17l-7-4.2L5 21V4a1 1 0 011-1Z",
  search: "M16 16L21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z",
  menu: "M3 6H21M3 12H21M3 18H21",
  close: "M6 6L18 18M6 18L18 6",
  archive: "M3 4h18v5H3zM5 9v11h14V9m-9 4h4",
  map: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
  camera:
    "M2 8q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  chart: "M4 20V11m5 9V4m6 16v-7m5 7V7",
  building: "M4 21V3h11v18M15 10h5v11M8 7h3m-3 4h3m-3 4h3M2 21h20",
  shield: "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6",
  home: "M2 10L12 2l10 8m-18-1v12h6v-7h4v7h6V9",
  cloud: "M6 18a4 4 0 010-8 6 6 0 0112 0 4 4 0 010 8Z",
  bag: "M4 7h16l1 14H3zM8 10V6a4 4 0 018 0v4",
  law: "M2 9L12 3l10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z",
  history: "M3 11a9 9 0 1 1 1.4 6M3 5v6h6M12 7v5l4 2",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6v15",
  file: "M5 2h10l5 5v15H5zM14 2v6h6M9 12h7m-7 4h4",
  eye: "M1 12Q12-3 23 12 12 27 1 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  check: "M3 13l6 6 12-13",
  scan: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  data: "M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0",
  gallery: "M3 4h18v16H3zM3 17l5-6 5 5 3-3 5 5M15 8h.5",
  network:
    "M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10.5 8L6 15M13.5 8L18 15M8 18h8",
  motion: "M4 12h4l3-8 3 16 3-8h4",
  pause: "M8 5v14m8-14v14",
  fit: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M10 12h4",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  back: "M20 12H4m7-7-7 7 7 7",
  next: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  filter: "M3 7h6m5 0h7M3 17h9m5 0h4M9 5v4m8 6v4",
  list: "M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1",
};
function icon(key) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${symbols[key]}"/></svg>`;
}
if (typeof module !== "undefined") module.exports = icon;
