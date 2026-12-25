import React, { useState } from 'react';
import { CustomFilterProps, useGridFilter } from 'ag-grid-react';

/** Pop-up listing every value in the column; the free edition of AG Grid has no such filter built in. */
const ValuesFilter: React.FC<CustomFilterProps> = ({ model, onModelChange, getValue, api }) => {
  const [search, setSearch] = useState('');
  const chosen: string[] | null = model;

  useGridFilter({ doesFilterPass: ({ node }) => !chosen || chosen.includes(String(getValue(node))) });

  const found = new Set<string>();
  api.forEachNode((node) => found.add(String(getValue(node))));
  const all = Array.from(found).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const shown = all.filter((v) => v.toLowerCase().includes(search.toLowerCase()));
  const checked = (value: string) => !chosen || chosen.includes(value);
  // "Everything ticked" is stored as no filter at all
  const choose = (values: string[]) => onModelChange(values.length === all.length ? null : values);
  const toggle = (value: string) =>
    choose(checked(value) ? (chosen ?? all).filter((v) => v !== value) : [...(chosen ?? all), value]);

  return (
    <div className="w-64 space-y-2 p-3 text-sm">
      <input
        aria-label="Search values"
        placeholder="Search..."
        className="w-full rounded-md border border-neutral-300 px-2 py-1"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="flex justify-between text-primary">
        <button type="button" onClick={() => choose(all)}>Select all</button>
        <button type="button" onClick={() => choose([])}>Clear all</button>
      </div>
      <div className="max-h-56 space-y-1 overflow-y-auto">
        {shown.map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input type="checkbox" checked={checked(value)} onChange={() => toggle(value)} />
            <span className="truncate">{value || '(blank)'}</span>
          </label>
        ))}
        {shown.length === 0 && <p className="text-neutral-500">No matches.</p>}
      </div>
    </div>
  );
};

export default ValuesFilter;
