import React from 'react';

export type Column<T> = [heading: string, cell: (row: T) => React.ReactNode];

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  empty?: React.ReactNode;
}

function Table<T extends { id: string }>({ columns, rows, empty = 'Nothing to show yet.' }: Props<T>) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200">
              {columns.map(([heading]) => (
                <th key={heading} className="px-3 py-3 text-left font-medium text-neutral-900">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                {columns.map(([heading, cell]) => (
                  <td key={heading} className="px-3 py-3">
                    {cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <div className="py-6 text-center text-neutral-500">{empty}</div>}
    </>
  );
}

export default Table;
