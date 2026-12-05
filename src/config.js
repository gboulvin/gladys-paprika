// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module only provides defaults and normalizes the
// received object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the Paprika cloud. Gladys polls at most once
  // a minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js).
  poll_frequency: 900,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    // Config may arrive as strings from a form; never poll faster than the
    // cloud service tolerates.
    poll_frequency: Number.isFinite(frequency) ? Math.max(frequency, 300) : 900,
  };
}
