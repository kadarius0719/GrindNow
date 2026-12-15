/** Each workout in a plan gets a bumper-plate colour, in plan order. */
const PLATES = [
  "var(--color-plate-blue)", "var(--color-plate-red)", "var(--color-plate-yellow)",
  "var(--color-plate-green)", "var(--color-plate-teal)", "var(--color-plate-plum)",
];
export const plateFor = (index: number) => PLATES[index % PLATES.length];

/** Readable text on an accent colour (WCAG relative luminance). */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  // Pick whichever text colour gives more contrast (ink's luminance is about 0.012).
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (L + 0.05) / (0.012 + 0.05) > 1.05 / (L + 0.05) ? "#141C2B" : "#FFFFFF";
}

/** Text on a plate colour: dark on yellow, white on the rest. */
export const plateInk = (color: string) => (color.includes("yellow") ? "#141C2B" : "#FFFFFF");

/** "Push" → "P", "Full Body A" → "FA", "Strength B" → "SB", "Easy Run" → "E". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const last = words[words.length - 1];
  return words.length > 1 && last.length <= 2 ? (words[0][0] + last).toUpperCase() : words[0][0].toUpperCase();
}
