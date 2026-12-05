// -----------------------------------------------------------------------------
// Device type: PAPRIKA ACCOUNT
// One device per integration (one Paprika account): recipe, meal-planner and
// grocery counters, plus today's and tomorrow's menu as text. Cloud polling.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchAccount, mealsOfDay, dayKey, groceriesToBuy, refreshPaprika } from '../paprika.js';
import { text } from '../i18n.js';

const DEVICE_TYPE = 'paprika-account';
const logger = createLogger({ name: DEVICE_TYPE });

// One account per integration, and the integration is configured with a single
// login: the id is a constant. It must never change (history, dashboards).
const PLATFORM_DEVICE_ID = 'account';

export const FEATURE = {
  RECIPES: 'recipes',
  MEALS_TODAY: 'meals_today',
  GROCERIES_TO_BUY: 'groceries_to_buy',
  MENU_TODAY: 'menu_today',
  MENU_TOMORROW: 'menu_tomorrow',
};

const counter = (ids, key, name, max) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min: 0,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const menu = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEXT,
  type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
});

export const paprikaAccount = {
  key: DEVICE_TYPE,

  // Scene triggers fired from the refresh (checked against the manifest).
  sceneTriggers: ['meal_planned', 'grocery_item_added'],

  externalIds(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  },

  deviceExternalId(gladys) {
    return this.externalIds(gladys).device;
  },

  buildDevice(gladys) {
    const ids = this.externalIds(gladys);
    return {
      name: 'Paprika',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter(ids, FEATURE.RECIPES, 'Recipes', 1_000_000),
        counter(ids, FEATURE.MEALS_TODAY, 'Meals planned today', 100),
        counter(ids, FEATURE.GROCERIES_TO_BUY, 'Groceries to buy', 10_000),
        menu(ids, FEATURE.MENU_TODAY, "Today's menu"),
        menu(ids, FEATURE.MENU_TOMORROW, "Tomorrow's menu"),
      ],
    };
  },

  // Manifest action (a button of the Configuration screen).
  actions: {
    async test_connection(gladys, { config }) {
      logger.info('Action test_connection -> live request to Paprika');
      const snapshot = await fetchAccount(config);
      const today = mealsOfDay(snapshot, dayKey(new Date())).length;
      return text(
        `Connected to Paprika: ${snapshot.recipes} recipes, ${today} meal(s) today, ${groceriesToBuy(snapshot)} item(s) to buy.`,
        `Connecté à Paprika : ${snapshot.recipes} recettes, ${today} repas aujourd'hui, ${groceriesToBuy(snapshot)} article(s) à acheter.`,
        `Mit Paprika verbunden: ${snapshot.recipes} Rezepte, ${today} Mahlzeit(en) heute, ${groceriesToBuy(snapshot)} Artikel zu kaufen.`,
        `Conectado a Paprika: ${snapshot.recipes} recetas, ${today} comida(s) hoy, ${groceriesToBuy(snapshot)} artículo(s) por comprar.`,
      );
    },
  },

  async onPoll(gladys, config) {
    await refreshPaprika(gladys, this, config);
  },
};
