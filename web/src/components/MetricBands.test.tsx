import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {metricRowClassName, metricBand} from './MetricBands';
import {DataTable} from './DataTable';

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
  it('updates the complete row and removes colour when its value becomes unknown', () => {
    const columns = [{id:'name',header:'Name',value:(r: {id:string;score:number|null}) => r.id}, {id:'score',header:'Score',value:(r: {id:string;score:number|null}) => r.score}];
    const table = (score:number|null) => <DataTable caption="Performance" columns={columns} data={[{id:'Learner',score}]} getRowId={r => r.id} rowClassName={r => metricRowClassName(r.score)} />;
    const view = render(table(0));
    expect(screen.getByText('Learner').closest('tr')).toHaveClass('bg-red-100', 'text-red-900');
    expect(screen.getByText('Learner').closest('tr')).not.toHaveClass('odd:bg-white');
    view.rerender(table(25));
    expect(screen.getByText('Learner').closest('tr')).toHaveClass('bg-green-800', 'text-white');
    view.rerender(table(null));
    expect(screen.getByText('Learner').closest('tr')).toHaveClass('odd:bg-white', 'even:bg-paper');
    expect(screen.getByText('Learner').closest('tr')).not.toHaveClass('bg-red-100', 'bg-green-800');
  });
});
