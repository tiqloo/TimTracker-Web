// Shared building blocks of the colourful dashboard design (GitHub #59 and
// follow-ups). Every tab uses the same chips, tints and colour meanings so
// the portal reads as one system:
//   brand          -> page accent, hero cards, active chips
//   chart-project  -> project time (orange)
//   chart-standard -> unassigned time (blue)
//   success / warning -> key-figure tints
// Colours are derived from theme tokens with color-mix, so light and dark
// mode follow automatically.

export const chipBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors duration-150";
export const chipIdle = "border-line text-text-secondary hover:border-foreground/30 hover:text-foreground";
export const chipActive = "border-brand bg-brand text-white";
// For a native <select>: a white-on-brand fill would also colour the
// browser's option list, so an active select uses the soft brand tint.
export const chipSelected = "border-brand bg-brand-soft text-brand";

export type ColorToken =
  | "--brand"
  | "--chart-project"
  | "--chart-standard"
  | "--success"
  | "--warning"
  | "--danger";

/** Soft background tint of a theme colour (works in light and dark mode). */
export function tint(token: ColorToken, percent: number): string {
  return `color-mix(in srgb, var(${token}) ${percent}%, var(--surface))`;
}

/** Readable text colour in the same hue as `tint(token, …)`. */
export function ink(token: ColorToken): string {
  return `color-mix(in srgb, var(${token}) 75%, var(--foreground))`;
}
