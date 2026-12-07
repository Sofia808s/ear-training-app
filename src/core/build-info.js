/**
 * Build identity (V4 A01). The owner must be able to tell which version she is
 * accepting without it appearing in the public interface.
 *
 * - Always: <html data-build="…"> and one console.info line.
 * - Visible badge: only on the dev server (`npm run dev`) or when the address
 *   carries `?build` (for example http://localhost:4212/?build).
 */
/* global __BUILD_INFO__ */
export const BUILD_INFO = typeof __BUILD_INFO__ === 'object' && __BUILD_INFO__
  ? __BUILD_INFO__
  : {head: 'unknown', dirty: false, builtAt: ''};

export function buildLabel(info = BUILD_INFO) {
  const time = info.builtAt ? info.builtAt.slice(0, 16).replace('T', ' ') + ' UTC' : '';
  return [info.head + (info.dirty ? '+зміни' : ''), time].filter(Boolean).join(' · ');
}

export function showsBuildBadge({dev = false, search = ''} = {}) {
  return dev || /[?&]build(?:[=&]|$)/.test(search);
}

export function announceBuild(doc = globalThis.document, env = {}) {
  if (!doc?.documentElement) return;
  const label = buildLabel();
  doc.documentElement.dataset.build = label;
  globalThis.console?.info?.('Ear Training build ' + label);
  if (!showsBuildBadge({dev: Boolean(env.dev), search: globalThis.location?.search || ''})) return;
  const badge = doc.createElement('div');
  badge.className = 'build-badge';
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = 'build ' + label;
  doc.body.append(badge);
}
