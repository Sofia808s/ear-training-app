/**
 * Stories of the 54 lessons (V5 §2). A story has a beginning, a development
 * and a conclusion; each part has one or two short phrases (3–6 s to read),
 * its own sound and its own scene drawn from the audio clock.
 *
 * The final story «Музика зблизька» always follows one shape (V5 §2):
 *   1. the whole phrase sounds, notes appear with the sound;
 *   2. one concrete feature is revealed on the notation (no task);
 *   3. the whole phrase sounds again with the feature shown.
 */
import {livePulse} from '../core/live-scene.js';
import {buildStory} from '../pilots-v4/stories/common.js';
import {picture} from './picture.js';

/**
 * part(text, score, view, opts): view(frame) → picture html; frame = {time, events}.
 * opts: {length (min seconds), tail (after the last sound), id}
 */
export function part(text, score, view, {length = 6, tail = 1.4, id = null} = {}) {
  return {id, text, events: score ? score.events : [], length, tail, view};
}

/**
 * A part's picture on the story clock. When the picture itself does not move with the sound
 * (a still diagram over a sounding example), the listening ribbon is added beneath it, so no
 * sounding part of a story stays a still image.
 */
function liveScene(p) {
  let still = null;
  const events = p.events ?? [];
  const end = Math.max(0.5, ...events.map(e => e.at + e.duration));
  return (local, ctx) => {
    const html = p.view({time: local, sounding: ctx.sounding, events: ctx.events, motion: ctx.motion});
    if (!events.length) return html;
    // Decided once, from the picture at three moments of its own sound.
    still ??= new Set([0.02, end * 0.5, end - 0.02].map(t => p.view({time: t, sounding: true, events: ctx.events, motion: ctx.motion}))).size === 1;
    return still ? `${html}<div class="story-live-strip" aria-hidden="true">${livePulse({events, time: local})}</div>` : html;
  };
}

export function story(lessonId, kind, parts) {
  const built = buildStory(lessonId, kind, parts.map((p, i) => ({
    id: p.id ?? `${kind}-${i + 1}`, text: p.text, events: p.events, length: p.length, tail: p.tail,
    scene: liveScene(p)
  })));
  return {definition: built.definition, scene: built.scene};
}

/**
 * The close-up of a real or authored piece.
 * o: {lesson, course, scene, title, subtitle, score (q/qd events), staff (meter, fifths, clef, pickup),
 *     listen: text of part 1, feature: {text, staff overrides (brackets, marks, labels), extra}, again: text,
 *     keys: keyboard options shown with the feature (optional), length}
 */
export function closeUp(o) {
  const base = {course: o.course, scene: o.scene ?? 'stand', title: o.title, subtitle: o.subtitle, id: 'v5o' + o.lesson.replace(/\W/g, '').slice(0, 6)};
  const staff = extra => ({events: o.score.events, ...o.staff, ...extra});
  const parts = [
    part(o.listen ?? 'Послухай фрагмент цілком.', o.score, frame => picture({...base, frame, events: o.score.events, staff: staff({progressive: true}), caption: o.caption}), {length: 6, tail: 1.6}),
    part(o.feature.text, o.feature.score ?? null, frame => picture({...base, frame, events: (o.feature.score ?? o.score).events, staff: staff(o.feature.staff ?? {}), keys: o.feature.keys, contour: o.feature.contour, ribbons: o.feature.ribbons, cells: o.feature.cells, ladder: o.feature.ladder, caption: o.feature.caption, extra: o.feature.extra}), {length: o.feature.length ?? 7, tail: 1.2}),
    part(o.again ?? 'Тепер почуй усе разом ще раз.', o.score, frame => picture({...base, frame, events: o.score.events, staff: staff(o.feature.staff ?? {}), caption: o.caption}), {length: 6, tail: 1.8})
  ];
  return story(o.lesson, 'outro', parts);
}
