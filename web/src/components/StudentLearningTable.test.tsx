import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect, it, vi} from 'vitest';
import type {Rpc} from '../session/backend';
import {StudentLearningTable} from './StudentLearningTable';

it('requires one centre, distinguishes a recorded zero, and delegates search and sorting', async () => {
  const user = userEvent.setup();
  const rpc = vi.fn(async () => ({total: 2, rows: [
    {id: '1', student_id: 'ST_1', full_name: 'Asha', grade_label: '5', shift_code: 'Morning', quarter: 2, score: 0, max_score: 25},
    {id: '2', student_id: 'ST_2', full_name: 'Ravi', grade_label: '5', shift_code: 'Evening', quarter: 2, score: null, max_score: 25},
  ]}));
  const props = {rpc: rpc as Rpc, kind: 'assessment' as const, year: 'year', round: 2, shift: null, grade: null, gender: null, refreshKey: 0};
  const {rerender} = render(<StudentLearningTable {...props} centre={null} />);
  expect(screen.getByText('Select one centre to view student records.')).toBeVisible();
  expect(rpc).not.toHaveBeenCalled();
  rerender(<StudentLearningTable {...props} centre="centre" />);
  expect(await screen.findByText('0 / 25')).toBeVisible();
  expect(screen.getByText('Not recorded')).toBeVisible();
  fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'Asha'}});
  await waitFor(() => expect(rpc).toHaveBeenLastCalledWith('student_learning_page', expect.objectContaining({p_centre: 'centre', p_query: 'Asha', p_round: 2})));
  await user.click(screen.getByRole('button', {name: /Marks/}));
  await waitFor(() => expect(rpc).toHaveBeenLastCalledWith('student_learning_page', expect.objectContaining({p_sort: 'score'})));
});

it('keeps attendance names visible without displaying permanent IDs', async () => {
  const rpc = vi.fn(async () => ({total: 1, rows: [{id:'child', student_id:'ST_PRIVATE', full_name:'Asha', grade_label:'5', shift_code:'Evening', present:2, absent:1, leave:0}]}));
  render(<StudentLearningTable rpc={rpc as Rpc} kind="attendance" centre="centre" year="year" month="2026-11" shift={null} grade={null} gender={null} refreshKey={0} />);
  expect(await screen.findByText('Asha')).toBeVisible();
  expect(screen.queryByText('ST_PRIVATE')).not.toBeInTheDocument();
});
