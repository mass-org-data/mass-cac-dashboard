import type {ReactNode} from 'react';

const tones = ['bg-red-100 text-red-900', 'bg-orange-100 text-orange-900', 'bg-green-100 text-green-900', 'bg-green-800 text-white'];

/** Display-only bands. Missing/invalid observations never acquire a zero band. */
export function metricBand(value: number | null | undefined, kind: 'score' | 'days'): number | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  if (kind === 'score') return value > 25 ? null : value < 9 ? 0 : value < 16 ? 1 : value < 21 ? 2 : 3;
  if (!Number.isInteger(value)) return null;
  return value < 15 ? 0 : value === 15 ? 1 : value < 21 ? 2 : 3;
}

export function MetricValue({value, kind = 'score', children}: {value: number | null | undefined; kind?: 'score' | 'days'; children: ReactNode}) {
  const band = metricBand(value, kind);
  return band === null ? <>{children}</> : <span className={`inline-block rounded px-2 py-1 font-semibold tabular-nums ${tones[band]}`}>{children}</span>;
}
