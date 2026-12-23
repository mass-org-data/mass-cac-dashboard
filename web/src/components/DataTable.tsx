import {useId, useMemo, useState, type ReactNode} from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingFn,
  type SortingState,
} from '@tanstack/react-table';
import {ArrowDown, ArrowUp, ArrowUpDown, Download, Search} from 'lucide-react';
import {AsyncState, type LoadState} from './AsyncState';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {buildCsv, downloadCsv, type CsvValue} from '../lib/csv';
import {cn} from '../lib/utils';
import {useI18n} from '../i18n/I18n';

/** The one page size for every table in the application. */
export const PAGE_SIZE = 10;

export interface Column<T> {
  id: string;
  header: string;
  /** Plain value used for sorting, searching and the CSV export. Unknown values are null. */
  value: (row: T) => string | number | null | undefined;
  /** Optional custom cell. Defaults to the plain value, or an em dash when unknown. */
  cell?: (row: T) => ReactNode;
  /** Right-align and sort numerically. */
  numeric?: boolean;
  /** Exclude from the search box (default: searchable). */
  searchable?: boolean;
  /** Set false for columns that cannot be sorted (the header is plain text). */
  sortable?: boolean;
  /** Set false for interface-only columns, such as row actions. */
  exportable?: boolean;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  /** Accessible table name, also the title shown above the table. */
  caption: string;
  getRowId: (row: T) => string;
  /** Optional data-driven styling for the entire body row; missing values keep striping. */
  rowClassName?: (row: T) => string | undefined;
  /** Base name of the exported file, without extension. */
  exportName?: string;
  state?: LoadState;
  errorMessage?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  /** Page-numbered reference such as 1.13, shown before the title. */
  reference?: string;
  /** Page-owned actions shown after Export CSV in the table title row. */
  headerActions?: ReactNode;
  /** Text above the search box (default: Search). */
  searchLabel?: string;
  /** Server-side paging, sorting and optional search. The server returns one page. */
  server?: {
    note?: string;
    total: number;
    pageIndex: number;
    onPageChange: (pageIndex: number) => void;
    sort: {id: string; desc: boolean};
    onSortChange: (columnId: string) => void;
    /** When supplied, search is performed by the server instead of over the visible page. */
    query?: string;
    onQueryChange?: (query: string) => void;
    /** Explicit export action. Must return every filtered row in the current server sort order. */
    exportRows?: () => Promise<T[]>;
  };
}

const collator = new Intl.Collator('en', {numeric: true, sensitivity: 'base'});

// Text sorts alphabetically (numbers inside text sort naturally); numbers sort numerically; unknown always last.
const sortValues: SortingFn<unknown> = (a, b, columnId) => {
  const left = a.getValue(columnId) as string | number | null | undefined;
  const right = b.getValue(columnId) as string | number | null | undefined;
  const leftMissing = left === null || left === undefined || left === '';
  const rightMissing = right === null || right === undefined || right === '';
  if (leftMissing || rightMissing) return leftMissing === rightMissing ? 0 : leftMissing ? 1 : -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return collator.compare(String(left), String(right));
};

const asCsv = (value: string | number | null | undefined): CsvValue => (value === undefined ? null : value);

