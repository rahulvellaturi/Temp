import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { Option } from '@/lib/format';

export interface FilterSelect<T> {
  label: string;
  options: Option[];
  value: (item: T) => string | undefined;
}

/** Free-text search plus any number of drop-down filters over a list. */
export function useFilter<T>(items: T[], text: (item: T) => string, selects: FilterSelect<T>[] = []) {
  // A link such as ?q=CLM-1 (from a notification) opens the list on that record
  const location = useLocation();
  const linked = new URLSearchParams(location.search).get('q');
  const [search, setSearch] = useState(linked ?? '');
  const [chosen, setChosen] = useState<Record<string, string>>({});

  // location.key changes on every visit, so clicking the same notification again works too
  useEffect(() => {
    if (linked === null) return;
    setSearch(linked);
    setChosen({});
  }, [linked, location.key]);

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
