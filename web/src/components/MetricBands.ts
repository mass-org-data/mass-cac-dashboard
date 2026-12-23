/** Display-only bands. Missing/invalid observations never acquire a zero band. */
export function metricBand(value: number | null | undefined, kind: 'score' | 'days'): number | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  if (kind === 'score') return value > 25 ? null : value < 9 ? 0 : value < 16 ? 1 : value < 21 ? 2 : 3;
  if (!Number.isInteger(value)) return null;
  return value < 15 ? 0 : value === 15 ? 1 : value < 21 ? 2 : 3;
}


/** Text-only bands; keep the normal row backgrounds and unknown-value styling. */
export function metricRowClassName(value: number | null | undefined, kind: 'score' | 'days' = 'score'): string | undefined {
  const band = metricBand(value, kind);
  if (band === null) return undefined;
  const tone = ['text-red-700', 'text-orange-800', 'text-green-700', 'text-green-950'][band];
  return `${tone} [&_td_span]:text-inherit [&_td_button]:text-inherit [&_td_input]:text-inherit`;
}
