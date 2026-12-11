/**
 * Build identity (V4 A01). The owner must be able to tell which version she is
 * accepting without it appearing in the public interface.
 *
 * - Always: <html data-build="…"> and one console.info line.
 * - Visible badge: only on the dev server (`npm run dev`) or, in a preview build, when the
 *   address carries `?build`. Never in the public build (Package 02.A.2). The badge sits in
 *   the page flow after the app, so it never covers content.
 * - The timing log (acceptance B01) keeps its own switch: dev or `?build`.
 */
/* global __BUILD_INFO__ */
export const BUILD_INFO = typeof __BUILD_INFO__ === 'object' && __BUILD_INFO__
  ? __BUILD_INFO__
  : {head: 'unknown', dirty: false, builtAt: ''};

export function buildLabel(info = BUILD_INFO) {
  const time = info.builtAt ? info.builtAt.slice(0, 16).replace('T', ' ') + ' UTC' : '';
  return [info.head + (info.dirty ? '+зміни' : ''), time].filter(Boolean).join(' · ');
}

const asksForBuild = search => /[?&]build(?:[=&]|$)/.test(search);

export function allowsBuildTools({dev = false, search = ''} = {}) {
  return dev || asksForBuild(search);
}

export function showsBuildBadge({dev = false, search = '', channel = 'preview'} = {}) {
  if (dev) return true;
  return channel !== 'public' && asksForBuild(search);
}

export function announceBuild(doc = globalThis.document, env = {}) {
  if (!doc?.documentElement) return;
  const label = buildLabel();
  doc.documentElement.dataset.build = label;
  globalThis.console?.info?.('Ear Training build ' + label);
  // The visible badge is a developer tool: only with ?show-build=1 (the label stays in <html data-build> and the console).
  if (new URLSearchParams(globalThis.location?.search || '').get('show-build') !== '1') return;
  if (!showsBuildBadge({dev: Boolean(env.dev), search: globalThis.location?.search || '', channel: env.channel})) return;
  const badge = doc.createElement('div');
  badge.className = 'build-badge';
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = 'build ' + label;
  doc.body.append(badge);
}
