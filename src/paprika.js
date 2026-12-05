// -----------------------------------------------------------------------------
// Paprika Recipe Manager cloud client + the shared snapshot of the account.
//
// Paprika has no official public API: this uses the sync API its own apps talk
// to (login with the account email and password, then a bearer token). It is
// read-only here: recipes, the meal planner and the grocery list.
//
// `refreshPaprika` is the single place that reads the cloud. It is reached by
// the poller, the `test_connection` action, the scene actions and the widget,
// so the device states, the scene triggers and the widget always agree.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MEAL_TYPES } from './i18n.js';

const logger = createLogger({ name: 'paprika' });

const API_URL = 'https://www.paprikaapp.com/api/v2';
const REQUEST_TIMEOUT_MS = 15_000;

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const MEAL_PLANNED_TRIGGER = 'meal_planned';
export const GROCERY_ADDED_TRIGGER = 'grocery_item_added';
export const SCENE_TRIGGER_KEYS = [MEAL_PLANNED_TRIGGER, GROCERY_ADDED_TRIGGER];

// The core admits 300 scene events per minute: a burst (first sync of a big
// planner) is capped well below.
const MAX_EVENTS_PER_REFRESH = 10;

// The login token is kept in memory only (never logged, never written).
let session = { key: null, token: null, pending: null };

// What the previous refresh saw, to fire an event only for NEW entries. `null`
// = first read since the start: it is the baseline, not a burst of events.
let state = { snapshot: null, seenMeals: null, seenGroceries: null, inFlight: null };

/** Forget everything (tests, and a change of credentials). */
export function resetState() {
  session = { key: null, token: null, pending: null };
  state = { snapshot: null, seenMeals: null, seenGroceries: null, inFlight: null };
}

export function hasCredentials(config) {
  return Boolean(config.email && config.password);
}

