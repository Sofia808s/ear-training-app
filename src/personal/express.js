// Tasks of the «Експрес-діагностика слуху» (FINAL V9), kept apart from the scene so they can be tested.
import {tones, line, chordScore, rng} from '../lessons-v5/music.js';

/** Four tasks; the seed varies the answers so a retry is not the same check. */
export function expressTasks(seed = 1) {
  const random = rng(seed);
  const pick = list => list[Math.floor(random() * list.length)];
  const INTERVALS = [{id: 'm3', label: 'Мала терція', st: 3}, {id: 'M3', label: 'Велика терція', st: 4}, {id: 'P5', label: 'Чиста квінта', st: 7}, {id: 'P8', label: 'Октава', st: 12}];
  const interval = pick(INTERVALS), low = pick([60, 62, 65].filter(l => l + interval.st <= 72));
  const TRIADS = [{id: 'major', label: 'Мажорний', notes: [0, 4, 7]}, {id: 'minor', label: 'Мінорний', notes: [0, 3, 7]}, {id: 'dim', label: 'Зменшений', notes: [0, 3, 6]}, {id: 'aug', label: 'Збільшений', notes: [0, 4, 8]}];
  const triad = pick(TRIADS), root = pick([60, 62, 64]);
  const minor = random() < .5;
  // The same contour in C: only the third (Мі or Мі♭) changes between major and minor.
  const phrase = minor ? [60, 62, 63, 65, 63, 62, [60, 2]] : [60, 62, 64, 65, 64, 62, [60, 2]];
  const MOTIFS = [[60, 64, 62, 67], [67, 65, 64, 60], [64, 67, 69, 67], [62, 65, 64, 60], [60, 62, 67, 64]];
  const motif = pick(MOTIFS);
  return [
    {id: 'interval', skill: 'interval', title: 'Інтервал', prompt: 'Яка відстань між двома звуками?', score: tones([low, low + interval.st]), keys: [low, low + interval.st],
      options: INTERVALS.map(({id, label}) => ({id, label})), answer: interval.id},
    {id: 'chord', skill: 'chord', title: 'Акорд', prompt: 'Який це тризвук?', score: chordScore(triad.notes.map(n => root + n)), keys: triad.notes.map(n => root + n),
      options: TRIADS.map(({id, label}) => ({id, label})), answer: triad.id},
    {id: 'mode', skill: 'tonic', title: 'Лад', prompt: 'Фраза звучить у мажорі чи в мінорі?', score: line(phrase), keys: phrase.map(p => (Array.isArray(p) ? p[0] : p)),
      options: [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}], answer: minor ? 'minor' : 'major'},
    {id: 'memory', skill: 'pitch', title: 'Пам’ять', prompt: 'Послухай мотив і зіграй його на клавішах.', score: tones(motif), keys: motif, play: true, answer: motif.join(',')}
  ];
}

/** {skill: {correct, checked, total}} in the shape of the first-run placement. */
export function expressScore(tasks, answers) {
  const skills = {};
  tasks.forEach((task, i) => {
    const s = skills[task.skill] ??= {correct: 0, checked: 0, total: 0};
    s.total++;
    if (answers[i] && answers[i] !== 'unknown') { s.checked++; if (answers[i] === task.answer) s.correct++; }
  });
  return skills;
}
