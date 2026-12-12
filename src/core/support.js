/**
 * Voluntary support of the app (owner, PACKAGE 07–09 Part D). The one place for the Patreon address.
 * Only an address confirmed by the author goes here (11.12.2026). If it is ever emptied the support
 * block disappears (no inactive button).
 * No paywall, no pop-ups, no payments inside the app.
 */
export const PATREON_URL = 'https://patreon.com/Ear_to_Ear'; // the public page, confirmed by the author 12.12.2026

export const supportAvailable = (url = PATREON_URL) => /^https:\/\/(www\.)?patreon\.com\/[\w.-]+\/?$/.test(url);
