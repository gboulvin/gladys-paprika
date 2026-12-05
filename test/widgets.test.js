import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { PAPRIKA_MENU_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { resetState } from '../src/paprika.js';
import { CONFIG, mockPaprika } from './helpers.js';

const gladys = createFakeGladys();
const widget = WIDGETS[PAPRIKA_MENU_WIDGET];
const getContent = (config = CONFIG) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

beforeEach(() => resetState());

test('the menu content is rendered exactly as sent', async (t) => {
  mockPaprika(t);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const list = content.components.find((c) => c.type === 'card-list');
  assert.deepEqual(
    list.items.map((item) => item.title),
    ['Pasta', 'Soup'],
  );
});

test('the empty, unconfigured and unreachable states are valid too', async (t) => {
  mockPaprika(t, { meals: [] });
  const empty = await getContent();
  assert.deepEqual(validateWidgetContent(empty), []);
  assert.ok(empty.components.some((c) => c.type === 'text'));

  const unconfigured = await getContent({ email: '', password: '' });
  assert.deepEqual(validateWidgetContent(unconfigured), []);

  resetState();
  mockPaprika(t);
  const unreachable = await getContent({ ...CONFIG, password: 'wrong' });
  assert.deepEqual(validateWidgetContent(unreachable), []);
  assert.ok(unreachable.components.some((c) => c.type === 'text'));
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockPaprika(t);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, CONFIG).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reads Paprika and answers a short toast', async (t) => {
  const { calls } = mockPaprika(t);
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, {
    actionKey: button.action.key,
    params: {},
    config: CONFIG,
  });
  assert.ok(message.en && message.en.length <= 200);
  assert.ok(calls.length > 0);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, config: CONFIG }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