export function DataTable<T>({columns, data, caption, getRowId, exportName, state = 'ready', errorMessage, emptyMessage, onRetry, reference, headerActions, searchLabel, server, rowClassName}: DataTableProps<T>) {
  const {t} = useI18n();
  const searchId = useId();
  const captionId = useId();
  const firstColumn = columns[0]?.id;
  // Default order: ascending alphabetical on the first column. Clicking a header sorts that column
  // ascending, then descending; sorting never goes "off", so the order is always explicit.
  const [sorting, setSorting] = useState<SortingState>(firstColumn ? [{id: firstColumn, desc: false}] : []);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  const defs = useMemo<ColumnDef<T>[]>(
    () => columns.map(column => ({
      id: column.id,
      header: column.header,
      // Unknown values are undefined so they sort last in both directions.
      accessorFn: row => { const value = column.value(row); return value === null || value === undefined || value === '' ? undefined : value; },
      sortingFn: sortValues as SortingFn<T>,
      enableSorting: column.sortable !== false,
      sortDescFirst: false, // every column starts ascending, including numeric ones
      sortUndefined: 'last' as const,
      cell: ({row}) => (column.cell ? column.cell(row.original) : (() => {
        const value = column.value(row.original);
        return value === null || value === undefined || value === '' ? '—' : String(value);
      })()),
      meta: {numeric: Boolean(column.numeric), searchable: column.searchable !== false, sortable: column.sortable !== false},
    })),
    [columns],
  );

  const table = useReactTable<T>({
    data,
    columns: defs,
    getRowId,
    state: server ? {sorting: [{id: server.sort.id, desc: server.sort.desc}], globalFilter: '', pagination: {pageIndex: server.pageIndex, pageSize: PAGE_SIZE}} : {sorting, globalFilter: search},
    manualSorting: Boolean(server), manualPagination: Boolean(server), manualFiltering: Boolean(server),
    pageCount: server ? Math.max(1, Math.ceil(server.total / PAGE_SIZE)) : undefined,
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    enableSortingRemoval: false,
    globalFilterFn: (row, _columnId, filter: string) => {
      const needle = String(filter).trim().toLowerCase();
      if (!needle) return true;
      return columns.some(column => column.searchable !== false && String(column.value(row.original) ?? '').toLowerCase().includes(needle));
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {pagination: {pageIndex: 0, pageSize: PAGE_SIZE}},
    autoResetPageIndex: true,
  });

  const filteredCount = server ? server.total : table.getFilteredRowModel().rows.length;
  const pageIndex = server ? server.pageIndex : table.getState().pagination.pageIndex;
  const pageCount = server ? Math.max(1, Math.ceil(server.total / PAGE_SIZE)) : table.getPageCount();
  const first = filteredCount === 0 ? 0 : pageIndex * PAGE_SIZE + 1;
  const last = Math.min(filteredCount, (pageIndex + 1) * PAGE_SIZE);

  const exportCsv = async () => {
    if (exporting || !exportName) return;
    setExporting(true);
    try {
      const records = server?.exportRows ? await server.exportRows() : (server ? table.getRowModel() : table.getSortedRowModel()).rows.map(row => row.original);
      const exportColumns = columns.filter(column => column.exportable !== false);
      const rows = records.map(row => exportColumns.map(column => asCsv(column.value(row))));
      downloadCsv(exportName, buildCsv(exportColumns.map(column => column.header), rows));
    } finally { setExporting(false); }
  };

  const body = (
    <>
      <div className={cn('flex flex-wrap items-end justify-between gap-3', (server && !server.onQueryChange) ? '' : 'mb-3')}>
        {server && !server.onQueryChange ? null : <div className="relative w-full max-w-sm">
          <label htmlFor={searchId} className="mb-1 block text-xs font-semibold text-muted">{searchLabel ?? t('table.search')}</label>
          <Search aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted" />
          <Input id={searchId} type="search" value={server ? server.query ?? '' : search} onChange={event => server?.onQueryChange ? server.onQueryChange(event.target.value) : setSearch(event.target.value)} placeholder={t('table.filterPlaceholder')} className="pl-9" autoComplete="off" />
        </div>}
      </div>
      <div className="max-h-[62vh] overflow-auto rounded-md border border-line">
        <table aria-labelledby={captionId} className="w-full border-collapse text-sm">
          <caption id={captionId} className="sr-only">{caption}</caption>
          <thead>
            {table.getHeaderGroups().map(group => (
              <tr key={group.id}>
                {group.headers.map(header => {
                  const sorted = header.column.getIsSorted();
                  const numeric = Boolean((header.column.columnDef.meta as {numeric?: boolean} | undefined)?.numeric);
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                      className={cn('sticky top-0 z-10 border-b border-line bg-brand-soft px-3 py-2 text-left font-semibold text-ink', numeric && 'text-right')}
                    >
                      {(header.column.columnDef.meta as {sortable?: boolean} | undefined)?.sortable === false ? <span className="inline-flex min-h-11 items-center font-semibold">{flexRender(header.column.columnDef.header, header.getContext())}</span> : <button type="button" onClick={server ? () => server.onSortChange(header.column.id) : header.column.getToggleSortingHandler()} className="inline-flex min-h-11 items-center gap-1 font-semibold">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === 'asc' ? <ArrowUp aria-hidden="true" className="size-4" /> : sorted === 'desc' ? <ArrowDown aria-hidden="true" className="size-4" /> : <ArrowUpDown aria-hidden="true" className="size-4 text-muted" />}
                        <span className="sr-only">{t(sorted === 'asc' ? 'table.sortedAscending' : sorted === 'desc' ? 'table.sortedDescending' : 'table.sortAscending')}</span>
                      </button>}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr key={row.id} className={cn('odd:bg-white even:bg-paper', rowClassName?.(row.original))}>
                {row.getVisibleCells().map(cell => {
                  const numeric = Boolean((cell.column.columnDef.meta as {numeric?: boolean} | undefined)?.numeric);
                  return <td key={cell.id} className={cn('border-b border-line px-3 py-2 text-inherit', numeric && 'text-right tabular-nums')}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCount === 0 ? <p role="note" className="p-4 text-sm text-muted">{t('table.noMatches', {query: server?.query ?? search})}</p> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p role="status" aria-live="polite">{filteredCount === 0 ? t('table.zeroRows') : t('table.showing', {first, last, total: filteredCount})}</p>
        {pageCount > 1 ? (
          <nav aria-label={t('table.pages', {caption})} className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => server ? server.onPageChange(pageIndex - 1) : table.previousPage()} disabled={server ? pageIndex <= 0 : !table.getCanPreviousPage()} aria-label={t('table.previousPage')}>{t('table.previous')}</Button>
            <span aria-current="page">{t('table.pageOf', {page: pageIndex + 1, pages: pageCount})}</span>
            <PageJump key={`${caption}-${pageIndex}`} label={t('table.goToPage')} goLabel={t('table.go')} current={pageIndex + 1} pages={pageCount} onGo={index => server ? server.onPageChange(index) : table.setPageIndex(index)} />
            <Button variant="outline" size="sm" onClick={() => server ? server.onPageChange(pageIndex + 1) : table.nextPage()} disabled={server ? pageIndex + 1 >= pageCount : !table.getCanNextPage()} aria-label={t('table.nextPage')}>{t('table.next')}</Button>
          </nav>
        ) : null}
      </div>
    </>
  );

  return (
    <section aria-labelledby={`${captionId}-title`} className="rounded-lg border border-line bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 id={`${captionId}-title`} className="text-sm font-semibold text-muted">{reference ? <><span className="text-sm font-bold text-brand-dark">{reference}</span>{' '}</> : null}{caption}</h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {exportName && state === 'ready' && data.length > 0 ? <Button variant="outline" size="sm" onClick={() => void exportCsv()} disabled={filteredCount === 0 || exporting}><Download aria-hidden="true" className="size-4" />{t(exporting ? 'table.exporting' : 'table.export')}</Button> : null}
          {headerActions}
        </div>
      </div>
      <AsyncState state={state === 'ready' && data.length === 0 && !server?.query ? 'empty' : state} errorMessage={errorMessage} emptyMessage={emptyMessage ?? t('table.noRecords')} onRetry={onRetry}>{body}</AsyncState>
    </section>
  );
}

// A box where a user types a page number and goes straight to it (Enter, or the Go button). Out-of-range numbers are clamped.
function PageJump({label, goLabel, current, pages, onGo}: {label: string; goLabel: string; current: number; pages: number; onGo: (zeroBasedIndex: number) => void}) {
  const [text, setText] = useState(String(current));
  const go = () => {
    const wanted = Math.min(pages, Math.max(1, Math.trunc(Number(text)) || current));
    setText(String(wanted));
    if (wanted !== current) onGo(wanted - 1);
  };
  return (
    <form noValidate onSubmit={event => { event.preventDefault(); go(); }} className="flex items-center gap-1">
      <label className="sr-only" htmlFor={`jump-${label}`}>{label}</label>
      <Input id={`jump-${label}`} type="number" inputMode="numeric" min={1} max={pages} value={text} onChange={event => setText(event.target.value)} className="h-11 w-20 px-2 text-center" />
      <Button type="submit" variant="outline" size="sm">{goLabel}</Button>
    </form>
  );
}
