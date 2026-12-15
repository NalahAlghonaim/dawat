const paths = {
  pen: "M5 19l1-5L16 4a2 2 0 013 3L9 17z M14 6l4 4",
  photo: "M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 8.5h.01",
  video: "M3 6h13v12H3z M16 10l5-3v10l-5-3",
  web: "M3 4h18v16H3z M3 9h18 M6 6.5h.01 M9 6.5h.01",
  upload: "M12 15V3 M7 8l5-5 5 5 M4 16v4h16v-4",
  save: "M4 4h13l3 3v13H4z M8 4v6h8V4 M8 20v-6h8v6",
  download: "M12 3v12 M7 10l5 5 5-5 M4 17v3h16v-3",
  globe:
    "M21 12a9 9 0 11-18 0 9 9 0 0118 0 M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18",
  check: "M4 12l5 5L20 6",
  send: "M21 3L10 14 M21 3l-7 18-4-7-7-4z",
  link: "M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1 M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1",
  chat: "M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-3.9-1z",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8z M2 21a7 7 0 0114 0 M16 3.5a4 4 0 010 7.5 M18 14a6 6 0 014 7",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  close: "M6 6l12 12 M18 6L6 18",
  pause: "M8 5v14 M16 5v14",
  play: "M7 4l13 8-13 8z",
  eye: "M2 12q10-15 20 0-10 15-20 0 M15 12a3 3 0 11-6 0 3 3 0 016 0",
  expand: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  sparkle: "M12 3c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7z M19 15c.3 1.7.9 2.3 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.2 2.2-.8 2.5-2.5z",
  text: "M5 6V4h14v2 M12 4v16 M9 20h6",
  shapes: "M10 7a4 4 0 11-8 0 4 4 0 018 0 M14 3h7v7h-7z M8 14l5 7H3z M17.5 14l3.5 3.5-3.5 3.5-3.5-3.5z",
  layers: "M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  paper: "M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h5",
  envelope: "M3 6h18v12H3z M3 6l9 7 9-7",
  music: "M9 18V5l11-2v13 M9 18a3 3 0 11-6 0 3 3 0 016 0 M20 16a3 3 0 11-6 0 3 3 0 016 0",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18z M12 11v6 M12 7.5h.01",
  undo: "M9 14L4 9l5-5 M4 9h10a6 6 0 010 12h-3",
  redo: "M15 14l5-5-5-5 M20 9H10a6 6 0 000 12h3",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13",
  copy: "M8 8h12v12H8z M4 16V4h12",
  up: "M12 19V5 M6 11l6-6 6 6",
  down: "M12 5v14 M6 13l6 6 6-6",
  lock: "M6 11h12v10H6z M9 11V7a3 3 0 016 0v4",
  unlock: "M6 11h12v10H6z M9 11V7a3 3 0 015.8-1",
  hide: "M3 3l18 18 M10.6 6.1Q11.3 6 12 6c5 0 8.5 3.5 10 6-.6 1-1.4 2-2.4 3 M6.6 6.6C4.6 8 3 10 2 12c2 3.5 5.5 6 10 6 1.5 0 2.9-.3 4.1-.8",
  magnet: "M6 3v8a6 6 0 0012 0V3h-4v8a2 2 0 01-4 0V3z M6 7h4 M14 7h4",
  plus: "M12 5v14 M5 12h14",
  flip: "M12 3v18 M8 7L3 17h5z M16 7l5 10h-5z",
  wand: "M4 20L16 8 M14 6l4 4 M19 3v4 M17 5h4 M8 3v2 M7 4h2",
  flower:
    "M12 12C-2 4 12-3 12 12c0-15 14-8 0 0 14-8 14 8 0 0 14 8 0 15 0 0 0 15-14 8 0 0-14 8-14-8 0 0",
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
