import { RefObject, useEffect } from 'react';

/** Copies each column heading onto its cells so that CSS can show table rows as cards on phones. */
export const useStackedTables = (root: RefObject<HTMLElement>) => {
  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    const label = () =>
      element.querySelectorAll('table').forEach((table) => {
        const headings = Array.from(table.querySelectorAll('thead th'), (th) => th.textContent ?? '');
        table.querySelectorAll('tbody tr').forEach((row) =>
          Array.from(row.children).forEach((cell, i) => cell.setAttribute('data-label', headings[i] ?? ''))
        );
      });
    label();
    const observer = new MutationObserver(label);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [root]);
};
