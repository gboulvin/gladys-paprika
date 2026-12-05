// Multi-language texts shown by the code (messages, widget content): Gladys
// picks the user's language, `en` is mandatory.

/** Build a multi-language object. */
export const text = (en, fr, de, es) => ({ en, fr, de, es });

// Paprika meal types, in the order the app lists them (its `type` field: 0..3).
export const MEAL_TYPES = [
  { key: 'breakfast', label: text('Breakfast', 'Petit-déjeuner', 'Frühstück', 'Desayuno') },
  { key: 'lunch', label: text('Lunch', 'Déjeuner', 'Mittagessen', 'Almuerzo') },
  { key: 'dinner', label: text('Dinner', 'Dîner', 'Abendessen', 'Cena') },
  { key: 'snack', label: text('Snack', 'Collation', 'Snack', 'Merienda') },
];
