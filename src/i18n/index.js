import {uk} from './uk.js';
export const locale='uk-UA';
export const messages=uk;
// English (FINAL CLOSURE §3): imported packages (tools/i18n/import.mjs → src/i18n/en/*.json) are
// registered by main.jsx. They are used only when the language is English, which is possible
// only in the preview channel until the owner accepts the localisation (the public switch stays hidden).
const english=new Map();
let language='uk';
export function registerEnglish(packages){for(const p of packages)for(const e of Object.values(p?.entries||{}))if(e.key&&typeof e.en==='string')english.set(e.key,e.en);}
export function setLanguage(next,{allowed=false}={}){language=next==='en'&&allowed?'en':'uk';if(globalThis.document)document.documentElement.lang=language;return language;}
export const currentLanguage=()=>language;
export function t(path,values={}){const value=(language==='en'&&english.get(path))||path.split('.').reduce((o,k)=>o?.[k],uk);if(typeof value!=='string')throw Error(`Missing translation: ${path}`);return value.replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??`{${key}}`));}
export const formatDate=(date,options={})=>new Intl.DateTimeFormat(locale,options).format(new Date(date));
export const formatNumber=value=>new Intl.NumberFormat(locale).format(value);
const notes=['до','до♯','ре','мі♭','мі','фа','фа♯','соль','ля♭','ля','сі♭','сі'];
export function displayNote(midi,label=null,{octave=false}={}){const name=label?label.replace(/-?\d+$/,'').toLowerCase():notes[((midi%12)+12)%12];if(!octave)return name;const scientific=Math.floor(midi/12)-1,octaves={2:'великої октави',3:'малої октави',4:'першої октави',5:'другої октави',6:'третьої октави'};return `${name} ${octaves[scientific]||`(MIDI ${midi})`}`;}

export function semitoneCount(n){const rule=new Intl.PluralRules(locale).select(n);return `${formatNumber(n)} ${t('units.'+({one:'semitoneOne',few:'semitoneFew'}[rule]||'semitoneMany'))}`;}
