import React from 'react';
import { AllCommunityModule, ColDef, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';

ModuleRegistry.registerModules([AllCommunityModule]);

const theme = themeQuartz.withParams({ accentColor: '#4f46e5', fontFamily: 'inherit', fontSize: 14 });

export type Column<T> = [heading: string, cell: (row: T) => React.ReactNode];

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

function Table<T extends { id: string }>({ columns, rows, empty = 'Nothing to show yet.' }: Props<T>) {
  const definitions: ColDef<T>[] = columns.map(([heading, cell]) => {
    const actions = heading === 'Actions';
    return {
      colId: heading,
      headerName: heading,
      valueGetter: ({ data }) => textOf(cell(data as T)),
      cellRenderer: ({ data }: { data: T }) => <div>{cell(data)}</div>,
      comparator: compare,
      sortable: !actions,
      resizable: !actions,
    };
  });

  if (rows.length === 0) return <div className="py-6 text-center text-neutral-500">{empty}</div>;

  return (
    <AgGridReact<T>
      theme={theme}
      rowData={rows}
      columnDefs={definitions}
      defaultColDef={{ flex: 1, minWidth: 140, autoHeight: true, wrapText: true, cellClass: 'flex items-center py-2 leading-5' }}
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
