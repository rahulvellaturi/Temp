import React, { useState } from 'react';
import { ArrowDownAZ, ArrowUpAZ, Check, Minus, Search, X } from 'lucide-react';
import { CustomFilterProps, useGridFilter } from 'ag-grid-react';
import Bar from '@/components/kit/Bar';
import './ValuesFilter.css';

const Box: React.FC<{ state: 'on' | 'off' | 'some' }> = ({ state }) => (
  <span
    className={`values-filter-span ${
      state === 'off' ? 'values-filter-span-2' : 'values-filter-span-3'
    }`}
  >
    {state === 'on' && <Check className="values-filter-check" strokeWidth={3} />}
    {state === 'some' && <Minus className="values-filter-check" strokeWidth={3} />}
  </span>
);

/** Pop-up listing every value in the column; the free edition of AG Grid has no such filter built in. */
const ValuesFilter: React.FC<CustomFilterProps> = ({ model, onModelChange, getValue, api, column, colDef }) => {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(column.getSort());
  const chosen: string[] | null = model;

  useGridFilter({ doesFilterPass: ({ node }) => !chosen || chosen.includes(String(getValue(node))) });

  const counts = new Map<string, number>();
  api.forEachNode((node) => {
    const value = String(getValue(node));
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });
  const all = Array.from(counts.keys()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const shown = all.filter((v) => v.toLowerCase().includes(search.toLowerCase()));
  const most = Math.max(1, ...Array.from(counts.values()));
  const selected = chosen ?? all;
  const rows = selected.reduce((sum, v) => sum + (counts.get(v) ?? 0), 0);
  const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);

  // "Everything ticked" is stored as no filter at all
  const choose = (values: string[]) => onModelChange(values.length === all.length ? null : values);
  const toggle = (value: string) =>
    choose(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  const ticked = shown.filter((v) => selected.includes(v)).length;
  // Select all works on what the search shows
  const toggleShown = () =>
    choose(
      ticked === shown.length
        ? selected.filter((v) => !shown.includes(v))
        : Array.from(new Set([...selected, ...shown]))
    );

  const order = (direction: 'asc' | 'desc') => {
    const next = sort === direction ? null : direction;
    api.applyColumnState({ state: [{ colId: column.getColId(), sort: next }], defaultState: { sort: null } });
    setSort(next);
  };

  const sortButton = (direction: 'asc' | 'desc', text: string, Icon: typeof ArrowDownAZ) => (
    <button
      type="button"
      aria-pressed={sort === direction}
      onClick={() => order(direction)}
      className={`values-filter-button panel ${
        sort === direction
          ? 'values-filter-button-2'
          : 'values-filter-button-3'
      }`}
    >
      <Icon className="values-filter-icon" /> {text}
    </button>
  );

  return (
    <div className="values-filter-div filter-pop">
      <div className="values-filter-div-2 hub-night">
        <div>
          <p className="values-filter-p">{colDef.headerName}</p>
          <p className="values-filter-p-2">{selected.length} of {all.length} selected</p>
        </div>
        <button type="button" aria-label="Close filter" onClick={() => api.hidePopupMenu()} className="values-filter-button-4">
          <X className="values-filter-icon" />
        </button>
      </div>
      <div className="values-filter-div-3">
        <div className="values-filter-div-4">
          {sortButton('asc', 'A to Z', ArrowDownAZ)}
          {sortButton('desc', 'Z to A', ArrowUpAZ)}
        </div>
        <div className="values-filter-div-5">
          <Search className="values-filter-search" />
          <input
            aria-label="Search values"
            placeholder="Search values..."
            className="values-filter-input panel"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="values-filter-button-5">
              <X className="values-filter-icon" />
            </button>
          )}
        </div>
        {shown.length > 0 && (
          <label className="values-filter-label">
            <input type="checkbox" className="values-filter-input-2 peer" checked={ticked === shown.length} onChange={toggleShown} />
            <Box state={ticked === shown.length ? 'on' : ticked ? 'some' : 'off'} />
            Select all{search && ' results'}
          </label>
        )}
        <div className="values-filter-div-6">
          {shown.map((value) => {
            const on = selected.includes(value);
            return (
              <div key={value} className="values-filter-div-7 group">
                {/* How common the value is */}
                <Bar percent={((counts.get(value) ?? 0) / most) * 100} className="values-filter-bar" fill="values-filter-bar-2" radius={6} />
                <label className="values-filter-label-2">
                  <input type="checkbox" className="values-filter-input-2 peer" checked={on} onChange={() => toggle(value)} />
                  <Box state={on ? 'on' : 'off'} />
                  <span className={`values-filter-span-4 ${on ? 'values-filter-span-5' : 'values-filter-span-6'}`} title={value}>{value || '(blank)'}</span>
                </label>
                <button type="button" onClick={() => choose([value])} className="values-filter-button-6">
                  Only
                </button>
                <span className="values-filter-span-7">{counts.get(value)}</span>
              </div>
            );
          })}
          {shown.length === 0 && <p className="values-filter-p-3">No values match “{search}”.</p>}
        </div>
      </div>
      <div className="values-filter-div-8">
        <span className="values-filter-span-8">Showing {rows} of {total} rows</span>
        <button type="button" disabled={!chosen} onClick={() => onModelChange(null)} className="values-filter-button-7">
          Reset
        </button>
      </div>
    </div>
  );
};

export default ValuesFilter;