async function request(path, { token, body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: body ? new URLSearchParams(body).toString() : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    const error = new Error(`Paprika answered HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const json = await response.json();
  if (json.error) {
    throw new Error(`Paprika error: ${json.error.message ?? 'unknown'}`);
  }
  return json.result;
}

// Parallel reads share one login (a burst of logins can be rate-limited).
function login(config) {
  if (!session.pending) {
    session.pending = doLogin(config).finally(() => {
      session.pending = null;
    });
  }
  return session.pending;
}

async function doLogin(config) {
  try {
    const result = await request('/account/login/', {
      body: { email: config.email, password: config.password },
    });
    if (!result?.token) {
      throw new Error('no token in the answer');
    }
    session = { ...session, key: `${config.email}\n${config.password}`, token: result.token };
  } catch (err) {
    const wrongCredentials = err.status === 401 || err.status === 403;
    throw new Error(
      wrongCredentials
        ? 'Paprika refused the email or password.'
        : `Paprika login failed: ${err.message}`,
      { cause: err },
    );
  }
}

async function authorizedGet(config, path) {
  if (session.key !== `${config.email}\n${config.password}`) {
    await login(config);
  }
  try {
    return await request(path, { token: session.token });
  } catch (err) {
    if (err.status !== 401) {
      throw err;
    }
    // Expired token: log in again once.
    await login(config);
    return request(path, { token: session.token });
  }
}

/** Local `YYYY-MM-DD` of a Date (the planner stores calendar days). */
export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A copy of `date` moved by `days` calendar days (DST-safe). */
export function addDays(date, days) {
  const moved = new Date(date);
  moved.setDate(moved.getDate() + days);
  return moved;
}

function normalizeMeals(raw) {
  return (Array.isArray(raw) ? raw : [])
    .filter((meal) => !meal.deleted && typeof meal.date === 'string')
    .map((meal) => ({
      uid: String(meal.uid),
      name: String(meal.name ?? '').trim() || '?',
      day: meal.date.slice(0, 10),
      type: MEAL_TYPES[meal.type] ? meal.type : 0,
      order: Number(meal.order_flag ?? 0),
    }))
    .sort((a, b) => a.day.localeCompare(b.day) || a.type - b.type || a.order - b.order);
}

function normalizeGroceries(raw) {
  return (Array.isArray(raw) ? raw : [])
    .filter((item) => !item.deleted)
    .map((item) => ({
      uid: String(item.uid),
      name: String(item.name ?? '').trim() || '?',
      purchased: Boolean(item.purchased),
    }));
}

/** Read the whole account. Rejects with a readable message on failure. */
export async function fetchAccount(config) {
  if (!hasCredentials(config)) {
    throw new Error('Enter the Paprika email and password in the configuration first.');
  }
  const [recipes, meals, groceries] = await Promise.all([
    authorizedGet(config, '/sync/recipes/'),
    authorizedGet(config, '/sync/meals/'),
    authorizedGet(config, '/sync/groceries/'),
  ]);
  return {
    recipes: Array.isArray(recipes) ? recipes.length : 0,
    meals: normalizeMeals(meals),
    groceries: normalizeGroceries(groceries),
    fetchedAt: Date.now(),
  };
}

/** The meals of a day, and the counters derived from a snapshot. */
export function mealsOfDay(snapshot, day) {
  return snapshot.meals.filter((meal) => meal.day === day);
}

export function menuText(meals) {
  return meals.map((meal) => meal.name).join(' · ');
}

export function groceriesToBuy(snapshot) {
  return snapshot.groceries.filter((item) => !item.purchased).length;
}

export function lastSnapshot() {
  return state.snapshot;
}

async function publishAndFire(gladys, device, snapshot, now) {
  const today = dayKey(now);
  const tomorrow = dayKey(addDays(now, 1));
  const todayMeals = mealsOfDay(snapshot, today);
  const ids = device.ids;
  await gladys.publishStates([
    { device_feature_external_id: ids.feature('recipes'), state: snapshot.recipes },
    { device_feature_external_id: ids.feature('meals_today'), state: todayMeals.length },
    {
      device_feature_external_id: ids.feature('groceries_to_buy'),
      state: groceriesToBuy(snapshot),
    },
    {
      device_feature_external_id: ids.feature('menu_today'),
      text: menuText(todayMeals),
    },
    {
      device_feature_external_id: ids.feature('menu_tomorrow'),
      text: menuText(mealsOfDay(snapshot, tomorrow)),
    },
  ]);

  const mealUids = new Set(snapshot.meals.map((meal) => meal.uid));
  const groceryUids = new Set(snapshot.groceries.map((item) => item.uid));
  const events = [];
  if (state.seenMeals) {
    for (const meal of snapshot.meals) {
      // A past day being edited is not news.
      if (!state.seenMeals.has(meal.uid) && meal.day >= today) {
        events.push([
          MEAL_PLANNED_TRIGGER,
          { meal_type: MEAL_TYPES[meal.type].key, name: meal.name, date: meal.day },
        ]);
      }
    }
  }
  if (state.seenGroceries) {
    for (const item of snapshot.groceries) {
      if (!state.seenGroceries.has(item.uid) && !item.purchased) {
        events.push([GROCERY_ADDED_TRIGGER, { name: item.name }]);
      }
    }
  }
  state.seenMeals = mealUids;
  state.seenGroceries = groceryUids;
  for (const [key, data] of events.slice(0, MAX_EVENTS_PER_REFRESH)) {
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }
}

/**
 * Read Paprika, publish the device states, fire the scene triggers.
 * Concurrent calls share one read. Resolves the snapshot.
 * @param {{ ids: object }} device the device blueprint (for its external ids)
 */
export function refreshPaprika(gladys, device, config, now = new Date()) {
  if (!state.inFlight) {
    state.inFlight = (async () => {
      const snapshot = await fetchAccount(config);
      state.snapshot = snapshot;
      await publishAndFire(gladys, { ids: device.externalIds(gladys) }, snapshot, now);
      logger.info(
        `Read: ${snapshot.recipes} recipes, ${snapshot.meals.length} meals, ${snapshot.groceries.length} groceries`,
      );
      return snapshot;
    })().finally(() => {
      state.inFlight = null;
    });
  }
  return state.inFlight;
}

/** The last snapshot when younger than `maxAgeMs`, a fresh read otherwise. */
export async function ensureSnapshot(gladys, device, config, maxAgeMs = 5 * 60_000) {
  const cached = state.snapshot;
  if (cached && Date.now() - cached.fetchedAt < maxAgeMs) {
    return cached;
  }
  return refreshPaprika(gladys, device, config);
}
