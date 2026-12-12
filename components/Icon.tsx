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
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  close: "M6 6l12 12 M18 6L6 18",
  pause: "M8 5v14 M16 5v14",
  play: "M7 4l13 8-13 8z",
  eye: "M2 12q10-15 20 0-10 15-20 0 M15 12a3 3 0 11-6 0 3 3 0 016 0",
  expand: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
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
