// Unit tests for engine/intent.js. Plain Node 22+, no npm:  node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

let instance = 0;
// Each test gets a fresh module instance reading whatever is in `mem` now.
const fresh = () => import(`../engine/intent.js?i=${instance++}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('empty storage boots with defaults and a structural prior', async () => {
  mem.clear();
  const I = await fresh();
  assert.equal(I.prefs.rememberActivity, true);
  assert.equal(I.prefs.lastMapId, null);
  assert.deepEqual(I.rankNodes('m', ['a', 'hub', 'b'], { hub: 9, a: 1 }, 9), ['hub', 'a', 'b']);
  assert.equal(I.likelyNext('m', 'a', ['b']), null);
});

test('corrupt or foreign storage falls back to a blank store', async () => {
  mem.clear();
  mem.set('ge-intent-v1', '{not json');
  mem.set('ge-prefs-v1', '"just a string"');
  const I = await fresh();
  assert.equal(I.intentCount(), 0);
  assert.equal(I.prefs.rememberActivity, true);
});

test('selections, hops, paths and searches rank by use', async () => {
  mem.clear();
  const I = await fresh();
  I.recordOpen('dev');
  const trail = ['api', 'user', 'api', 'billing', 'api', 'billing'];
  trail.forEach((id, i) => I.recordSelect('dev', id, trail[i - 1], i > 0));
  I.recordPath('dev', 'api', 'billing');
  I.recordPath('dev', 'api', 'billing');
  I.recordPath('dev', 'api', 'user');
  I.recordSearch('dev', '  Billing  ');
  I.recordSearch('dev', 'x');

  assert.equal(I.prefs.lastMapId, 'dev');
  assert.equal(I.rankNodes('dev', ['user', 'billing', 'api'])[0], 'api');
  assert.deepEqual(I.suggestTargets('dev', 'api', new Set(['billing', 'user'])).map((t) => t.id), ['billing', 'user']);
  assert.deepEqual(I.suggestTargets('dev', 'api', new Set(['user'])).map((t) => t.id), ['user']);
  assert.equal(I.likelyNext('dev', 'api', ['user', 'billing']), 'billing');
  assert.deepEqual(I.recentSearches('dev'), ['billing']);
});

test('buckets and maps are capped', async () => {
  mem.clear();
  const I = await fresh();
  for (let i = 0; i < 9; i++) I.recordSearch('m', `query ${i}`);
  assert.equal(I.recentSearches('m').length, 5);
  for (let i = 0; i < 25; i++) I.recordOpen(`map-${i}`);
  I.recordSelect('map-24', 'n1');
  assert.ok(I.intentCount() >= 1);
  await sleep(600);
  const saved = JSON.parse(mem.get('ge-intent-v1'));
  assert.equal(Object.keys(saved.maps).length, 20);
});

test('writes are debounced and stored as ids only', async () => {
  mem.clear();
  const I = await fresh();
  I.recordOpen('dev');
  I.recordSelect('dev', 'api-gateway');
  assert.equal(mem.has('ge-intent-v1'), false);
  await sleep(600);
  const raw = mem.get('ge-intent-v1');
  assert.ok(raw.includes('api-gateway'));
  assert.ok(raw.length < 1024);
});

test('opting out deletes intent, forgets the last map and stops writes', async () => {
  mem.clear();
  const I = await fresh();
  I.recordOpen('dev');
  I.recordSelect('dev', 'api');
  await sleep(600);
  assert.ok(mem.has('ge-intent-v1'));

  I.savePrefs({ rememberActivity: false });
  assert.equal(mem.has('ge-intent-v1'), false);
  assert.equal(JSON.parse(mem.get('ge-prefs-v1')).lastMapId, null);

  I.recordOpen('other');
  I.recordSelect('other', 'x');
  I.recordSearch('other', 'secret');
  await sleep(600);
  assert.equal(mem.has('ge-intent-v1'), false);
  assert.equal(I.intentCount(), 0);
  assert.equal(I.prefs.lastMapId, null);
});

test('frecency decays with a 14 day half life', async () => {
  const I = await fresh();
  const now = Date.now();
  assert.equal(I.score({ n: 4, t: now }, now), 4);
  assert.ok(Math.abs(I.score({ n: 4, t: now - 14 * 864e5 }, now) - 2) < 1e-9);
  assert.equal(I.score(undefined), 0);
});
