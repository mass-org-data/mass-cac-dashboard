import type {Rpc} from '../session/backend';
import type {TablePage, TableRequest} from '../tables/service';

export interface Outcome {
  applied: boolean | null;
  appeared: boolean | null;
  passed: boolean | null;
}

export interface RosterRow extends Outcome {
  id: string;
  student_id: string | null;
  name: string | null;
  centre: string;
  centre_label: string;
  enrolment: string;
  enrolment_version: number;
  membership: string | null;
  version: number;
  editable: boolean;
}

export function createMorarjiService(rpc: Rpc) {
  return {
    async page(year: string, centres: string[], trainingOnly: boolean, request: TableRequest): Promise<TablePage<RosterRow>> {
      if (!centres.length) return {rows: [], total: 0};
      const value = await rpc<TablePage<RosterRow>>('morarji_roster_page', {
        p_year: year, p_centres: centres, p_training_only: trainingOnly, p_query: request.query,
        p_sort: request.sort, p_reverse: request.reverse, p_offset: request.offset, p_limit: request.limit,
      });
      if (!value || !Array.isArray(value.rows) || !Number.isSafeInteger(value.total) || value.total < 0) {
        throw new Error('Unexpected Morarji roster response.');
      }
      return value;
    },
    save(year: string, row: RosterRow, draft: Outcome, request: string, confirmClear: boolean) {
      return rpc<void>('save_morarji_outcome', {
        p_request: request, p_year: year, p_child: row.id,
        p_enrolment: row.enrolment, p_enrolment_version: row.enrolment_version,
        p_membership: row.membership, p_expected: row.version,
        p_applied: draft.applied, p_appeared: draft.appeared, p_passed: draft.passed,
        p_confirm_clear: confirmClear,
      });
    },
  };
}
export type MorarjiService = ReturnType<typeof createMorarjiService>;
