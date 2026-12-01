import {uk} from './uk.js';
export const locale='uk-UA';
export const messages=uk;
export function t(path,values={}){const value=path.split('.').reduce((o,k)=>o?.[k],uk);if(typeof value!=='string')throw Error(`Missing translation: ${path}`);return value.replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??`{${key}}`));}
export const formatDate=(date,options={})=>new Intl.DateTimeFormat(locale,options).format(new Date(date));
export const formatNumber=value=>new Intl.NumberFormat(locale).format(value);
const notes=['до','до♯','ре','мі♭','мі','фа','фа♯','соль','ля♭','ля','сі♭','сі'];
export function displayNote(midi,label=null,{octave=false}={}){const name=label?label.replace(/-?\d+$/,'').toLowerCase():notes[((midi%12)+12)%12];if(!octave)return name;const scientific=Math.floor(midi/12)-1,octaves={2:'великої октави',3:'малої октави',4:'першої октави',5:'другої октави',6:'третьої октави'};return `${name} ${octaves[scientific]||`(MIDI ${midi})`}`;}

export function semitoneCount(n){const rule=new Intl.PluralRules(locale).select(n);return `${formatNumber(n)} ${t('units.'+({one:'semitoneOne',few:'semitoneFew'}[rule]||'semitoneMany'))}`;}
