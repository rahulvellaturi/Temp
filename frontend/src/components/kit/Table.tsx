import React, { useMemo, useRef } from 'react';
import { AllCommunityModule, ColDef, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import ValuesFilter from './ValuesFilter';

ModuleRegistry.registerModules([AllCommunityModule]);

const theme = themeQuartz.withParams({ accentColor: '#4f46e5', fontFamily: 'inherit', fontSize: 14 });

export type Column<T> = [heading: string, cell: (row: T) => React.ReactNode, layout?: Pick<ColDef, 'flex' | 'minWidth'>];

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  empty?: React.ReactNode;
}

/** The words a cell shows, so that columns built from elements can still be sorted. */
const textOf = (node: any): string => {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (typeof node !== 'object') return String(node);
  return textOf(node.props?.children ?? node.props?.status);
};

const sortKey = (text: string): number | string => {
  const amount = text.replace(/[$,\s]/g, '');
  if (amount && !Number.isNaN(Number(amount))) return Number(amount);
  const date = /\d{4}/.test(text) && /^[A-Za-z]{3,9} \d|^\d{1,2}\/\d/.test(text) ? Date.parse(text) : NaN;
  return Number.isNaN(date) ? text : date;
};

const compare = (a: string, b: string) => {
  const [x, y] = [sortKey(a), sortKey(b)];
  return typeof x === 'number' && typeof y === 'number' ? x - y : a.localeCompare(b, undefined, { numeric: true });
};

// Fixed row height: measuring every row is what made scrolling and paging stutter
const defaults: ColDef = { flex: 1, minWidth: 150, cellClass: 'flex items-center leading-5' };

function Table<T extends { id: string }>({ columns, rows, empty = 'Nothing to show yet.' }: Props<T>) {
  // Pages rebuild their columns on every render; keeping one definition stops the grid redrawing and losing filters
  const latest = useRef(columns);
  latest.current = columns;
  const headings = columns.map(([heading]) => heading).join('|');
  const definitions = useMemo<ColDef<T>[]>(
    () =>
      headings.split('|').map((heading, index) => {
        const cell = (row: T) => latest.current[index][1](row);
        const actions = heading === 'Actions';
        return {
          colId: heading,
          headerName: heading,
          valueGetter: ({ data }) => textOf(cell(data as T)).trim(),
          cellRenderer: ({ data }: { data: T }) => <div className="min-w-0">{cell(data)}</div>,
          comparator: compare,
          sortable: !actions,
          resizable: !actions,
          filter: actions ? false : ValuesFilter,
          // Buttons have no value to compare, so redraw them whenever the row is replaced
          ...(actions && { equals: () => false }),
          ...latest.current[index][2],
          // Keep the buttons in view while the other columns scroll; small screens have no room to spare
          ...(actions && window.innerWidth >= 1024 && { pinned: 'right' as const, flex: 0, width: latest.current[index][2]?.minWidth ?? 150 }),
        };
      }),
    [headings]
  );

  if (rows.length === 0) return <div className="py-6 text-center text-neutral-500">{empty}</div>;

  return (
    <AgGridReact<T>
      theme={theme}
      popupParent={document.body}
      rowData={rows}
      columnDefs={definitions}
      defaultColDef={defaults}
      rowHeight={64}
      animateRows
      getRowId={({ data }) => data.id}
      domLayout="autoHeight"
      pagination={rows.length > 20}
      paginationPageSize={20}
      paginationPageSizeSelector={[20, 50, 100]}
      suppressCellFocus
    />
  );
}

export default Table;
