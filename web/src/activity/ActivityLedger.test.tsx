import {expect, it, vi} from 'vitest';
import {render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ActivityLedger, istDay} from './ActivityLedger';

it('shows daily account and row-change counts with an explicit counting basis', async () => {
  const rpc = vi.fn().mockResolvedValue({total: 1, daily: [{day: istDay(), active_users: 1}], rows: [{day: istDay(), user_id: 'synthetic-account', section: 'attendance', used: true, added: 20, edited: 3}]});
  render(<ActivityLedger rpc={rpc} />);
  expect(await screen.findByText('synthetic-account')).toBeInTheDocument();
  expect(screen.getByText('Daily active accounts: 1')).toBeInTheDocument();
  expect(screen.getByText(/not Save clicks or unique students/)).toBeInTheDocument();
  expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled();
});
it('does not replace a failed read with zero users and allows an explicit retry', async () => {
  const rpc = vi.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValue({total: 0, daily: [], rows: []});
  render(<ActivityLedger rpc={rpc} />);
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByText('Daily active accounts: 0')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', {name: 'Refresh'}));
  await waitFor(() => expect(screen.getByText('No recorded activity for this day.')).toBeInTheDocument());
});
