// Ukrainian presentation copy; music, state transitions and grading stay language-independent.
export const UI = {
  noteNames: ['До4', 'Ре4', 'Мі4', 'Фа4', 'Соль4', 'Ля4', 'Сі4', 'До5'],
  stageNames: ['Навчальна історія', 'Лабораторія', 'Разом досліджуємо', 'Самостійна практика', 'Музична місія', 'Музика зблизька', 'Твій результат'],
  pause: 'Пауза',
  needHelp: 'Потрібна допомога?',
  helpExample: 'Послухати приклад',
  summary: 'Музичне дослідження завершено',
  independent: 'Самостійна практика',
  mission: 'Музична місія',
  returnToCourse: 'Повернутися до курсу',
  nextLesson: 'Наступний урок →',
  next: 'Далі →',
  nextMission: 'Наступна фраза',
  finishMission: 'Завершити місію',
  listen: 'Послухати',
  playAgain: 'Послухати ще раз',
  compareAgain: 'Порівняти ще раз',
  checkMelody: 'Перевірити мелодію',
  retry: 'Спробувати ще раз',
  fixRecord: 'Виправити запис',
  undo: 'Скасувати останню зміну',
  ownRecord: 'Послухати мій запис',
  silentSlots: 'Незаповнені місця мовчать.',
  phrase: 'Фраза',
  variant: 'Варіант',
  minorThird: 'Мала терція',
  majorThird: 'Велика терція',
  slotsLabel: 'Позиції звуків фрази',
  listeningIdle: 'Музичний приклад',
  listeningActive: 'Звучить приклад',
  emptyPattern: 'Додай хоча б один звук.',
  countIn: 'Приготуйся',
  yourTurn: 'Твоя черга',
  tapLabInstruction: 'Спочатку прозвучать чотири вступні удари. Потім натискай разом із чотирма рівними ударами.',
  tapMissionInstruction: 'Після відліку відстукуй чотири рівні долі під свій ритм, а не кожен його звук.',
  tapPracticeInstruction: 'Послухай чотири вступні удари. Наступний удар — твій перший: натискай кнопку або пробіл.',
  patternInstruction: 'Чотири долі, у кожній дві клітинки. Заповнена клітинка звучить, порожня мовчить.'
};

/** Listening buttons name what will sound; nothing is called an “original”. */
export const LISTEN = {
  'feel-pulse': 'Послухати',
  thirds: 'Послухати інтервал',
  tonic: 'Послухати фразу',
  'chord-inversions': 'Послухати акорд',
  'melodic-dictation': 'Послухати мелодію'
};

/** Concrete help per lesson and phase (pedagogy from Repair v2, reviewed for Stage 04.7). */
export const LESSON_HELP = {
  'feel-pulse': {
    default: 'Спочатку послухай чотири рівні удари. Наступний удар — твій перший. Не повторюй кожен звук мелодії: шукай рівні долі.',
    mission: 'Відстукуй чотири рівні долі. Твій ритм може мати більше чи менше звуків, але долі залишаються рівними.'
  },
  thirds: {
    default: 'У малої терції звуки ближче, у великої — трохи далі. Послухай обидві від одного звуку.',
    mission: 'Порівняй відстань між третім і четвертим звуком: мала терція ближча, велика — ширша.'
  },
  tonic: {
    default: 'Послухай контекст і подумки наспівай звук, до якого музика повертається. Це не обов’язково останній звук фрази.'
  },
  'chord-inversions': {
    default: 'У тісному мажорному тризвуку послухай два сусідні інтервали: кварта вгорі — перше обернення, внизу — друге, кварти немає — основний вид.',
    mission: 'Слухай лише найнижчий звук кожного акорду: де він робить менші кроки?'
  },
  'melodic-dictation': {
    default: 'Спочатку визнач напрям руху, прослухай ще раз і знайди знайомий крок від опорної ноти.'
  }
};

