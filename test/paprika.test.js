import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  fetchAccount,
  refreshPaprika,
  resetState,
  ensureSnapshot,
  groceriesToBuy,
} from '../src/paprika.js';
import { paprikaAccount } from '../src/devices/paprikaAccount.js';
import { CONFIG, GROCERIES, mockPaprika } from './helpers.js';

beforeEach(() => resetState());

const stateOf = (gladys, key) =>
  gladys.fake.states.findLast(
    (s) => s.device_feature_external_id === paprikaAccount.externalIds(gladys).feature(key),
  )?.state;

const textOf = (gladys, key) =>
  gladys.fake.states.findLast(
    (s) => s.device_feature_external_id === paprikaAccount.externalIds(gladys).feature(key),
  )?.text;

test('fetchAccount logs in once and reads recipes, meals and groceries', async (t) => {
  const { calls } = mockPaprika(t);
  const snapshot = await fetchAccount(CONFIG);
  await fetchAccount(CONFIG);
  assert.equal(snapshot.recipes, 2);
  assert.equal(snapshot.meals.length, 3);
  assert.equal(groceriesToBuy(snapshot), 1);
  assert.equal(calls.filter((c) => c.path.endsWith('/account/login/')).length, 1);
});

test('fetchAccount asks for credentials, and reports a refused login', async (t) => {
  mockPaprika(t);
  await assert.rejects(fetchAccount({ email: '', password: '' }), /email and password/);
  await assert.rejects(
    fetchAccount({ ...CONFIG, password: 'nope' }),
    /refused the email or password/,
  );
});

test('an expired token triggers one new login', async (t) => {
  const { calls } = mockPaprika(t);
  await fetchAccount(CONFIG);
  // First call after the login now answers 401 once.
  let first = true;
  const original = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (first && !String(url).includes('/account/login/')) {
      first = false;
      return { ok: false, status: 401, json: async () => ({}) };
    }
    return original(url, init);
  });
  await fetchAccount(CONFIG);
  assert.equal(calls.filter((c) => c.path.endsWith('/account/login/')).length, 2);
});

test('refreshPaprika publishes the states and the text menus', async (t) => {
  mockPaprika(t);
  const gladys = createFakeGladys();
  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  assert.equal(stateOf(gladys, 'recipes'), 2);
  assert.equal(stateOf(gladys, 'meals_today'), 2);
  assert.equal(stateOf(gladys, 'groceries_to_buy'), 1);
  assert.equal(textOf(gladys, 'menu_today'), 'Pasta · Soup');
  assert.equal(textOf(gladys, 'menu_tomorrow'), 'Pancakes');
});

test('the first read fires no event, later new entries do', async (t) => {
  const { db } = mockPaprika(t);
  const gladys = createFakeGladys();
  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is the baseline');

  db.meals = [
    ...db.meals,
    { uid: 'm4', name: 'Pizza', date: db.meals[0].date, type: 2, order_flag: 1 },
    { uid: 'old', name: 'Old', date: '2001-01-01 00:00:00', type: 1, order_flag: 0 },
  ];
  db.groceries = [...GROCERIES, { uid: 'g3', name: 'Flour', purchased: false }];
  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => [e.key, e.data.name]),
    [
      ['meal_planned', 'Pizza'],
      ['grocery_item_added', 'Flour'],
    ],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.meal_type, 'dinner');

  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  assert.equal(gladys.fake.sceneEvents.length, 2, 'nothing new, nothing fired');
});

test('concurrent refreshes share one read, and ensureSnapshot reuses a fresh one', async (t) => {
  const { calls } = mockPaprika(t);
  const gladys = createFakeGladys();
  await Promise.all([
    refreshPaprika(gladys, paprikaAccount, CONFIG),
    refreshPaprika(gladys, paprikaAccount, CONFIG),
  ]);
  await ensureSnapshot(gladys, paprikaAccount, CONFIG);
  assert.equal(calls.filter((c) => c.path.endsWith('/sync/meals/')).length, 1);
});
