// English for the content of the app (FINAL V9): lessons, works and their explorations, the
// festival, onboarding and the profile. Each file holds [Ukrainian, English] pairs taken from the
// source texts; en-dom.js applies them to the rendered page. Loaded only when English is chosen.
const files = import.meta.glob('./*.json', {eager: true, import: 'default'});
export const ENTRIES = Object.keys(files).sort().flatMap(k => files[k]);
