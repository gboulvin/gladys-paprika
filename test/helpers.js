// Shared fixtures: a fake Paprika cloud answering fetch, no network.
import { dayKey, addDays } from '../src/paprika.js';

export const CONFIG = { email: 'cook@example.com', password: 'secret', poll_frequency: 900 };

const today = dayKey(new Date());
const tomorrow = dayKey(addDays(new Date(), 1));

export const MEALS = [
  { uid: 'm1', name: 'Pasta', date: `${today} 00:00:00`, type: 1, order_flag: 0 },
  { uid: 'm2', name: 'Soup', date: `${today} 00:00:00`, type: 2, order_flag: 0 },
  { uid: 'm3', name: 'Pancakes', date: `${tomorrow} 00:00:00`, type: 0, order_flag: 0 },
];
export const GROCERIES = [
  { uid: 'g1', name: 'Milk', purchased: false },
  { uid: 'g2', name: 'Eggs', purchased: true },
];

/** Replace globalThis.fetch with a fake Paprika; `data` can be mutated. */
export function mockPaprika(t, data = {}) {
  const calls = [];
  const db = {
    meals: [...MEALS],
    groceries: [...GROCERIES],
    recipes: [{ uid: 'r1' }, { uid: 'r2' }],
    ...data,
  };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({ path, init });
    const ok = (result) => ({ ok: true, status: 200, json: async () => ({ result }) });
    if (path.endsWith('/account/login/')) {
      const body = new URLSearchParams(init.body);
      return body.get('password') === 'secret'
        ? ok({ token: 'tok' })
        : { ok: false, status: 401, json: async () => ({}) };
    }
    if (init.headers.Authorization !== 'Bearer tok') {
      return { ok: false, status: 401, json: async () => ({}) };
    }
    if (path.endsWith('/sync/recipes/')) return ok(db.recipes);
    if (path.endsWith('/sync/meals/')) return ok(db.meals);
    if (path.endsWith('/sync/groceries/')) return ok(db.groceries);
    return { ok: false, status: 404, json: async () => ({}) };
  });
  return { calls, db };
}