const THIRD_NAMES = {3: ['малу терцію', 'мала терція'], 4: ['велику терцію', 'велика терція']};
const PITCH = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
const pitch = midi => PITCH[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
const answerOf = r => r.answer ?? r.first?.answer;
const chosenLabel = (t, index) => t.choiceLabels?.[Number(index)] || 'Варіант ' + String.fromCharCode(65 + Number(index || 0));

function tapMessage(r) {
  const d = r.details || {};
  // Feedback priority from the V4 tap contract: no taps → counts → tempo/evenness.
  if (d.verdict === 'none' || !d.taps?.length) return 'Не було натискань. Почни після чотирьох вступних ударів.';
  if (d.verdict === 'count') {
    const parts = [];
    if (d.missed) parts.push('Пропущено ударів: ' + d.missed + '.');
    if (d.extras) parts.push('Зайвих натискань: ' + d.extras + '.');
    return parts.join(' ') + ' Натискай один раз на кожну долю.';
  }
  if (d.verdict === 'slow') return 'Натискання поступово сповільнювались. Подумки продовжуй вступні удари.';
  if (d.verdict === 'fast') return 'Натискання поступово прискорювались. Пригадай темп вступних ударів.';
  if (d.verdict === 'uneven') return 'Усі долі на місці, але проміжки між натисканнями нерівні. Тримай однаковий крок.';
  if (d.verdict === 'pass-unsteady') return 'Усі долі зараховано. Проміжки трохи коливались — спробуй ще рівніше.';
  if (r.correct) return 'Пульс залишився рівним.';
  return 'Спробуй чотири рівні натискання. Перше — одразу після вступу.';
}

export function feedbackMessage(id, t, r) {
  if (t.type === 'demo') return t.conclusion;
  if (t.type === 'tap') return tapMessage(r);
  if (t.type === 'input') return r.correct ? 'Усі невідомі звуки збігаються.' : 'Окремі звуки відрізняються. Порівняй запис і зміни потрібні ноти.';
  const prefix = r.correct ? 'Саме так. ' : '';
  const correctLabel = t.options?.find(x => x.id === t.answer)?.label;
  if (id === 'thirds') {
    if (t.missing !== undefined) {
      const target = t.notes[t.missing] - t.notes[t.missing - 1];
      if (r.correct) return prefix + 'Між третім і четвертим звуком — ' + THIRD_NAMES[target][1] + '.';
      const chosen = t.fill[Number(answerOf(r))] - t.notes[t.missing - 1];
      return 'Обраний звук утворює ' + THIRD_NAMES[chosen][0] + ', а в початковій фразі була ' + THIRD_NAMES[target][1] + '.';
    }
    const size = Math.abs(t.notes[1] - t.notes[0]);
    return (r.correct ? prefix : 'Це ' + THIRD_NAMES[size][1] + '. ') + (size === 3 ? 'Звуки ближче: три півтони.' : 'Звуки далі: чотири півтони.');
  }
  if (id === 'tonic') {
    if (t.ending) {
      return r.correct ? prefix + 'Фраза завершилася тонікою ' + pitch(t.root).replace(/\d+$/, '') + '.' : 'Це можливий музичний варіант, але він не завершується тонікою. Тоніка — «' + chosenLabel(t, t.answer) + '».';
    }
    if (t.options) {
      const last = t.notes.at(-1), tonic = t.options[Number(t.answer)];
      return prefix + 'Останній звук фрази — ' + pitch(last) + ', а тоніка — ' + pitch(tonic) + '.';
    }
    return (r.correct ? prefix : 'Тонікою закінчується «' + chosenLabel(t, t.answer) + '». ') + 'Це стійкий звук почутого контексту, не обов’язково остання нота.';
  }
  if (id === 'chord-inversions') {
    if (t.bass) return (r.correct ? prefix : 'Плавніший бас — «' + chosenLabel(t, t.answer) + '». ') + 'Він залишається поруч з опорою: рух на півтон і повернення замість великих стрибків.';
    if (['0', '1', '2'].includes(t.answer)) return (r.correct ? prefix : 'Правильна відповідь: ' + correctLabel + '. ') + ['Дві терції між сусідніми звуками — основний вид.', 'Чиста кварта між верхніми звуками — перше обернення.', 'Чиста кварта між нижніми звуками — друге обернення.'][Number(t.answer)];
    return r.correct ? 'Саме так.' : 'Правильна відповідь: ' + correctLabel + '.';
  }
  if (id === 'melodic-dictation') {
    if (t.contours) return (r.correct ? prefix : 'Мелодія рухалася інакше. ') + 'Контур: підйом → підйом → спуск.';
    if (t.missingNote !== undefined) return (r.correct ? prefix : 'Послухай фразу ще раз. ') + 'Третій звук — Мі4. Після нього фраза підіймається до Фа4.';
  }
  if (id === 'feel-pulse') return (r.correct ? prefix : 'Рівномірна — «' + chosenLabel(t, t.answer) + '». ') + 'Проміжки між її ударами однакові.';
  return r.correct ? 'Саме так.' : correctLabel ? 'Правильна відповідь: ' + correctLabel + '.' : 'Порівняй свій вибір із почутим.';
}
