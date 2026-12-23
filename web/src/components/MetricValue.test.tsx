import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {MetricValue, metricBand} from './MetricValue';

describe('display-only metric bands', () => {
  it.each([[0,0],[8,0],[8.5,0],[9,1],[15,1],[15.9,1],[16,2],[20,2],[20.9,2],[21,3],[25,3]])('bands score %s without rounding', (value, band) => {
    expect(metricBand(value, 'score')).toBe(band);
  });
  it.each([[0,0],[14,0],[15,1],[16,2],[20,2],[21,3],[31,3],[365,3]])('bands %s present days', (value, band) => {
    expect(metricBand(value, 'days')).toBe(band);
  });
  it.each([null, undefined, NaN, Infinity, -1])('does not band an unknown/invalid value %s', value => {
    expect(metricBand(value, 'score')).toBeNull();
    expect(metricBand(value, 'days')).toBeNull();
  });
  it('rejects scores outside the scale and fractional day counts', () => {
    expect(metricBand(26, 'score')).toBeNull();
    expect(metricBand(15.5, 'days')).toBeNull();
  });
  it('updates colours on new values while retaining the visible number and missing label', () => {
    const view = render(<MetricValue value={0}>0 / 25</MetricValue>);
    expect(screen.getByText('0 / 25')).toHaveClass('bg-red-100', 'text-red-900');
    view.rerender(<MetricValue value={25}>25 / 25</MetricValue>);
    expect(screen.getByText('25 / 25')).toHaveClass('bg-green-800', 'text-white');
    view.rerender(<MetricValue value={null}>Not recorded</MetricValue>);
    expect(view.container.querySelector('span')).toBeNull();
    expect(screen.getByText('Not recorded')).toBeVisible();
  });
});
