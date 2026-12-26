/** The strokes of public/icon.svg, in drawing order. "gap" strokes take the background color. */
export const monogram: [path: string, ink: "ember" | "parchment" | "gap", width: number][] = [
  ["M44 69 62 31 80 69 M51 56h22", "ember", 5],
  ["M23 69V31l16 23 16-23v38", "gap", 9],
  ["M23 69V31l16 23 16-23v38", "parchment", 5],
  ["M51 56h10", "gap", 9],
  ["M49 56h24", "ember", 5],
];
