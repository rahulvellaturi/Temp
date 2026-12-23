import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/components/ui/toaster';

/** Loads a list once; `loader` must be a stable (module level) function. */
export function useList<T>(loader: () => Promise<T[]>, what: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setItems(await loader());
    } catch (error: any) {
      toast.error(`Could not load ${what}`, error.message);
    } finally {
      setLoading(false);
    }
  }, [loader, what]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, setItems, loading, reload };
}
