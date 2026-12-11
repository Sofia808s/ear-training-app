// Artistic identity of the six courses: colour pair (from tokens), the skill the course builds,
// and the illustration that represents it on the course map. Titles come from the catalogue.

import {COURSE} from './tokens.js';

const CORNERS = '/art/course-corners/';
// R11–R16: the author's approved course corners (transparent PNG, one set, one scale),
// imported by tools/art/import-incoming.mjs (docs/FINAL/ART_INTAKE.json). The earlier crops
// (course-<n>.webp) stay in public/ untouched as a fallback reference.
const ISLAND = {1: 'r11', 2: 'r12', 3: 'r13', 4: 'r14', 5: 'r15', 6: 'r16'};
const corner = n => ISLAND[n]
  ? {src: `${CORNERS}${ISLAND[n]}-course-${n}.webp`, kind: 'island', id: ISLAND[n].toUpperCase(), width: 800, height: 695}
  : {src: `${CORNERS}course-${n}.webp`, kind: 'corner', width: 640, height: 480};

// Six musical corners of one study room, cropped from the author's own concepts 31–35
// (approved as a production base on 7.12.2026). They replace the island illustrations,
// which V5 retires («без фантазійних островів»); the island files stay in public/ untouched.
export const COURSE_IDENTITY = Object.freeze({
  1: {skill: 'Висота, пульс, тривалість і перша мелодія', art: corner(1)},
  2: {skill: 'Інтервали: від секунди до тритона', art: corner(2)},
  3: {skill: 'Тоніка, лад, ступені й розмір', art: corner(3)},
  4: {skill: 'Акорди, обернення, бас і функції', art: corner(4)},
  5: {skill: 'Мотив, фраза, складний ритм і запис', art: corner(5)},
  6: {skill: 'Цілісне слухання, диктант і власна музика', art: corner(6)}
});

export function courseIdentity(number) {
  const identity = COURSE_IDENTITY[number] || COURSE_IDENTITY[1];
  return {...identity, colors: COURSE[number] || COURSE[1]};
}

// What a learner can do after a course, shown once the whole course is completed (V5 app/01 §3).
// Plain statements of practised actions, never a claim of mastery or a professional level.
export const COURSE_SKILLS = Object.freeze({
  1: ['Чути, куди рухається звук, і тримати рівний пульс', 'Розрізняти довгі й короткі звуки, кроки й стрибки', 'Запам’ятовувати й повторювати короткі мелодії та ритми'],
  2: ['Порівнювати відстані між звуками на слух', 'Упізнавати інтервали від прими до октави й тритон', 'Чути мелодичні й гармонічні інтервали в музиці'],
  3: ['Знаходити тоніку й відчувати стійкі звуки', 'Розрізняти мажор і мінор', 'Чути ступені гами й розміри 2/4, 3/4, 4/4'],
  4: ['Розрізняти мажорні, мінорні, збільшені й зменшені тризвуки', 'Чути бас, обернення й септакорди', 'Стежити за гармонічним тяжінням і послідовностями'],
  5: ['Чути мотив, фразу і їхній розвиток', 'Розпізнавати синкопи, пунктир і тріолі', 'Записувати мелодії й ритми, стежити за двома голосами'],
  6: ['Поєднувати слух інтервалів, ладу й гармонії', 'Записувати мелодію й ритм разом', 'Створювати й зберігати власні музичні фрази']
});
