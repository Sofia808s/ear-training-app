// UA / EN switch (FINAL V8): in Settings and in the header. Changing the language reloads the app,
// so every screen is drawn in the chosen language from the start.
import {chooseLanguage, storedLanguage} from '../i18n/en-dom.js';

export default function LanguageSwitch({compact = false}) {
  const current = storedLanguage();
  const items = [['uk', compact ? 'UA' : 'Українська'], ['en', compact ? 'EN' : 'English']];
  return <div className={`language-switch${compact ? ' is-compact' : ''}`} role="radiogroup" aria-label={current === 'en' ? 'Language' : 'Мова'} data-no-translate>
    {items.map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={current === id} lang={id === 'en' ? 'en' : 'uk'}
      onClick={() => { if (current !== id) chooseLanguage(id); }}>{label}</button>)}
  </div>;
}
