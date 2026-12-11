/**
 * Voluntary support of the app (owner, PACKAGE 07–09 Part D). The one place for the Patreon address.
 * Only an address confirmed by the author goes here. While it is empty the support block is not
 * shown at all (no inactive button); see docs/FINAL/RELEASE_BLOCKERS.json → patreon-url.
 * No paywall, no pop-ups, no payments inside the app.
 */
export const PATREON_URL = '';

export const supportAvailable = (url = PATREON_URL) => /^https:\/\/(www\.)?patreon\.com\/[\w.-]+\/?$/.test(url);
