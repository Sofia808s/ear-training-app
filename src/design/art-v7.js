// The approved raster illustrations of 11.12.2026 (incoming_art → public/art/v7, WebP).
// Sizes and hashes are recorded in art-v7.json; the art is the atmosphere layer only:
// notation, keys and timing stay programmatic (see live-scene.js).
import ASSETS from './art-v7.json' with {type: 'json'};

export const ART_V7 = ASSETS;

/** Attributes for an <img>: the 800 px file for phones, the full file for wide and Retina screens. */
export function artImage(name, sizes = '(max-width: 700px) 100vw, 900px') {
  const a = ASSETS[name];
  if (!a) return null;
  return {src: a.src, srcSet: `${a.src800} ${a.width800}w, ${a.src} ${a.width}w`, sizes, width: a.width, height: a.height};
}

export const COURSE_ART = ['course-1', 'course-2', 'course-3', 'course-4', 'course-5', 'course-6'];
export const GAME_ART = {route: 'game-route', pulse: 'game-pulse', memory: 'game-memory', detective: 'game-detective'};
