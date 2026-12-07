/**
 * Stable redraw for animated lesson graphics (V4 §3: «Не перемальовувати SVG з
 * новими id кожен кадр»).
 *
 * `patchHTML(container, html)` brings the container's children in line with
 * `html` while keeping every node whose tag still matches: attributes and text
 * are updated in place, nodes are added or removed only where the structure
 * really changed. The same SVG elements therefore survive from frame to frame,
 * so CSS transitions, focus and screen-reader positions are not reset, and the
 * browser does not rebuild the whole picture sixty times a second.
 */
const lastHTML = new WeakMap();

function sameKind(a, b) {
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType !== 1) return true;
  if (a.namespaceURI !== b.namespaceURI || a.nodeName !== b.nodeName) return false;
  // An explicit key wins: different keys are different objects.
  const keyA = a.getAttribute('data-key'), keyB = b.getAttribute('data-key');
  return keyA === keyB;
}

function patchAttributes(target, source) {
  for (const {name} of [...target.attributes]) {
    if (!source.hasAttribute(name)) target.removeAttribute(name);
  }
  for (const {name, value} of [...source.attributes]) {
    if (target.getAttribute(name) !== value) target.setAttribute(name, value);
  }
}

function patchChildren(target, source) {
  const next = [...source.childNodes];
  let current = target.firstChild;
  for (const incoming of next) {
    if (current && sameKind(current, incoming)) {
      patchNode(current, incoming);
      current = current.nextSibling;
    } else {
      const fresh = target.ownerDocument.importNode(incoming, true);
      target.insertBefore(fresh, current);
    }
  }
  while (current) {
    const after = current.nextSibling;
    target.removeChild(current);
    current = after;
  }
}

function patchNode(target, source) {
  if (target.nodeType === 3 || target.nodeType === 8) {
    if (target.nodeValue !== source.nodeValue) target.nodeValue = source.nodeValue;
    return;
  }
  patchAttributes(target, source);
  patchChildren(target, source);
}

export function patchHTML(container, html) {
  if (!container) return;
  // Without a real DOM (test doubles, server rendering) plain assignment is all there is.
  if (typeof container.ownerDocument?.createElement !== 'function' || !container.childNodes) {
    container.innerHTML = html;
    return;
  }
  const last = lastHTML.get(container);
  // Skip only when nothing else has replaced the content since the last patch.
  if (last && last.html === html && last.first === container.firstChild && container.firstChild) return;
  const template = container.ownerDocument.createElement('template');
  template.innerHTML = html;
  patchChildren(container, template.content);
  lastHTML.set(container, {html, first: container.firstChild});
}

/** Forget the cached markup, e.g. after the container was rebuilt by other code. */
export function resetPatch(container) {
  if (container) lastHTML.delete(container);
}
