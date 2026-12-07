// Explore → Experiments: melodic transformations of a short motif.
// Notes are MIDI numbers on the white keys of C major (the motif editor uses До4–До5).

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];
const degreeOf = midi => {
  const pc = ((midi % 12) + 12) % 12, idx = C_MAJOR.indexOf(pc);
  if (idx < 0) throw Error('Нота поза до мажором');
  return Math.floor(midi / 12) * 7 + idx;
};
const midiOf = degree => Math.floor(degree / 7) * 12 + C_MAJOR[((degree % 7) + 7) % 7];

/** Moves the motif by `steps` scale steps (diatonic transposition: shape kept inside the key). */
export function transposeDiatonic(notes, steps) {
  return notes.map(n => midiOf(degreeOf(n) + steps));
}

/** Exact transposition by semitones (chromatic: every interval kept). */
export function transposeChromatic(notes, semitones) {
  return notes.map(n => n + semitones);
}

/**
 * Diatonic mirror around the first note: every step up becomes a step down inside the key.
 * Differs from chromatic inversion, which mirrors semitones exactly (and leaves the key).
 */
export function mirrorDiatonic(notes) {
  const axis = degreeOf(notes[0]);
  return notes.map(n => midiOf(2 * axis - degreeOf(n)));
}

export function mirrorChromatic(notes) {
  return notes.map(n => 2 * notes[0] - n);
}

export function retrograde(notes) {
  return [...notes].reverse();
}

/** Rhythm transformation: augmentation ×2 or diminution ×½ of every duration (in beats). */
export function scaleRhythm(rhythm, factor) {
  return rhythm.map(d => d * factor);
}

export const TRANSFORMS = Object.freeze([
  {id: 'up', label: 'Вище на крок', explain: 'Увесь мотив піднімається на одну сходинку гами. Малюнок той самий, але деякі відстані змінюються на півтон, бо ми лишаємося в до мажорі.', apply: m => ({...m, notes: transposeDiatonic(m.notes, 1)})},
  {id: 'down', label: 'Нижче на крок', explain: 'Мотив опускається на одну сходинку гами всередині до мажору.', apply: m => ({...m, notes: transposeDiatonic(m.notes, -1)})},
  {id: 'mirror', label: 'Дзеркало', explain: 'Кожен крок угору стає кроком униз від першої ноти — у межах гами (діатонічне дзеркало). Точне хроматичне дзеркало зберегло б кожен півтон, але вийшло б за межі тональності.', apply: m => ({...m, notes: mirrorDiatonic(m.notes)})},
  {id: 'retro', label: 'Від кінця', explain: 'Ті самі звуки у зворотному порядку.', apply: m => ({notes: retrograde(m.notes), rhythm: retrograde(m.rhythm)})},
  {id: 'slow', label: 'Повільніше вдвічі', explain: 'Кожна тривалість подвоюється — це збільшення. Висоти не змінюються.', apply: m => ({...m, rhythm: scaleRhythm(m.rhythm, 2)})},
  {id: 'fast', label: 'Швидше вдвічі', explain: 'Кожна тривалість зменшується вдвічі — це зменшення.', apply: m => ({...m, rhythm: scaleRhythm(m.rhythm, .5)})}
]);

/** Question–answer phrases for the dialogue experiment (original material). */
export const QUESTIONS = Object.freeze([
  {notes: [60, 64, 67, 65], rhythm: [1, 1, 1, 1], text: 'Запитання піднімається й зупиняється на Фа. Чим відповіси?'},
  {notes: [67, 65, 64, 62], rhythm: [1, .5, .5, 2], text: 'Запитання спускається до Ре й завмирає. Поверни його додому.'},
  {notes: [64, 67, 69, 67], rhythm: [.5, .5, 1, 2], text: 'Запитання кружляє довкола Соль. Відповідай своїм рухом.'}
]);
