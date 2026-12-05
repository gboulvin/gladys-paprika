// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. `fields` arrive resolved;
// the handler returns the declared scalar `outputs`; a throw fails only this
// action. Scene TRIGGERS are fired by the refresh (src/paprika.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { paprikaAccount } from './devices/paprikaAccount.js';
import {
  addDays,
  dayKey,
  ensureSnapshot,
  groceriesToBuy,
  mealsOfDay,
  menuText,
  refreshPaprika,
} from './paprika.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Force a read of the cloud now (instead of waiting for the next poll).
  async refresh_paprika(gladys, { config }) {
    logger.info('Scene action refresh_paprika');
    const snapshot = await refreshPaprika(gladys, paprikaAccount, config);
    return {
      recipes: snapshot.recipes,
      meals_today: mealsOfDay(snapshot, dayKey(new Date())).length,
      groceries_to_buy: groceriesToBuy(snapshot),
    };
  },

  // Read the menu of a day, to announce it or send it from a scene.
  async get_menu(gladys, { fields, config }) {
    logger.info(`Scene action get_menu <- ${fields.day}`);
    const snapshot = await ensureSnapshot(gladys, paprikaAccount, config);
    const date = addDays(new Date(), fields.day === 'tomorrow' ? 1 : 0);
    const meals = mealsOfDay(snapshot, dayKey(date));
    return { menu: menuText(meals), meals: meals.length };
  },
};
