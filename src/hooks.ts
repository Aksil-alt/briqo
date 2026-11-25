import { useEffect, useState } from 'react';
import { buildPool, type Pool } from './coverage';
import { getInventory } from './inventory';
import { useStore } from './store';
import type { InvPart } from './types';
import { errMsg } from './types';

export function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Charge (et met en cache) l'inventaire de tous les sets possédés, et en fait un stock. */
export function useOwnedPool(ignoreColor: boolean) {
  const owned = useStore((s) => s.owned);
  const [state, setState] = useState<{
    pool: Pool | null;
    loading: boolean;
    done: number;
    total: number;
    error: string | null;
  }>({ pool: null, loading: true, done: 0, total: 0, error: null });

  useEffect(() => {
    let cancelled = false;
    const entries = Object.values(owned);
    setState((s) => ({ ...s, loading: true, done: 0, total: entries.length, error: null }));
    (async () => {
      const sources: { inv: InvPart[]; copies: number }[] = [];
      let error: string | null = null;
      let done = 0;
      for (const e of entries) {
        try {
          const inv = await getInventory(e.set.set_num);
          if (inv) sources.push({ inv, copies: e.qty });
        } catch (err) {
          error = errMsg(err);
        }
        done++;
        if (cancelled) return;
        setState((s) => ({ ...s, done }));
      }
      if (!cancelled)
        setState({ pool: buildPool(sources, ignoreColor), loading: false, done, total: entries.length, error });
    })();
    return () => {
      cancelled = true;
    };
  }, [owned, ignoreColor]);

  return state;
}
