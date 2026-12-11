// «Скарбничка знань» on the Music page (FINAL V8): one clear card, a glowing counter of the rules
// opened in lessons, and a one-time bubble with an arrow on the first visit.
import {useState} from 'react';
import {t} from '../i18n/index.js';
import {rules as RULES} from '../core/catalog.js';
import {preferences as prefs} from '../personal/preferences.js';

const HINT_ID = 'knowledge-bubble';

export function knownRules(data) {
  const known = data?.knowledge && typeof data.knowledge === 'object' ? data.knowledge : {};
  return Object.keys(known).filter(id => Object.hasOwn(RULES, id)).length;
}

const ruleWord = n => {
  const rule = new Intl.PluralRules('uk-UA').select(n);
  return rule === 'one' ? 'правило' : rule === 'few' ? 'правила' : 'правил';
};

export default function KnowledgeEntry({count, go}) {
  const [bubble, setBubble] = useState(() => !prefs.hintSeen(HINT_ID));
  const close = () => { prefs.markHint(HINT_ID); setBubble(false); };
  return <div className="knowledge-entry-wrap">
    <button type="button" className={`knowledge-entry${count ? ' has-rules' : ''}`} onClick={() => { close(); go('knowledge'); }}>
      <svg className="knowledge-entry-chest" viewBox="0 0 120 96" aria-hidden="true">
        <path d="M14 40 Q60 6 106 40 Z" fill="#b08af7" stroke="#4b2190" strokeWidth="2"/>
        <rect x="14" y="40" width="92" height="46" rx="8" fill="#8950db" stroke="#4b2190" strokeWidth="2"/>
        <rect x="14" y="52" width="92" height="7" fill="#e3b85a"/><rect x="52" y="48" width="16" height="18" rx="3" fill="#f1c869" stroke="#9a6a12"/>
      </svg>
      <span className="knowledge-entry-text">
        <strong>{t('explore.hosted.knowledge')}</strong>
        <span>{t('explore.hosted.knowledgeShort')}</span>
      </span>
      <span className="knowledge-entry-count" aria-label={`${count} ${ruleWord(count)} відкрито`}>
        <b>{count}</b><small>{ruleWord(count)}</small>
      </span>
    </button>
    {bubble && <div className="knowledge-bubble" role="note">
      <span>Сюди автоматично збирається вся теорія та звукові приклади з пройдених уроків.</span>
      <button type="button" className="quiet" aria-label="Закрити підказку" onClick={close}>×</button>
    </div>}
  </div>;
}
