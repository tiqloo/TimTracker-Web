import { ink, tint, type ColorToken } from "@/lib/ui/colorful";

// Shared tinted key-figure card (label, big mono value, optional caption).
export function StatCard({
  token,
  label,
  value,
  caption,
  swatch,
}: {
  token: ColorToken;
  label: string;
  value: string;
  caption?: string;
  /** Show a small colour square in front of the label (for Projekt / Nicht zugeordnet). */
  swatch?: boolean;
}) {
  return (
    <div className="rounded-xl px-4 py-3" style={{ background: tint(token, 14) }}>
      <p className="flex items-center gap-1.5 text-xs" style={{ color: ink(token) }}>
        {swatch && <span aria-hidden="true" className="inline-block size-2 rounded-sm" style={{ background: `var(${token})` }} />}
        {label}
      </p>
      <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums">{value}</p>
      {caption && <p className="text-xs" style={{ color: ink(token) }}>{caption}</p>}
    </div>
  );
}
