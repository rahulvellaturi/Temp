import { useState } from 'react';
import type { Option } from '@/lib/format';

export interface FilterSelect<T> {
  label: string;
  options: Option[];
  value: (item: T) => string | undefined;
}

/** Free-text search plus any number of drop-down filters over a list. */
export function useFilter<T>(items: T[], text: (item: T) => string, selects: FilterSelect<T>[] = []) {
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const rows = items.filter(
    (item) =>
      text(item).toLowerCase().includes(search.toLowerCase()) &&
      selects.every((s) => !chosen[s.label] || s.value(item) === chosen[s.label])
  );

  return {
    rows,
    bar: {
      search,
      setSearch,
      chosen,
      choose: (name: string, value: string) => setChosen((c) => ({ ...c, [name]: value })),
      clear: () => {
        setSearch('');
        setChosen({});
      },
      selects: selects.map(({ label, options }) => ({ label, options })),
    },
  };
}
