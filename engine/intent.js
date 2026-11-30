// Graph Explorer intent memory: what a reader tends to open, select, path and
// search, kept on this device only and ranked by frecency. Pure module: no DOM,
// no network, nothing written to the URL. Read and write through core.js so a
// blocked or full store degrades to in-memory behaviour instead of throwing.
import { safeReadJson, safeWriteJson } from './core.js';

export const INTENT_KEY = 'ge-intent-v1';
export const PREFS_KEY = 'ge-prefs-v1';

const HALF_LIFE_DAYS = 14;
const DAY_MS = 864e5;
const WRITE_DELAY_MS = 500;
const SEARCH_MAX_CHARS = 64;
const CAP = { maps: 20, nodes: 50, hops: 100, paths: 20, searches: 5 };

const blankStore = () => ({ v: 1, maps: {} });
const defaultPrefs = () => ({ v: 1, rememberActivity: true, lastMapId: null, hintsSeen: {} });

// Frecency: use count halved every HALF_LIFE_DAYS since the last use.
export function score(entry, now = Date.now()) {
  if (!entry || !Number.isFinite(entry.n) || !Number.isFinite(entry.t)) return 0;
  return entry.n * 0.5 ** (Math.max(0, now - entry.t) / DAY_MS / HALF_LIFE_DAYS);
}

function readStore() {
  const raw = safeReadJson(INTENT_KEY, blankStore());
  return raw.v === 1 && raw.maps && typeof raw.maps === 'object' ? raw : blankStore();
}

let store = readStore();
// Exported as a live binding: importers always see the current preferences.
export let prefs = { ...defaultPrefs(), ...safeReadJson(PREFS_KEY, {}) };

const remembering = () => prefs.rememberActivity !== false;

function bump(bucket, key, cap) {
  const prev = bucket[key];
  bucket[key] = { n: (prev?.n || 0) + 1, t: Date.now() };
  const keys = Object.keys(bucket);
  if (keys.length <= cap) return;
  keys.sort((a, b) => score(bucket[a]) - score(bucket[b]))
    .slice(0, keys.length - cap)
    .forEach((k) => delete bucket[k]);
}

function mapEntry(mapId) {
  store.maps[mapId] ||= { opens: { n: 0, t: 0 }, nodes: {}, hops: {}, paths: {}, searches: {} };
  return store.maps[mapId];
}

let writeTimer = null;
function persist() {
  if (!remembering()) return;
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => safeWriteJson(INTENT_KEY, store), WRITE_DELAY_MS);
}

export function savePrefs(patch) {
  prefs = { ...prefs, ...patch };
  if (!remembering()) {
    prefs.lastMapId = null;
    clearIntent();
  }
  safeWriteJson(PREFS_KEY, prefs);
}

export function clearIntent() {
  store = blankStore();
  clearTimeout(writeTimer);
  try { localStorage.removeItem(INTENT_KEY); } catch {}
}

export function recordOpen(mapId) {
  if (!mapId || !remembering()) return;
  const entry = mapEntry(mapId);
  entry.opens = { n: (entry.opens?.n || 0) + 1, t: Date.now() };
  const ids = Object.keys(store.maps);
  if (ids.length > CAP.maps) {
    ids.sort((a, b) => score(store.maps[a].opens) - score(store.maps[b].opens))
      .slice(0, ids.length - CAP.maps)
      .forEach((id) => delete store.maps[id]);
  }
  if (prefs.lastMapId !== mapId) savePrefs({ lastMapId: mapId });
  persist();
}

// wasNeighbor marks a hop along an edge, which is what "likely next" learns from.
export function recordSelect(mapId, nodeId, prevId, wasNeighbor) {
  if (!mapId || !nodeId || !remembering()) return;
  const entry = mapEntry(mapId);
  bump(entry.nodes, nodeId, CAP.nodes);
  if (prevId && wasNeighbor) bump(entry.hops, `${prevId}>${nodeId}`, CAP.hops);
  persist();
}

export function recordPath(mapId, fromId, toId) {
  if (!mapId || !fromId || !toId || !remembering()) return;
  bump(mapEntry(mapId).paths, `${fromId}>${toId}`, CAP.paths);
  persist();
}

export function recordSearch(mapId, query) {
  const q = String(query || '').trim().toLowerCase().slice(0, SEARCH_MAX_CHARS);
  if (!mapId || q.length < 2 || !remembering()) return;
  bump(mapEntry(mapId).searches, q, CAP.searches);
  persist();
}

// Frecency plus a light structural prior, so a fresh device still ranks hubs first.
export function rankNodes(mapId, ids, degree = {}, maxDegree = 1) {
  const m = store.maps[mapId];
  const value = (id) => score(m?.nodes[id]) + 0.2 * (degree[id] || 0) / Math.max(1, maxDegree);
  return [...ids].sort((a, b) => value(b) - value(a));
}

export function recentSearches(mapId) {
  const s = store.maps[mapId]?.searches || {};
  return Object.keys(s).sort((a, b) => score(s[b]) - score(s[a]));
}

export function suggestTargets(mapId, fromId, validIds, limit = 3) {
  const p = store.maps[mapId]?.paths || {};
  const prefix = `${fromId}>`;
  return Object.keys(p)
    .filter((k) => k.startsWith(prefix) && validIds.has(k.slice(prefix.length)))
    .sort((a, b) => score(p[b]) - score(p[a]))
    .slice(0, limit)
    .map((k) => ({ id: k.slice(prefix.length), uses: p[k].n }));
}

export function likelyNext(mapId, fromId, neighborIds) {
  const m = store.maps[mapId];
  if (!m || !neighborIds.length) return null;
  const value = (id) => score(m.hops[`${fromId}>${id}`]) * 2 + score(m.nodes[id]);
  const best = [...neighborIds].sort((a, b) => value(b) - value(a))[0];
  return value(best) >= 1 ? best : null;
}

export function intentCount() {
  return Object.values(store.maps).reduce((sum, m) =>
    sum + Object.keys(m.nodes || {}).length + Object.keys(m.hops || {}).length
      + Object.keys(m.paths || {}).length + Object.keys(m.searches || {}).length, 0);
}
