import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect, it, vi} from 'vitest';
import {AdminPage} from './AdminPage';
import type {AdministrationCall, AdministrationCatalog} from './contracts';
import {I18nProvider} from '../i18n/I18n';
import {violations} from '../test/axe';

const catalog: AdministrationCatalog = {
  centres: [{id:'c1',label:'Ajjampura',version:1,status:'Active',staff:['Staff One']},
    {id:'c2',label:'Bagalkot',version:2,status:'Inactive',staff:[]}],
  donors: [{id:'d1',label:'Active Sponsor',version:1,status:'Active'},
    {id:'d2',label:'Historical Sponsor',version:1,status:'Inactive'}],
  years: [{id:'y2',startsOn:'2060-04-01',endsBefore:'2061-04-01',version:2,status:'Active'},
    {id:'y1',startsOn:'2059-04-01',endsBefore:'2060-04-01',version:1,status:'Inactive'}],
  assignments: [{centre:'c1',donor:'d1',year:'y2',version:1},{centre:'c1',donor:'d2',year:'y1',version:2}],
};

const setup = (language: 'en' | 'kn' = 'en') => {
  const call = vi.fn(async ({action}: Record<string, string | number>) =>
    action === 'catalog' ? catalog : action === 'directory' ? {users:[],more:false} : {state:'complete'});
  const view = render(<I18nProvider language={language} setLanguage={() => {}}>
    <AdminPage call={call as AdministrationCall} actor="lead" centres={[]} />
  </I18nProvider>);
  return {...view, call};
};

it('supports keyboard navigation, historical donor assignments, and audited centre deactivation', async () => {
  const user = userEvent.setup();
  const {container, call} = setup();
  const tabs = screen.getAllByRole('tab');
  expect(tabs).toHaveLength(4);
  tabs[0]!.focus();
  await user.keyboard('{ArrowRight}');
  expect(tabs[1]).toHaveFocus();
  expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
  const table = await screen.findByRole('table', {name:'Centre Management'});
  expect(within(table).getByText('Staff One')).toBeVisible();
  const historic = within(table).getByRole('row', {name:/Bagalkot/});
  expect(historic).toHaveTextContent('Inactive');
  expect(within(historic).queryByRole('button', {name:'Manage donor assignment'})).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Academic year'), 'y1');
  expect(within(table).getByText('Historical Sponsor (Inactive)')).toBeVisible();
  const centre = within(table).getByRole('row', {name:/Ajjampura/});
  await user.click(within(centre).getByRole('button', {name:'Deactivate'}));
  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent('ends all active staff assignments');
  await user.click(within(dialog).getByRole('button', {name:'Confirm change'}));
  await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({
    action:'catalogWrite',kind:'centre',target:'c1',version:1,status:'Inactive',id:expect.any(String),
  })));
  expect(await violations(container)).toEqual([]);
});

it('shows donor and year tabs and sends both optimistic versions when activating a year', async () => {
  const user = userEvent.setup();
  const {call} = setup();
  await user.click(screen.getByRole('tab', {name:'Donor Management'}));
  expect(await screen.findByRole('table', {name:'Donor Management'})).toBeVisible();
  await user.click(screen.getByRole('tab', {name:'Academic Year Management'}));
  const table = await screen.findByRole('table', {name:'Academic Year Management'});
  expect(within(table).getByText('2060-03-31')).toBeVisible();
  await user.click(within(table).getByRole('button', {name:'Set Active'}));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', {name:'Confirm change'}));
  expect(call).toHaveBeenCalledWith(expect.objectContaining({action:'catalogWrite',kind:'activateYear',target:'y1',version:1,activeYear:'y2',activeVersion:2}));
});

it('localizes every admin tab in Kannada', async () => {
  setup('kn');
  for (const name of ['ಬಳಕೆದಾರರ ನಿರ್ವಹಣೆ','ಕೇಂದ್ರಗಳ ನಿರ್ವಹಣೆ','ದಾನಿಗಳ ನಿರ್ವಹಣೆ','ಶೈಕ್ಷಣಿಕ ವರ್ಷಗಳ ನಿರ್ವಹಣೆ']) {
    expect(screen.getByRole('tab', {name})).toBeVisible();
  }
  await screen.findByRole('table', {name:'ಬಳಕೆದಾರರ ನಿರ್ವಹಣೆ'});
});

it('restores active donor centre names using the selected academic year and retains zero-centre rows', async () => {
  const user = userEvent.setup(); setup();
  await user.click(screen.getByRole('tab', {name:'Donor Management'}));
  const table = await screen.findByRole('table', {name:'Donor Management'});
  expect(within(table).getByRole('columnheader', {name:/Centre names/})).toBeVisible();
  expect(within(table).getByRole('row', {name:/Active Sponsor/})).toHaveTextContent('Ajjampura');
  expect(within(table).getByRole('row', {name:/Historical Sponsor/})).not.toHaveTextContent('Ajjampura');
  await user.selectOptions(screen.getByLabelText('Academic year'), 'y1');
  expect(within(table).getByRole('row', {name:/Historical Sponsor/})).toHaveTextContent('Ajjampura');
  expect(within(table).getByRole('row', {name:/Active Sponsor/})).not.toHaveTextContent('Ajjampura');
});
