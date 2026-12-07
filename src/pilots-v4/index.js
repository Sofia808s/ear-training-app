/**
 * Entry of the V4 pilot runtime for LessonHost.
 *
 * A lesson with a V4 scenario starts in the new engine. An unfinished attempt
 * saved by the previous pilot runtime (checkpoint versions 5 and 6) is never
 * converted: the learner chooses between the updated lesson and continuing
 * the old attempt, which then runs in the old controller.
 */
import {createLessonEngine} from './engine.js';
import {SCENARIOS} from './scenarios/index.js';
import {VERSION} from './state.js';
import {createProductionPilot} from '../pilots-v1/controller.js';
import {isProductionCheckpoint} from '../pilots-v1/material.js';
import './v4.css';

export const V4_IDS = Object.keys(SCENARIOS);
export const isV4Checkpoint = c => c?.version === VERSION;

export function createV4Pilot(args) {
  let inner = null;
  const legacy = {
    isCheckpoint: isProductionCheckpoint,
    continue() {
      inner.destroy();
      inner = createProductionPilot(args);
      inner.start();
    }
  };
  inner = createLessonEngine({...args, scenario: SCENARIOS[args.lesson.id], legacy});
  const proxy = {
    start: () => inner.start(),
    stop: () => inner.stop?.(),
    snapshot: () => inner.snapshot?.(),
    destroy: () => inner.destroy()
  };
  return proxy;
}
