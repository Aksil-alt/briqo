import { demoSearch, demoSet, demoTheme, isDemo } from './demo';
import { useStore } from './store';
import type { RBMinifig, RBSet, RBSetPart, RBTheme } from './types';

const BASE = 'https://rebrickable.com/api/v3';
/** Rebrickable limite à ~1 requête/seconde : on sérialise toutes les requêtes. */
const MIN_GAP_MS = 1050;

type Page<T> = { count: number; next: string | null; results: T[] };

export class ApiKeyMissingError extends Error {
  constructor() {
    super('Ajoute ta clé API Rebrickable dans Réglages.');
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let lastCall = 0;
let queue: Promise<unknown> = Promise.resolve();

function schedule<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => undefined);
  return run;
}

export function getApiKey() {
  return useStore.getState().apiKey.trim() || process.env.EXPO_PUBLIC_REBRICKABLE_KEY || '';
}

export function hasApiKey(storeKey: string) {
  return !!(storeKey.trim() || process.env.EXPO_PUBLIC_REBRICKABLE_KEY);
}

async function get<T>(pathOrUrl: string, attempt = 0): Promise<T> {
  const key = getApiKey();
  if (!key) throw new ApiKeyMissingError();
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : BASE + pathOrUrl;
  const res = await schedule(() =>
    fetch(url, { headers: { Authorization: `key ${key}`, Accept: 'application/json' } })
  );
  if (res.status === 429 && attempt < 3) {
    await sleep(2000 * (attempt + 1));
    return get<T>(pathOrUrl, attempt + 1);
  }
  if (res.status === 401 || res.status === 403) throw new Error('Clé API refusée par Rebrickable.');
  if (res.status === 404) throw new Error('Introuvable sur Rebrickable.');
  if (!res.ok) throw new Error(`Erreur réseau (${res.status}).`);
  return (await res.json()) as T;
}

export async function searchSets(query: string, page = 1) {
  if (!getApiKey()) return demoSearch(query);
  return get<Page<RBSet>>(
    `/lego/sets/?search=${encodeURIComponent(query)}&page_size=30&page=${page}&ordering=-year`
  );
}

export async function latestSets(page = 1) {
  if (!getApiKey()) return demoSearch();
  const y = new Date().getFullYear();
  return get<Page<RBSet>>(
    `/lego/sets/?min_year=${y - 1}&min_parts=100&ordering=-year&page_size=30&page=${page}`
  );
}

export async function getSet(setNum: string) {
  if (isDemo(setNum)) return demoSet(setNum).set;
  return get<RBSet>(`/lego/sets/${encodeURIComponent(setNum)}/`);
}

const themeCache = new Map<number, RBTheme>();
export async function getTheme(id: number) {
  if (id < 0) return demoTheme(id);
  const hit = themeCache.get(id);
  if (hit) return hit;
  const t = await get<RBTheme>(`/lego/themes/${id}/`);
  themeCache.set(id, t);
  return t;
}

export async function getMinifigs(setNum: string) {
  if (isDemo(setNum)) return demoSet(setNum).minifigs;
  const p = await get<Page<RBMinifig>>(
    `/lego/sets/${encodeURIComponent(setNum)}/minifigs/?page_size=100`
  );
  return p.results;
}

export async function fetchAllSetParts(setNum: string) {
  if (isDemo(setNum)) return demoSet(setNum).parts;
  let url: string | null = `/lego/sets/${encodeURIComponent(setNum)}/parts/?page_size=1000&inc_minifig_parts=1`;
  const out: RBSetPart[] = [];
  while (url) {
    const page: Page<RBSetPart> = await get<Page<RBSetPart>>(url);
    out.push(...page.results);
    url = page.next;
  }
  return out;
}

/** Vérifie qu'une clé fonctionne (sans l'enregistrer). */
export async function testApiKey(key: string) {
  const res = await schedule(() =>
    fetch(`${BASE}/lego/colors/?page_size=1`, { headers: { Authorization: `key ${key.trim()}` } })
  );
  return res.ok;
}
