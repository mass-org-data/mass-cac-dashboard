import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect, it, vi} from 'vitest';
import {UserAdministration} from './UserAdministration';
import type {AdministrationCall, AdministrationDirectory} from './contracts';

const directory: AdministrationDirectory = {
  users: [{
    id:'one',email:'first@example.invalid',emailConfirmed:true,role:'Leadership',status:'Active',version:1,pending:null,assignments:[],
  },{
    id:'two',email:'second@example.invalid',emailConfirmed:true,role:'Leadership',status:'Active',version:3,pending:null,assignments:[],
  }],
  more: false,
};

it('hides self changes and gives another Leadership account a confirmed deactivation workflow', async () => {
  const user = userEvent.setup();
  const call = vi.fn(async ({action}: Record<string, string | number>) => action === 'directory' ? directory : {state:'complete'});
  render(<UserAdministration call={call as unknown as AdministrationCall} actor="one" centres={[]} />);
  const own = await screen.findByRole('row', {name: /first@example/});
  await user.click(within(own).getByRole('button', {name: 'Manage account'}));
  expect(screen.queryByRole('button', {name:'Deactivate account'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Change role'})).not.toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog',{name:'Manage account'})).not.toBeInTheDocument();
  await user.click(within(screen.getByRole('row', {name: /second@example/})).getByRole('button', {name: 'Manage account'}));
  await user.click(screen.getByRole('button', {name:'Deactivate account'}));
  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent('end active assignments');
  expect(call).toHaveBeenCalledTimes(1);
  await user.click(within(dialog).getByRole('button', {name:'Confirm change'}));
  expect(await screen.findByText('Account change completed.')).toBeVisible();
  expect(call).toHaveBeenCalledWith(expect.objectContaining({action:'deactivate',subject:'two',version:3,id:expect.any(String)}));
});

it('offers an Auth retry for an incomplete change and preserves its stored request ID', async () => {
  const user = userEvent.setup();
  const pending = {...directory,users:[{...directory.users[1],status:'Inactive',pending:{id:'saved-request',action:'deactivate',state:'retry'}}]};
  const call = vi.fn(async ({action}) => action === 'directory' ? pending : {state:'complete'});
  render(<UserAdministration call={call as unknown as AdministrationCall} actor="one" centres={[]} />);
  await user.click(await screen.findByRole('button',{name:'Manage account'}));
  expect(screen.getByText(/Auth deactivation is pending/)).toBeVisible();
  await user.click(screen.getByRole('button',{name:'Retry Auth action'}));
  await user.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Confirm change'}));
  expect(call).toHaveBeenCalledWith({action:'retry',id:'saved-request'});
});

it('creates a direct account and clears the one-time credential receipt when dismissed', async () => {
  const user = userEvent.setup();
  const call = vi.fn(async ({action}: Record<string, string | number>) => action === 'directory' ? directory : {state:'complete'});
  render(<UserAdministration call={call as AdministrationCall} actor="one" centres={[]} />);
  await screen.findByRole('table', {name:'User Management'});
  expect(screen.queryByRole('button', {name:/invite|link existing/i})).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', {name:'Create account'}));
  await user.type(screen.getByLabelText('Display Name'), 'Synthetic Teacher');
  await user.type(screen.getByLabelText('Login ID'), 'synthetic@example.invalid');
  await user.type(screen.getByLabelText('New password'), 'one-time-test-only');
  await user.click(screen.getByLabelText('New password').closest('form')!.querySelector('button[type=submit]')!);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', {name:'Confirm change'}));
  const receipt = await screen.findByRole('dialog', {name:'Account credentials'});
  expect(receipt).toHaveTextContent('one-time-test-only');
  expect(call).toHaveBeenCalledWith(expect.objectContaining({action:'create',displayName:'Synthetic Teacher',email:'synthetic@example.invalid',role:'Teacher'}));
  await user.click(within(receipt).getByRole('button', {name:'Done'}));
  expect(screen.queryByText('one-time-test-only')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
});

it('shows distinct active centre names in alphabetical order alongside their count', async () => {
  const assignments = [{id:'a',centre:'c2',status:'Active',version:1},{id:'b',centre:'c1',status:'Active',version:1},{id:'c',centre:'c2',status:'Active',version:1},{id:'d',centre:'retired',status:'Active',version:1}];
  const data = {...directory,users:[{...directory.users[1],assignments}]};
  const call = vi.fn(async () => data);
  render(<UserAdministration call={call as unknown as AdministrationCall} actor="one" centres={[{id:'c2',label:'Zulu'},{id:'c1',label:'Alpha'}]} />);
  const row = await screen.findByRole('row', {name:/second@example/});
  expect(within(row).getAllByRole('listitem').map(item=>item.textContent)).toEqual(['Alpha','Zulu']);
  expect(within(row).getByRole('cell',{name:'2'})).toBeVisible();
  expect(row).not.toHaveTextContent('retired');
});
