import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SetSummary } from './types';

export type OwnedEntry = { set: SetSummary; qty: number; addedAt: number };
export type WishEntry = { set: SetSummary; addedAt: number };
export type CheckEntry = {
  set: SetSummary;
  /** clé de pièce -> nombre trouvé */
  found: Record<string, number>;
  /** nombre total de pièces à trouver (hors pièces de rechange) */
  total: number;
  updatedAt: number;
};

type State = {
  apiKey: string;
  owned: Record<string, OwnedEntry>;
  wishlist: Record<string, WishEntry>;
  checks: Record<string, CheckEntry>;
  recent: SetSummary[];
  onboarded: boolean;
  /** Premium simulé quand RevenueCat n'est pas configuré (aperçu / Expo Go). */
  demoPremium: boolean;

  setOnboarded: (v: boolean) => void;
  setDemoPremium: (v: boolean) => void;
  setApiKey: (k: string) => void;
  addOwned: (s: SetSummary) => void;
  setOwnedQty: (setNum: string, qty: number) => void;
  toggleWish: (s: SetSummary) => void;
  ensureCheck: (s: SetSummary, total: number) => void;
  setFound: (setNum: string, key: string, count: number) => void;
  resetCheck: (setNum: string) => void;
  removeCheck: (setNum: string) => void;
  pushRecent: (s: SetSummary) => void;
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      apiKey: '',
      owned: {},
      wishlist: {},
      checks: {},
      recent: [],
      onboarded: false,
      demoPremium: false,

      setOnboarded: (onboarded) => set({ onboarded }),
      setDemoPremium: (demoPremium) => set({ demoPremium }),
      setApiKey: (apiKey) => set({ apiKey }),

      addOwned: (s) =>
        set((st) => {
          const wishlist = { ...st.wishlist };
          delete wishlist[s.set_num]; // un set possédé sort de la liste de souhaits
          return {
            wishlist,
            owned: { ...st.owned, [s.set_num]: { set: s, qty: 1, addedAt: Date.now() } },
          };
        }),

      setOwnedQty: (setNum, qty) =>
        set((st) => {
          const owned = { ...st.owned };
          if (qty <= 0) delete owned[setNum];
          else if (owned[setNum]) owned[setNum] = { ...owned[setNum], qty };
          return { owned };
        }),

      toggleWish: (s) =>
        set((st) => {
          const wishlist = { ...st.wishlist };
          if (wishlist[s.set_num]) delete wishlist[s.set_num];
          else wishlist[s.set_num] = { set: s, addedAt: Date.now() };
          return { wishlist };
        }),

      ensureCheck: (s, total) =>
        set((st) => {
          const cur = st.checks[s.set_num];
          if (cur && cur.total === total) return {};
          return {
            checks: {
              ...st.checks,
              [s.set_num]: cur
                ? { ...cur, total }
                : { set: s, found: {}, total, updatedAt: Date.now() },
            },
          };
        }),

      setFound: (setNum, key, count) =>
        set((st) => {
          const cur = st.checks[setNum];
          if (!cur) return {};
          const found = { ...cur.found };
          if (count <= 0) delete found[key];
          else found[key] = count;
          return { checks: { ...st.checks, [setNum]: { ...cur, found, updatedAt: Date.now() } } };
        }),

      resetCheck: (setNum) =>
        set((st) => {
          const cur = st.checks[setNum];
          if (!cur) return {};
          return { checks: { ...st.checks, [setNum]: { ...cur, found: {}, updatedAt: Date.now() } } };
        }),

      removeCheck: (setNum) =>
        set((st) => {
          const checks = { ...st.checks };
          delete checks[setNum];
          return { checks };
        }),

      pushRecent: (s) =>
        set((st) => ({
          recent: [s, ...st.recent.filter((r) => r.set_num !== s.set_num)].slice(0, 30),
        })),
    }),
    {
      name: 'briqo-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ apiKey, owned, wishlist, checks, recent, onboarded, demoPremium }) => ({
        apiKey,
        owned,
        wishlist,
        checks,
        recent,
        onboarded,
        demoPremium,
      }),
    }
  )
);

/** Cherche un résumé de set déjà connu localement (collection, souhaits, historique). */
export function findKnownSet(setNum: string): SetSummary | null {
  const st = useStore.getState();
  return (
    st.owned[setNum]?.set ??
    st.wishlist[setNum]?.set ??
    st.checks[setNum]?.set ??
    st.recent.find((r) => r.set_num === setNum) ??
    null
  );
}

export function checkFoundTotal(c: CheckEntry) {
  return Object.values(c.found).reduce((a, b) => a + b, 0);
}

export function useHydrated() {
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}
