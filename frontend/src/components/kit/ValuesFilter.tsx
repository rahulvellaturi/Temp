import React, { useState } from 'react';
import { ArrowDownAZ, ArrowUpAZ, Check, Minus, Search, X } from 'lucide-react';
import { CustomFilterProps, useGridFilter } from 'ag-grid-react';
import Bar from '@/components/kit/Bar';

const Box: React.FC<{ state: 'on' | 'off' | 'some' }> = ({ state }) => (
  <span
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400 ${
      state === 'off' ? 'border-neutral-300 bg-white' : 'border-indigo-600 bg-indigo-600 text-white'
    }`}
  >
    {state === 'on' && <Check className="h-3 w-3" strokeWidth={3} />}
    {state === 'some' && <Minus className="h-3 w-3" strokeWidth={3} />}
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
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 font-medium transition ${
        sort === direction
          ? 'border-transparent bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow'
          : 'border-neutral-200 text-neutral-600 hover:border-indigo-300 hover:bg-indigo-50'
      }`}
    >
      <Icon className="h-4 w-4" /> {text}
    </button>
  );

  return (
    <div className="filter-pop w-72 overflow-hidden rounded-xl bg-white text-sm">
      <div className="hub-night flex items-center justify-between px-4 py-3 text-white">
        <div>
          <p className="font-semibold">{colDef.headerName}</p>
          <p className="text-xs text-emerald-300">{selected.length} of {all.length} selected</p>
        </div>
        <button type="button" aria-label="Close filter" onClick={() => api.hidePopupMenu()} className="rounded-full p-1 hover:bg-white/20">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-2 p-3">
        <div className="flex gap-2">
          {sortButton('asc', 'A to Z', ArrowDownAZ)}
          {sortButton('desc', 'Z to A', ArrowUpAZ)}
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            aria-label="Search values"
            placeholder="Search values..."
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-8 pr-8 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-700">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {shown.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2 border-b border-neutral-100 px-2 pb-2 font-medium">
            <input type="checkbox" className="peer sr-only" checked={ticked === shown.length} onChange={toggleShown} />
            <Box state={ticked === shown.length ? 'on' : ticked ? 'some' : 'off'} />
            Select all{search && ' results'}
          </label>
        )}
        <div className="max-h-44 overflow-y-auto">
          {shown.map((value) => {
            const on = selected.includes(value);
            return (
              <div key={value} className="group relative flex items-center rounded-lg hover:bg-indigo-50">
                {/* How common the value is */}
                <Bar percent={((counts.get(value) ?? 0) / most) * 100} className="absolute left-0 top-1 h-[calc(100%-0.5rem)] w-full" fill="fill-indigo-100/60" radius={6} />
                <label className="relative flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2 py-1.5">
                  <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(value)} />
                  <Box state={on ? 'on' : 'off'} />
                  <span className={`truncate ${on ? 'text-neutral-900' : 'text-neutral-400'}`} title={value}>{value || '(blank)'}</span>
                </label>
                <button type="button" onClick={() => choose([value])} className="relative px-1 text-xs font-semibold text-indigo-600 opacity-0 focus:opacity-100 group-hover:opacity-100">
                  Only
                </button>
                <span className="relative mr-2 rounded-full bg-neutral-100 px-2 text-xs text-neutral-600">{counts.get(value)}</span>
              </div>
            );
          })}
          {shown.length === 0 && <p className="py-4 text-center text-neutral-500">No values match “{search}”.</p>}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50 px-4 py-2 text-xs">
        <span className="text-neutral-600">Showing {rows} of {total} rows</span>
        <button type="button" disabled={!chosen} onClick={() => onModelChange(null)} className="font-semibold text-indigo-600 disabled:text-neutral-300">
          Reset
        </button>
      </div>
    </div>
  );
};

export default ValuesFilter;
