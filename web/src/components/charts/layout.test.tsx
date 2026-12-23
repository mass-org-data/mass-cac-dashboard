import {act, render, screen} from '@testing-library/react';
import {afterEach, expect, it, vi} from 'vitest';
import {ColumnChart} from './ColumnChart';
import {GroupedColumnChart} from './GroupedColumnChart';

afterEach(() => vi.restoreAllMocks());

it('fills the measured column chart width, responds to resizing and retains unknown versus zero', () => {
  let width = 900;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({width}) as DOMRect);
  render(<ColumnChart fillContainer description="Monthly visits" items={[{label: 'Apr', value: 0}, {label: 'May', value: null}, {label: 'Jun', value: 17}]} />);
  const chart = screen.getByRole('img');
  expect(chart).toHaveAttribute('viewBox', '0 0 900 278');
  expect(chart).toHaveAccessibleName(/Apr 0, May not recorded, Jun 17/);
  expect(chart.querySelectorAll('rect')).toHaveLength(2);
  expect(chart.querySelector('rect')).toHaveAttribute('height', '0');
  width = 500;
  act(() => window.dispatchEvent(new Event('resize')));
  expect(chart).toHaveAttribute('viewBox', '0 0 500 278');
});

it.each([1,2,5])('distributes %s year groups across the whole plot and preserves series values', count => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({width: 900} as DOMRect);
  render(<GroupedColumnChart compact axis="Students" description="Morarji years" series={['Training', 'Applied', 'Appeared', 'Passed']} items={Array.from({length: count}, (_, i) => ({label: `Year ${i}`, values: [20, 10, 0, null]}))} />);
  const chart = screen.getByRole('img');
  const positions = Array.from(chart.querySelectorAll('text')).filter(node => node.textContent?.startsWith('Year')).map(node => Number(node.getAttribute('x')));
  expect((positions[0]! + positions.at(-1)!) / 2).toBeCloseTo((44 + 900 - 12) / 2);
  expect(chart.querySelectorAll('rect')).toHaveLength(count * 3);
  expect(chart).toHaveAccessibleName(/Training 20, Applied 10, Appeared 0, Passed not recorded/);
});
