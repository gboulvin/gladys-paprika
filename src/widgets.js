// -----------------------------------------------------------------------------
// Dashboard widget: today's menu, the counters and a refresh button.
// Declarative content rendered by the Gladys core (no HTML). Check it with
// `validateWidgetContent` (see test/widgets.test.js).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, paprikaAccount } from './devices/paprikaAccount.js';
import { MEAL_TYPES, text } from './i18n.js';
import { dayKey, ensureSnapshot, hasCredentials, mealsOfDay, refreshPaprika } from './paprika.js';

const logger = createLogger({ name: 'widgets' });

// Widget key, as declared in the manifest `widgets` field.
export const PAPRIKA_MENU_WIDGET = 'paprika_menu';

const REFRESH_ACTION = 'refresh';

const NOTHING_PLANNED = text(
  'Nothing planned for today.',
  "Rien de prévu aujourd'hui.",
  'Heute ist nichts geplant.',
  'Nada planeado para hoy.',
);

// A live tile references a feature by its external_id: read from the device
// itself, so the widget and the device never disagree.
const tile = (gladys, key, label, icon) => ({
  type: 'value',
  label,
  icon,
  device_feature: paprikaAccount.externalIds(gladys).feature(key),
});

export const WIDGETS = {
  [PAPRIKA_MENU_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PAPRIKA_MENU_WIDGET}`);
      const tiles = [
        tile(
          gladys,
          FEATURE.MEALS_TODAY,
          text('Meals today', 'Repas du jour', 'Heute', 'Hoy'),
          'calendar',
        ),
        tile(
          gladys,
          FEATURE.RECIPES,
          text('Recipes', 'Recettes', 'Rezepte', 'Recetas'),
          'book-open',
        ),
        tile(
          gladys,
          FEATURE.GROCERIES_TO_BUY,
          text('To buy', 'À acheter', 'Einkauf', 'Comprar'),
          'shopping-cart',
        ),
      ];
      const refreshButton = {
        type: 'button',
        label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      };

      let body;
      if (!hasCredentials(config)) {
        body = {
          type: 'text',
          text: text(
            'Enter your Paprika email and password in the integration configuration.',
            "Saisissez l'email et le mot de passe Paprika dans la configuration de l'intégration.",
            'Gib E-Mail und Passwort von Paprika in der Konfiguration der Integration ein.',
            'Introduce el correo y la contraseña de Paprika en la configuración de la integración.',
          ),
        };
      } else {
        try {
          const snapshot = await ensureSnapshot(gladys, paprikaAccount, config);
          const meals = mealsOfDay(snapshot, dayKey(new Date()));
          body =
            meals.length === 0
              ? { type: 'text', text: NOTHING_PLANNED }
              : {
                  type: 'card-list',
                  display: 'list',
                  items: meals.slice(0, 8).map((meal) => ({
                    title: meal.name.slice(0, 60),
                    badge: { text: MEAL_TYPES[meal.type].label, color: WIDGET_COLORS.PRIMARY },
                  })),
                };
        } catch (err) {
          logger.warn(`Widget read failed: ${err.message}`);
          body = {
            type: 'text',
            text: text(
              'Paprika is unreachable, check the logs and the credentials.',
              'Paprika est injoignable, vérifiez les logs et les identifiants.',
              'Paprika ist nicht erreichbar, prüfe die Logs und die Zugangsdaten.',
              'Paprika no responde, revisa los registros y las credenciales.',
            ),
          };
        }
      }
      // Tiles are live (device-bound); the menu is cached until the TTL, a
      // nudge after each refresh (see index.js) or a tapped button.
      return { ttl_seconds: 600, components: [body, ...tiles, refreshButton] };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PAPRIKA_MENU_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        await refreshPaprika(gladys, paprikaAccount, config);
        return text(
          'Paprika refreshed.',
          'Paprika actualisé.',
          'Paprika aktualisiert.',
          'Paprika actualizado.',
        );
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (rate-limited core-side). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
