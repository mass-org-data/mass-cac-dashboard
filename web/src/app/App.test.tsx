import {render, screen, within, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {ReactNode} from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {App} from './App';
import {SAMPLE_CENTRE_IDS} from './centreScope';
import type {ProgrammeContext} from '../session/controller';

const session = vi.hoisted(() => ({context: null as ProgrammeContext | null}));
const restrictedPages = vi.hoisted(() => ({visits: vi.fn(() => <p>Visits page mounted</p>), donors: vi.fn(() => <p>Donor page mounted</p>), admin: vi.fn(() => <p>Admin page mounted</p>)}));
vi.mock('../pages/Visits', () => ({Visits: restrictedPages.visits}));
vi.mock('../pages/AnnualDonor', () => ({AnnualDonor: restrictedPages.donors}));
vi.mock('../admin/AdminPage', () => ({AdminPage: restrictedPages.admin}));

vi.mock('../session/backend', () => ({createLiveBackend: () => ({})}));
vi.mock('../session/controller', () => ({createSessionController: () => ({})}));
vi.mock('../session/SessionProvider', () => ({
  SessionProvider: ({children}: {children: ReactNode}) => children,
  useSession: () => ({
    state: session.context && {
      status: 'ready', userId: session.context.user_id, role: session.context.role,
      context: session.context, defaultLanguage: 'en', email: 'test@example.invalid',
    },
    controller: {},
  }),
}));
vi.mock('../pages/Overview', () => ({
  Overview: ({context}: {context: ProgrammeContext}) => <section aria-label="Report selection">
    {context.centres.map(centre => <p key={centre.id}>{centre.label}</p>)}
    {context.capabilities?.export ? <button>Official export</button> : null}
  </section>,
}));

const real = {id: 'programme-centre', label: 'Programme Centre', can_write: true};
const mass = {id: SAMPLE_CENTRE_IDS.mass, label: 'Sample - Mass', can_write: true};
const kirti = {id: SAMPLE_CENTRE_IDS.kirti, label: 'Sample - Kirti', can_write: true};
const config = {mode: 'live'};

beforeEach(() => {
  window.history.replaceState(null, '', '/#/overview');
  vi.clearAllMocks();
});

function load(role: string, centres: ProgrammeContext['centres']) {
  session.context = {user_id: 'test-user', role, centres, capabilities: {export: role === 'Leadership'}};
  return render(<App config={config} />);
}

describe('Role-safe retained routes', () => {
  it.each(['visits', 'donors', 'admin'])('lands Teacher on Overview without mounting retained %s', async route => {
    window.history.replaceState(null, '', `/#/${route}`);
    load('Teacher', [kirti]);
    expect(screen.getByRole('heading', {name: '1. Overview'})).toBeInTheDocument();
    expect(screen.getByRole('region', {name: 'Report selection'})).toHaveTextContent(kirti.label);
    expect(restrictedPages.visits).not.toHaveBeenCalled();
    expect(restrictedPages.donors).not.toHaveBeenCalled();
    expect(restrictedPages.admin).not.toHaveBeenCalled();
    await waitFor(() => expect(window.location.hash).toBe('#/overview'));
  });

  it.each(['Leadership', 'Cluster Officer'])('preserves authorized Visits navigation for %s', role => {
    window.history.replaceState(null, '', '/#/visits');
    load(role, [real]);
    expect(screen.getByText('Visits page mounted')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/visits');
  });

  it('handles a new Teacher context before the previous role page can mount again', async () => {
    window.history.replaceState(null, '', '/#/visits');
    const view = load('Cluster Officer', [real]);
    restrictedPages.visits.mockClear();
    session.context = {user_id: 'teacher-user', role: 'Teacher', centres: [kirti]};
    view.rerender(<App config={config} />);
    expect(screen.getByRole('region', {name: 'Report selection'})).toHaveTextContent(kirti.label);
    expect(restrictedPages.visits).not.toHaveBeenCalled();
    await waitFor(() => expect(window.location.hash).toBe('#/overview'));
  });
});

describe('Production sample-centre scope', () => {
  it('defaults Leadership to programme centres, isolates the sample selection and restores official export on return', async () => {
    const user = userEvent.setup();
    load('Leadership', [mass, real, kirti]);
    const picker = screen.getByRole('combobox', {name: 'Centre group'});
    const report = () => within(screen.getByRole('region', {name: 'Report selection'}));

    expect(picker).toHaveValue('programme');
    expect(report().getByText(real.label)).toBeInTheDocument();
    expect(report().queryByText(mass.label)).not.toBeInTheDocument();
    expect(report().queryByText(kirti.label)).not.toBeInTheDocument();
    expect(report().getByRole('button', {name: 'Official export'})).toBeInTheDocument();

    await user.selectOptions(picker, 'sample');
    expect(report().getByText(mass.label)).toBeInTheDocument();
    expect(report().getByText(kirti.label)).toBeInTheDocument();
    expect(report().queryByText(real.label)).not.toBeInTheDocument();
    expect(report().queryByRole('button', {name: 'Official export'})).not.toBeInTheDocument();

    await user.selectOptions(picker, 'programme');
    expect(report().getByText(real.label)).toBeInTheDocument();
    expect(report().getByRole('button', {name: 'Official export'})).toBeInTheDocument();
  });

  it.each([
    {role: 'Cluster Officer', centres: [mass, kirti]},
    {role: 'Teacher', centres: [kirti]},
  ])('retains precisely the server assignments for $role', ({role, centres}) => {
    load(role, centres);
    expect(screen.queryByRole('combobox', {name: 'Centre group'})).not.toBeInTheDocument();
    const report = within(screen.getByRole('region', {name: 'Report selection'}));
    expect(report.queryByText(real.label)).not.toBeInTheDocument();
    expect(report.queryByRole('button', {name: 'Official export'})).not.toBeInTheDocument();
    for (const centre of centres) expect(report.getByText(centre.label)).toBeInTheDocument();
    if (role === 'Teacher') expect(report.queryByText(mass.label)).not.toBeInTheDocument();
  });

  it('does not add the picker for a production context without sample centres', () => {
    load('Leadership', [real]);
    expect(screen.queryByRole('combobox', {name: 'Centre group'})).not.toBeInTheDocument();
  });
});
