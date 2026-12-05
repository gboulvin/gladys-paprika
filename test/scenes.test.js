import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { refreshPaprika, resetState } from '../src/paprika.js';
import { paprikaAccount } from '../src/devices/paprikaAccount.js';
import { CONFIG, GROCERIES, mockPaprika } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declaration = (key) => manifest.scene_actions.find((a) => a.key === key);

beforeEach(() => resetState());

function assertDeclared(key, outputs) {
  const declared = keysOf(declaration(key).outputs);
  for (const name of Object.keys(outputs)) {
    assert.ok(declared.includes(name), `output "${name}" is not declared, the core drops it`);
  }
}

test('refresh_paprika reads the cloud and returns the declared outputs', async (t) => {
  mockPaprika(t);
  const outputs = await SCENE_ACTIONS.refresh_paprika(createFakeGladys(), {
    fields: {},
    config: CONFIG,
  });
  assert.deepEqual(outputs, { recipes: 2, meals_today: 2, groceries_to_buy: 1 });
  assertDeclared('refresh_paprika', outputs);
});

test('get_menu returns the menu of today or tomorrow', async (t) => {
  mockPaprika(t);
  const gladys = createFakeGladys();
  const today = await SCENE_ACTIONS.get_menu(gladys, { fields: { day: 'today' }, config: CONFIG });
  assert.deepEqual(today, { menu: 'Pasta · Soup', meals: 2 });
  const tomorrow = await SCENE_ACTIONS.get_menu(gladys, {
    fields: { day: 'tomorrow' },
    config: CONFIG,
  });
  assert.deepEqual(tomorrow, { menu: 'Pancakes', meals: 1 });
  assertDeclared('get_menu', today);
});

test('a scene action fails without credentials, so the scene logs it', async (t) => {
  mockPaprika(t);
  await assert.rejects(
    SCENE_ACTIONS.get_menu(createFakeGladys(), {
      fields: { day: 'today' },
      config: { email: '', password: '' },
    }),
    /email and password/,
  );
});

test('scene event data only carries keys the trigger declares', async (t) => {
  const { db } = mockPaprika(t);
  const gladys = createFakeGladys();
  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  db.meals = [...db.meals, { ...db.meals[0], uid: 'new', name: 'Tacos' }];
  db.groceries = [...GROCERIES, { uid: 'g9', name: 'Rice', purchased: false }];
  await refreshPaprika(gladys, paprikaAccount, CONFIG);
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((tr) => tr.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(typeof value !== 'object');
    }
  }
  const meal = gladys.fake.sceneEvents[0].data;
  const options = manifest.scene_triggers[0].fields[0].options.map((o) => o.value);
  assert.ok(options.includes(meal.meal_type));
});
