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
  expect(screen.getByText('0 / 25').closest('tr')).toHaveClass('text-red-700');
  expect(screen.getByText('Not recorded')).toBeVisible();
  expect(screen.getByText('Not recorded').closest('tr')).not.toHaveClass('text-red-700');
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
  expect(screen.getByText('2', {exact:true}).closest('tr')).toHaveClass('text-red-700');
  expect(screen.getByText('1', {exact:true})).not.toHaveClass('text-red-700'); // absent days are not present days
});

it('pages all selected authorised centres on the server and shows the centre column', async () => {
  const user = userEvent.setup();
  const rpc = vi.fn(async () => ({total: 21, rows: [{id:'e2:d1', student_id:'ST_2', full_name:'Ravi', centre_id:'c2', centre_label:'Centre Two', grade_label:'5', shift_code:'Evening', quarter:2, score:null, max_score:25}]}));
  const props = {rpc:rpc as Rpc, kind:'assessment' as const, year:'year', round:2, shift:null, grade:null, gender:null, refreshKey:0, allCentresSupported:true};
  const {rerender} = render(<StudentLearningTable {...props} centre={null} centres={['c1','c2']} />);
  expect(await screen.findByText('Centre Two')).toBeVisible();
  expect(screen.getByText('Not recorded')).toBeVisible();
  expect(rpc).toHaveBeenLastCalledWith('student_learning_page_v2',expect.objectContaining({p_centres:['c1','c2'],p_offset:0,p_limit:10}));
  await user.click(screen.getByRole('button',{name:'Next page'}));
  await waitFor(()=>expect(rpc).toHaveBeenLastCalledWith('student_learning_page_v2',expect.objectContaining({p_offset:10})));
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Centre Two'}});
  await waitFor(()=>expect(rpc).toHaveBeenLastCalledWith('student_learning_page_v2',expect.objectContaining({p_query:'Centre Two',p_offset:0})));
  await user.click(screen.getByRole('button',{name:/^Centre,/}));
  await waitFor(()=>expect(rpc).toHaveBeenLastCalledWith('student_learning_page_v2',expect.objectContaining({p_sort:'centre'})));
  rerender(<StudentLearningTable {...props} centre="c1" centres={['c1']} />);
  await waitFor(()=>expect(rpc).toHaveBeenLastCalledWith('student_learning_page_v2',expect.objectContaining({p_centres:['c1'],p_offset:0,p_query:''})));
});

it('does not turn an empty filtered selection into an unrestricted read', async () => {
  const rpc=vi.fn(async()=>({total:0,rows:[]}));
  render(<StudentLearningTable rpc={rpc as Rpc} kind="attendance" centre={null} centres={[]} allCentresSupported year="year" month="2026-11" shift={null} grade={null} gender={null} refreshKey={0} />);
  await waitFor(()=>expect(rpc).toHaveBeenCalledWith('student_learning_page_v2',expect.objectContaining({p_centres:[]})));
});

it('keeps the search editable after no matches and restores rows when cleared', async () => {
  const user=userEvent.setup();
  const rpc=vi.fn(async (_name:string,args:Record<string,unknown>)=>args.p_query ? {total:0,rows:[]} : {total:1,rows:[{id:'e1',student_id:'ST_1',full_name:'Asha',centre_label:'Centre One',grade_label:'4',shift_code:'Morning',present:0,absent:1,leave:0}]});
  render(<StudentLearningTable rpc={rpc as Rpc} kind="attendance" centre={null} centres={['c1','c2']} allCentresSupported year="year" month="2026-11" shift={null} grade={null} gender={null} refreshKey={0} />);
  expect(await screen.findByText('Asha')).toBeVisible();
  await user.type(screen.getByRole('searchbox'),'never-match');
  await waitFor(()=>expect(screen.queryByText('Asha')).not.toBeInTheDocument());
  expect(screen.getByRole('searchbox')).toHaveValue('never-match');
  expect(screen.getByRole('note')).toHaveTextContent('never-match');
  await user.clear(screen.getByRole('searchbox'));
  expect(await screen.findByText('Asha')).toBeVisible();
});
