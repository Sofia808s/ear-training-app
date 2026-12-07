/**
 * Mission «Зроби бас плавнішим» (4.4, H24–H26): choose the position of the
 * second and third chords so that the bass moves less. Creative and
 * educational, not a guessing test: no score, no promise that a smooth bass
 * is always better.
 *
 * listen → the four chords as written (root positions), then optionally
 *          «Почути тільки бас»; four points without height on the picture;
 * edit   → column 2, then column 3 is active; each has two forms; choosing a
 *          form plays that chord;
 * result → the whole chain with the chosen forms and the bass line with notes;
 *          «Порівняти з початковим» is optional.
 *
 * step: {kind: 'voicing', chords, choices, bpm}
 */
import {esc} from '../html.js';
import {chordChain, blockChord} from '../music.js';
import {chainPicture, spelled} from '../art/inversions.js';
import {ukName} from '../../lesson-art/notation.js';

const formLabel = notes => spelled(notes).map(p => ukName(p, {octave: false})).join('–');

function state(api) {
  const l = api.local;
  l.stage ??= 'listen';
  l.picks ??= [null, null];
  l.col ??= 1;
  return l;
}

function chosen(step, l) {
  return step.chords.map((c, i) => (step.choices[i] && l.picks[i - 1] !== null ? step.choices[i][l.picks[i - 1]] : c));
}

export const bassLine = chords => chords.map(c => ukName(spelled(c)[0], {octave: false})).join('–');

export default {
  view(step, api) {
    const l = state(api), busy = api.busy();
    const dis = busy ? 'disabled' : '';
    if (l.stage === 'listen') {
      const heard = api.heard('chain');
      return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
        <div class="v4-rhythm-actions">
          <button class="${heard ? 'secondary' : 'primary'}" data-prod="voicing-chain" ${dis}>▶ ${heard ? 'Послухати ще раз' : 'Послухати чотири акорди'}</button>
          ${heard ? `<button class="secondary" data-prod="voicing-bass" ${dis}>▶ Почути тільки бас</button><button class="primary" data-prod="voicing-edit" ${dis}>Змінити розташування</button>` : ''}
        </div>`;
    }
    if (l.stage === 'edit') {
      const forms = step.choices[l.col].map((c, i) => `<button class="v4-option ${l.picks[l.col - 1] === i ? 'is-chosen' : ''}" data-prod="voicing-pick" data-value="${i}" aria-pressed="${l.picks[l.col - 1] === i}" ${dis}>${esc(formLabel(c))}<small>бас ${esc(ukName(spelled(c)[0], {octave: false}))}</small></button>`).join('');
      const picked = l.picks[l.col - 1] !== null;
      const nextLabel = l.col === 1 ? 'До третього акорду' : 'Послухати результат';
      return `<p class="v4-voicing-hint">Акорд ${l.col + 1} із 4: обери розташування</p>
        <div class="v4-options">${forms}</div>
        <div class="v4-rhythm-actions">${l.col === 2 ? `<button class="secondary" data-prod="voicing-back" ${dis}>До другого акорду</button>` : ''}<button class="primary" data-prod="voicing-forward" ${dis || (picked ? '' : 'disabled')}>${nextLabel}</button></div>`;
    }
    return `<div class="v4-rhythm-actions">
      <button class="secondary" data-prod="voicing-result" ${dis}>▶ Послухати мою послідовність</button>
      <button class="secondary" data-prod="voicing-original" ${dis}>▶ Порівняти з початковим</button>
      <button class="secondary" data-prod="voicing-change" ${dis}>Змінити розташування</button></div>`;
  },

  feedback(step, api) {
    const l = state(api);
    if (l.stage === 'listen') return api.heard('chain') ? '<p class="pilot-feedback conclusion">Бас стрибає: До, Фа, Соль, До. Спробуй зробити його рух меншим.</p>' : '';
    if (l.stage === 'edit') return '<p class="pilot-feedback conclusion">Обирай форму — і почуєш цей акорд. Назва акорду не змінюється, змінюється лише розташування.</p>';
    const chords = chosen(step, l), line = bassLine(chords);
    const smooth = chords.map(c => Math.min(...c)).join() === [60, 60, 59, 60].join();
    return `<p class="pilot-feedback ${smooth ? 'positive' : 'conclusion'}">${smooth ? `Бас залишився поруч: ${esc(line)}.` : `Бас рухається так: ${esc(line)}. Можна спробувати інше розташування — без жодного покарання.`}</p>`;
  },

  graph(step, api, frame) {
    const l = state(api);
    const playing = frame && frame.time !== undefined ? frame : null;
    if (l.stage === 'listen') return chainPicture(step.chords, {frame: playing, neutral: true});
    if (l.stage === 'edit') return chainPicture(chosen(step, l), {frame: playing, active: l.col, showBass: false});
    const original = playing?.name === 'original';
    return chainPicture(original ? step.chords : chosen(step, l), {frame: playing, showBass: true});
  },

  action(name, value, step, api) {
    const l = state(api);
    switch (name) {
      case 'voicing-chain': api.play(chordChain(step.chords, {bpm: step.bpm}), {name: 'chain'}); return true;
      case 'voicing-bass': api.play(chordChain(step.chords, {bpm: step.bpm, bassOnly: true}), {name: 'bass'}); return true;
      case 'voicing-edit': l.stage = 'edit'; l.col = 1; api.save(); api.render(); return true;
      case 'voicing-pick': {
        l.picks[l.col - 1] = Number(value);
        api.play(blockChord(step.choices[l.col][Number(value)]), {name: 'pick', count: false});
        return true;
      }
      case 'voicing-back': l.col = 1; api.save(); api.render(); return true;
      case 'voicing-forward':
        if (l.picks[l.col - 1] === null) return true;
        if (l.col === 1) { l.col = 2; api.save(); api.render(); return true; }
        l.stage = 'result';
        api.play(chordChain(chosen(step, l), {bpm: step.bpm}), {name: 'result', onDone() {
          api.resolve({created: true, bass: chosen(step, l).map(c => Math.min(...c))});
        }});
        return true;
      case 'voicing-result': api.play(chordChain(chosen(step, l), {bpm: step.bpm}), {name: 'result', onDone() {
        api.resolve({created: true, bass: chosen(step, l).map(c => Math.min(...c))});
      }}); return true;
      case 'voicing-original': api.play(chordChain(step.chords, {bpm: step.bpm}), {name: 'original'}); return true;
      case 'voicing-change': l.stage = 'edit'; l.col = 1; api.save(); api.render(); return true;
      default: return false;
    }
  },

  done(step, api) {
    const l = state(api);
    return l.stage === 'result' && Boolean(api.record?.resolved);
  }
};
