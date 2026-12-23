import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it, vi} from 'vitest';
import {EntryDialog} from './EntryDialog';
import type {AssessmentsService} from './service';
import type {References} from '../session/backend';

const year = {id: 'y1', starts_on: '2026-04-01', ends_before: '2027-04-01'};
const refs: References = {
  academic_years: [year],
  assessment_periods: [{id: 'p3', academic_year_id: 'y1', quarter: 3}],
  assessment_definitions: [{id: 'd3', period_id: 'p3', max_score: 25}],
};

it.each(['Leadership', 'Cluster Officer'])('requires an explicit valid centre after a new search for %s', async role => {
  const user = userEvent.setup();
  const service = {roster: vi.fn(async () => []), saved: vi.fn(async () => new Map())} as unknown as AssessmentsService;
  render(<EntryDialog service={service} refs={refs} year={year} centres={[{id: 'c1', label: 'Centre One'}, {id: 'c2', label: 'Centre Two'}]} leadership={role === 'Leadership'} today="2026-11-14" enabled onSaved={vi.fn()} onClose={vi.fn()} />);
  const lookup = screen.getByRole('combobox', {name: 'Centre / village'});
  await user.click(lookup);
  await user.type(lookup, 'one');
  await user.click(screen.getByRole('option', {name: 'Centre One'}));
  await user.selectOptions(screen.getByLabelText('Shift'), 'Morning');
  await user.type(screen.getByLabelText('Assessment date'), '2026-11-14');
  expect(screen.getByRole('button', {name: 'Continue'})).toBeEnabled();
  await user.click(lookup);
  await user.type(lookup, 'missing');
  expect(screen.getByText('No matching centres')).toBeVisible();
  expect(screen.getByRole('button', {name: 'Continue'})).toBeDisabled();
  expect(service.roster).not.toHaveBeenCalled();
  await user.clear(lookup);
  await user.type(lookup, 'two');
  await user.keyboard('{Enter}');
  expect(lookup).toHaveValue('Centre Two');
  await user.click(screen.getByRole('button', {name: 'Continue'}));
  expect(service.roster).toHaveBeenCalledWith('c2', '2026-11-14');
  expect(service.roster).not.toHaveBeenCalledWith('c1', expect.anything());
});

describe('Assessment entry dialog', () => {
  it('highlights the student row containing an invalid mark', async () => {
    const user = userEvent.setup();
    const service = {
      roster: vi.fn(async () => [{enrolment: 'e1', child: 'c1', studentId: 'S1', name: 'Asha', grade: '4', shift: 'Morning', gender: 'Girl'}]),
      saved: vi.fn(async () => new Map()),
      save: vi.fn(async () => undefined),
    } as unknown as AssessmentsService;
    render(<EntryDialog service={service} refs={refs} year={year} centres={[{id: 'c1', label: 'Centre 01'}]} teacher today="2026-11-14" enabled onSaved={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('Centre 01')).toBeVisible();
    expect(screen.queryByRole('combobox', {name: 'Centre / village'})).not.toBeInTheDocument();
    expect(screen.getByRole('button', {name: 'Continue'})).toBeDisabled();
    await user.selectOptions(screen.getByLabelText('Shift'), 'Morning');
    await user.type(screen.getByLabelText('Assessment date'), '2026-11-14');
    await user.click(screen.getByRole('button', {name: 'Continue'}));
    const marks = await screen.findByLabelText('Marks for Asha');
    await user.type(marks, '26');
    await user.click(screen.getByRole('button', {name: 'Save assessment'}));
    expect(screen.getByRole('alert')).toHaveTextContent('Marks must be 0–25.');
    expect(marks).toHaveAttribute('aria-invalid', 'true');
    expect(within(marks.closest('tr')!).getByText('Asha')).toBeInTheDocument();
    expect(marks.closest('tr')).toHaveClass('bg-bad-soft');
    expect(service.save).not.toHaveBeenCalled();
  });
});

it('shows immediate invalid-mark feedback only for Leadership and clears it when corrected', async () => {
  const user = userEvent.setup();
  const service = {roster: vi.fn(async () => [{enrolment: 'e1', child: 'c1', studentId: 'S1', name: 'Asha', grade: '4', shift: 'Morning', gender: 'Girl'}]), saved: vi.fn(async () => new Map()), save: vi.fn()} as unknown as AssessmentsService;
  render(<EntryDialog service={service} refs={refs} year={year} centres={[{id:'c1',label:'Centre 01'}]} leadership today="2026-11-14" enabled edit={{centre:'c1',shift:'Morning',quarter:3,date:'2026-11-14'}} onSaved={vi.fn()} onClose={vi.fn()} />);
  const marks = await screen.findByLabelText('Marks for Asha');
  await user.type(marks, '26');
  expect(screen.getByText('Enter a number between 0 and 25.')).toBeVisible();
  expect(service.save).not.toHaveBeenCalled();
  await user.clear(marks);
  await user.type(marks, '25');
  expect(screen.queryByText('Enter a number between 0 and 25.')).not.toBeInTheDocument();
  expect(marks.closest('tr')).toHaveClass('text-green-950');
  await user.clear(marks);
  expect(marks.closest('tr')).toHaveClass('odd:bg-white');
  await user.type(marks, '0');
  expect(marks.closest('tr')).toHaveClass('text-red-700');
});
