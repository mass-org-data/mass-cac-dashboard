import {metricRowClassName} from './MetricBands';
import {useCallback} from 'react';
import type {Rpc} from '../session/backend';
import {useI18n} from '../i18n/I18n';
import {useServerTable} from '../tables/useServerTable';
import type {TablePage, TableRequest} from '../tables/service';
import {DataTable, type Column} from './DataTable';

interface StudentLearningRow {
  id: string;
  student_id: string;
  full_name: string | null;
  centre_id?: string;
  centre_label?: string;
  grade_label: string;
  shift_code: string;
  quarter: number | null;
  score: number | null;
  max_score: number | null;
  present: number | null;
  absent: number | null;
  leave: number | null;
}

interface Props {
  rpc: Rpc;
  kind: 'attendance' | 'assessment';
  centre: string | null;
  centres?: string[];
  allCentresSupported?: boolean;
  year: string;
  month?: string;
  round?: number;
  shift: string | null;
  grade: string | null;
  gender: string | null;
  refreshKey: number;
}

export function StudentLearningTable({rpc, kind, centre, centres, allCentresSupported = false, year, month, round, shift, grade, gender, refreshKey}: Props) {
  const {t} = useI18n();
  const assessment = kind === 'assessment';
  const scopeKey = JSON.stringify(centres ?? (centre ? [centre] : []));
  const available = allCentresSupported || Boolean(centre);
  const load = useCallback((request: TableRequest) => available
    ? rpc<TablePage<StudentLearningRow>>(allCentresSupported ? 'student_learning_page_v2' : 'student_learning_page', {
      p_kind: kind, ...(allCentresSupported ? {p_centres: JSON.parse(scopeKey) as string[]} : {p_centre: centre}),
      p_year: year, p_month: month ? `${month}-01` : null, p_round: round ?? null,
      p_shift: shift, p_grade: grade, p_gender: gender, p_query: request.query.slice(0, 160), p_sort: request.sort,
      p_reverse: request.reverse, p_offset: request.offset, p_limit: request.limit,
    })
    : Promise.resolve({rows: [], total: 0}), [rpc, kind, centre, scopeKey, allCentresSupported, available, year, month, round, shift, grade, gender]);
  const table = useServerTable({key: JSON.stringify([scopeKey, allCentresSupported, year, month, round, shift, grade, gender]), load, initialSort: 'name', refreshKey});
  const caption = t(assessment ? 'assessment.byStudent' : 'attendance.byStudent');
  const reference = assessment ? '4.8' : '3.7';
  const columns: Column<StudentLearningRow>[] = [
    ...(allCentresSupported ? [{id: 'centre', header: t('common.centre'), value: (row: StudentLearningRow) => row.centre_label}] : []),
    {id: 'name', header: t('common.student'), value: row => row.full_name, cell: row => <>{row.full_name ?? t('common.nameMissing')} {assessment ? <span className="block text-xs text-muted">{row.student_id}</span> : null}</>},
    {id: 'grade', header: t('common.grade'), value: row => row.grade_label, numeric: true},
    {id: 'shift', header: t('common.shift'), value: row => row.shift_code, cell: row => t(row.shift_code === 'Morning' ? 'common.morning' : 'common.evening')},
  ];
  if (assessment) columns.push(
    {id: 'round', header: t('assessment.round'), sortable: false, value: row => `F${row.quarter}`},
    {id: 'score', header: t('assessment.marks'), numeric: true, value: row => row.score, cell: row => row.score === null ? t('common.notRecorded') : `${row.score} / ${row.max_score}`},
  );
  else columns.push(
    {id: 'present', header: t('attendance.presentDays'), value: row => row.present, numeric: true, cell: row => row.present ?? t('common.notRecorded')},
    {id: 'absent', header: t('attendance.absentDays'), value: row => row.absent, numeric: true, cell: row => row.absent ?? t('common.notRecorded')},
    {id: 'leave', header: t('attendance.leaveDays'), value: row => row.leave, numeric: true, cell: row => row.leave ?? t('common.notRecorded')},
  );

  return <div aria-busy={table.busy}>
    <DataTable reference={reference} caption={caption} columns={columns} data={available ? table.rows : []} getRowId={row => row.id} rowClassName={row => metricRowClassName(assessment ? row.max_score === 25 ? row.score : null : row.present, assessment ? 'score' : 'days')}
      state={available ? table.result.status : 'empty'} server={available ? table.server : undefined} errorMessage={table.error}
      emptyMessage={t(available ? 'studentReport.empty' : 'studentReport.selectCentre')} onRetry={table.retry} />
  </div>;
}
