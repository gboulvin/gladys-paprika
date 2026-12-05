# Paprika

Recipes, meal plan and grocery list from [Paprika Recipe Manager](https://www.paprikaapp.com) in Gladys. The service is reached through the Paprika cloud: the integration needs Internet access and never changes your data (read-only).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Paprika** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Email** and **Password** of your Paprika account (the one the Paprika apps use; the integration relies on the unofficial sync service of the apps, as Paprika offers no public API);
- **Refresh interval**: how often Paprika is read (5 minutes minimum, 15 by default).

Click **Test the connection** to check the credentials: the message shows the number of recipes, meals today and items to buy.

## Usage

Add the **Paprika** device from the Discovery tab. Its features:

- **Recipes**, **Meals planned today**, **Groceries to buy**: counters;
- **Today's menu** and **Tomorrow's menu**: text, the meal names of the planner.

## Scenes and dashboards

**Triggers**

- **Meal planned**: a meal is added to the planner for today or later. Filter by meal (breakfast, lunch, dinner, snack). Variables: `name`, `meal_type`, `date`.
- **Grocery item added**: an item to buy is added to the list. Variable: `name`.

The first read after a start only records the current state: no event fires for what already exists.

**Actions**

- **Refresh Paprika**: reads Paprika now. Outputs: `recipes`, `meals_today`, `groceries_to_buy`.
- **Get the menu**: the meals of today or tomorrow. Outputs: `menu` (names separated by ·), `meals` (count). Handy to announce the menu in the morning.

**Widget**

**Paprika menu**: today's meals, the three counters and a **Refresh** button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-paprika/issues).
