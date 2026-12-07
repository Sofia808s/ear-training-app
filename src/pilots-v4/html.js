/** Escapes text for HTML templates. */
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/** One button; `lock` disables it while sound plays. */
export function button(action, label, {value = null, kind = 'secondary', disabled = false, extra = ''} = {}) {
  return `<button class="${kind}" data-prod="${action}"${value !== null ? ` data-value="${esc(value)}"` : ''}${disabled ? ' disabled' : ''} ${extra}>${label}</button>`;
}
