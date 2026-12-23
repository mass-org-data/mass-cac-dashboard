/** Display-only bands. Missing/invalid observations never acquire a zero band. */
export function metricBand(value: number | null | undefined, kind: 'score' | 'days'): number | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  if (kind === 'score') return value > 25 ? null : value < 9 ? 0 : value < 16 ? 1 : value < 21 ? 2 : 3;
  if (!Number.isInteger(value)) return null;
  return value < 15 ? 0 : value === 15 ? 1 : value < 21 ? 2 : 3;
}


/** Unknown values return no colour so DataTable keeps its usual striping. */
export function metricRowClassName(value: number | null | undefined, kind: 'score' | 'days' = 'score'): string | undefined {
  const band = metricBand(value, kind);
  if (band === null) return undefined;
  return [
    'bg-red-100 text-red-900',
    'bg-orange-100 text-orange-900',
    'bg-green-100 text-green-900',
    'bg-green-800 text-white [&_td_span]:text-inherit [&_td_button]:bg-transparent [&_td_button]:text-inherit [&_td_button:hover]:bg-green-900',
  ][band];
}
