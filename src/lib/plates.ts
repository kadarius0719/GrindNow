/** Each workout in a plan gets a bumper-plate colour, in plan order. */
const PLATES = ["var(--color-plate-blue)", "var(--color-plate-red)", "var(--color-plate-yellow)", "var(--color-plate-green)"];
export const plateFor = (index: number) => PLATES[index % PLATES.length];

/** Readable text on an accent colour (WCAG relative luminance). */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#141C2B" : "#FFFFFF";
}
