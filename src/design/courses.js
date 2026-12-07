// Artistic identity of the six courses: colour pair (from tokens), the skill the course builds,
// and the illustration that represents it on the course map. Titles come from the catalogue.

import {COURSE} from './tokens.js';

const ISLANDS = '/art/course-islands/';
const SCENES = '/art/course-scenes/';

export const COURSE_IDENTITY = Object.freeze({
  1: {skill: 'Висота, пульс, тривалість і перша мелодія', art: {src: ISLANDS + 'island-headphones.png', kind: 'island', width: 1380, height: 1200}},
  2: {skill: 'Інтервали: від секунди до тритона', art: {src: ISLANDS + 'island-violin.png', kind: 'island', width: 1380, height: 1200}},
  3: {skill: 'Тоніка, лад, ступені й розмір', art: {src: ISLANDS + 'island-guitar.png', kind: 'island', width: 1380, height: 1200}},
  4: {skill: 'Акорди, обернення, бас і функції', art: {src: ISLANDS + 'island-trumpet.png', kind: 'island', width: 1380, height: 1200}},
  5: {skill: 'Мотив, фраза, складний ритм і запис', art: {src: ISLANDS + 'island-synth.png', kind: 'island', width: 1380, height: 1200}},
  // Course 6: a crop of the author's own concept 31 (headphones on the study desk), approved
  // on 7.12.2026 as a production base. Replaced by the R16 illustration when it exists.
  6: {skill: 'Цілісне слухання, диктант і власна музика', art: {src: SCENES + 'course-6-listening.webp', kind: 'scene', width: 690, height: 781}}
});

export function courseIdentity(number) {
  const identity = COURSE_IDENTITY[number] || COURSE_IDENTITY[1];
  return {...identity, colors: COURSE[number] || COURSE[1]};
}
