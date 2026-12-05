import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults, with empty credentials', () => {
  assert.deepEqual(normalizeConfig(), { ...DEFAULT_CONFIG, email: '', password: '' });
});

test('normalizeConfig trims the email and keeps the password as typed', () => {
  const config = normalizeConfig({ email: ' a@b.fr ', password: ' pw ' });
  assert.equal(config.email, 'a@b.fr');
  assert.equal(config.password, ' pw ');
});

test('normalizeConfig coerces the interval and never goes below 5 minutes', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 10 }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 900);
});
