import {render, screen, within} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {About} from './About';
import type {ProgrammeContext} from '../session/controller';
import {violations} from '../test/axe';

const ctx = (centres: Array<{id: string; roles: string[]}>): ProgrammeContext => ({user_id: 'u', role: centres[0]?.roles[0] ?? 'Teacher', centres: centres.map(c => ({id: c.id, label: c.id, can_write: false}))});

describe('About page', () => {
  it('states the approved reporting rules and the unknown-is-not-zero rule', () => {
    render(<About context={ctx([{id: 'c1', roles: ['Teacher']}])} role="Teacher" />);
    expect(screen.getByText(/Present ÷ recorded classroom attendance, where L means Leave/)).toBeInTheDocument();
    expect(screen.getByText(/H, MM and historical WO are excluded/)).toBeInTheDocument();
    expect(screen.getByText(/^Attendance uses /)).toHaveTextContent('maximum of 25 marks');
    expect(screen.getByText(/never as zero/)).toBeInTheDocument();
  });
  it('lists the one server role with its effective centre count', () => {
    render(<About context={ctx([{id: 'c1', roles: ['Leadership', 'Cluster Officer']}, {id: 'c2', roles: ['Leadership', 'Cluster Officer']}, {id: 'c3', roles: ['Leadership']}])} role="Leadership" />);
    const list = screen.getByRole('list', {name: 'Verified roles'});
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Leadership (active): 3 centres');
  });
  it('uses the singular for one centre', () => {
    render(<About context={ctx([{id: 'c1', roles: ['Teacher']}])} role="Teacher" />);
    expect(screen.getByRole('listitem')).toHaveTextContent('Teacher (active): 1 centre');
  });
  it('explains that operational-role exports are Leadership-only and has no automatic accessibility violations', async () => {
    const {container} = render(<About context={ctx([{id: 'c1', roles: ['Teacher']}])} role="Teacher" />);
    expect(screen.getByText(/CSV export is available only to Leadership/)).toBeInTheDocument();
    expect(await violations(container)).toEqual([]);
  });
});
