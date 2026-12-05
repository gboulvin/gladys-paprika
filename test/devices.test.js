import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { resetState } from '../src/paprika.js';
import { CONFIG, mockPaprika } from './helpers.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CONFIG);

test('every blueprint exposes the required shape', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(typeof bp.key, 'string', 'key must be a string');
    assert.equal(typeof bp.deviceExternalId, 'function', 'deviceExternalId must be a function');
    assert.equal(typeof bp.buildDevice, 'function', 'buildDevice must be a function');
  }
});

test('buildDiscoveredDevices returns one payload per blueprint', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, DEVICE_BLUEPRINTS.length);
  for (const device of devices) {
    assert.equal(typeof device.name, 'string');
    assert.ok(device.external_id, 'each device has an external_id');
    assert.ok(Array.isArray(device.features) && device.features.length > 0);
  }
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does: external_id
  // prefix, known category/type/unit, poll_frequency... A refusal is a 400
  // for the WHOLE list, so no device would show up in the Discovery tab.
  // Since SDK 0.16.1 it also refuses a feature missing a column Gladys needs
  // to create it (see the next test).
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  // Gladys stores these columns NOT NULL, without a default. The discovery
  // publication does not check them on every core: a missing one then fails
  // only when the user clicks "Add", with an HTTP 422 such as
  // "t_device_feature.min cannot be null". The SDK fake refuses it on
  // publication (previous test); this one names the faulty feature, and also
  // checks that min does not exceed max, which the fake leaves alone.
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name ?? feature.external_id}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min must be a finite number`);
      assert.ok(Number.isFinite(feature.max), `${where}: max must be a finite number`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('Gladys polls exactly the devices that implement onPoll', () => {
  // A device carrying a `poll_frequency` is polled: a recent core sets
  // `should_poll: true` on it by itself, an older one needs it explicit, and
  // an explicit `should_poll: false` is never polled on either.
  const frequencies = Object.values(DEVICE_POLL_FREQUENCIES);
  for (const bp of DEVICE_BLUEPRINTS) {
    const device = bp.buildDevice(gladys, config);
    if (typeof bp.onPoll === 'function') {
      assert.ok(frequencies.includes(device.poll_frequency), `${bp.key}: invalid poll_frequency`);
      assert.equal(
        device.should_poll,
        true,
        `${bp.key}: the older cores poll only with should_poll`,
      );
    } else {
      assert.ok(
        device.poll_frequency === undefined || device.should_poll === false,
        `${bp.key}: polled for nothing`,
      );
    }
  }
});

test('the poller reads a device at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  resetState();
  mockPaprika(t);
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const account = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(fresh) };
  const everyFiveMinutes = normalizeConfig({ ...CONFIG, poll_frequency: 300 });

  assert.equal(await pollDevice(fresh, account, everyFiveMinutes), true, 'the first poll reads');
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(
      await pollDevice(fresh, account, everyFiveMinutes),
      false,
      `skipped at ${minute} min`,
    );
  }
  // Gladys' tick may land a little early: the read is still due.
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(fresh, account, everyFiveMinutes), true, 'read again at 5 min');
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  resetState();
  const pollDevice = createPoller();
  const account = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(gladys) };
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('network down');
  });
  await assert.rejects(pollDevice(gladys, account, config), /network down/);

  globalThis.fetch.mock.restore();
  mockPaprika(t);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, account, config), true, 'not delayed by the failure');
  assert.equal(gladys.fake.lastState(`${account.external_id}:recipes`), 2);
});

test('the poller ignores an unknown device', async () => {
  const pollDevice = createPoller();
  assert.equal(await pollDevice(gladys, { external_id: 'does-not-exist' }, config), false);
});

test('findBlueprintByDevice routes an external_id back to its owner blueprint', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    const external_id = bp.deviceExternalId(gladys);
    assert.equal(findBlueprintByDevice(gladys, { external_id }), bp);
  }
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'does-not-exist' }), undefined);
});

test('the account device keeps its stable external ids', () => {
  // Gladys keys history, scenes and dashboards on them: never change them.
  const [device] = buildDiscoveredDevices(gladys, config);
  const ids = device.features.map((f) => f.external_id.split(':').pop());
  assert.deepEqual(ids, [
    'recipes',
    'meals_today',
    'groceries_to_buy',
    'menu_today',
    'menu_tomorrow',
  ]);
});

test('the test_connection action returns a message in four languages', async (t) => {
  resetState();
  mockPaprika(t);
  const message = await DEVICE_BLUEPRINTS[0].actions.test_connection(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /2/, lang);
  }
});
