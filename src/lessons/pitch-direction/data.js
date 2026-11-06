
'use strict';
const DEMOS=[[60,67],[67,60],[64,64]];
const MOTIFS=Object.freeze([
  Object.freeze({notes:Object.freeze([60, 62, 64, 65]),directions:Object.freeze(["up", "up", "up"])}),
  Object.freeze({notes:Object.freeze([60, 62, 64, 64]),directions:Object.freeze(["up", "up", "same"])}),
  Object.freeze({notes:Object.freeze([60, 62, 65, 64]),directions:Object.freeze(["up", "up", "down"])}),
  Object.freeze({notes:Object.freeze([60, 62, 62, 64]),directions:Object.freeze(["up", "same", "up"])}),
  Object.freeze({notes:Object.freeze([60, 64, 64, 64]),directions:Object.freeze(["up", "same", "same"])}),
  Object.freeze({notes:Object.freeze([64, 67, 67, 62]),directions:Object.freeze(["up", "same", "down"])}),
  Object.freeze({notes:Object.freeze([60, 64, 62, 65]),directions:Object.freeze(["up", "down", "up"])}),
  Object.freeze({notes:Object.freeze([60, 64, 62, 62]),directions:Object.freeze(["up", "down", "same"])}),
  Object.freeze({notes:Object.freeze([60, 65, 64, 62]),directions:Object.freeze(["up", "down", "down"])}),
  Object.freeze({notes:Object.freeze([64, 64, 65, 67]),directions:Object.freeze(["same", "up", "up"])}),
  Object.freeze({notes:Object.freeze([64, 64, 67, 67]),directions:Object.freeze(["same", "up", "same"])}),
  Object.freeze({notes:Object.freeze([62, 62, 67, 64]),directions:Object.freeze(["same", "up", "down"])}),
  Object.freeze({notes:Object.freeze([64, 64, 64, 67]),directions:Object.freeze(["same", "same", "up"])}),
  Object.freeze({notes:Object.freeze([64, 64, 64, 64]),directions:Object.freeze(["same", "same", "same"])}),
  Object.freeze({notes:Object.freeze([67, 67, 67, 64]),directions:Object.freeze(["same", "same", "down"])}),
  Object.freeze({notes:Object.freeze([67, 67, 64, 65]),directions:Object.freeze(["same", "down", "up"])}),
  Object.freeze({notes:Object.freeze([67, 67, 64, 64]),directions:Object.freeze(["same", "down", "same"])}),
  Object.freeze({notes:Object.freeze([67, 67, 65, 64]),directions:Object.freeze(["same", "down", "down"])}),
  Object.freeze({notes:Object.freeze([67, 62, 64, 65]),directions:Object.freeze(["down", "up", "up"])}),
  Object.freeze({notes:Object.freeze([65, 62, 67, 67]),directions:Object.freeze(["down", "up", "same"])}),
  Object.freeze({notes:Object.freeze([67, 64, 67, 65]),directions:Object.freeze(["down", "up", "down"])}),
  Object.freeze({notes:Object.freeze([67, 64, 64, 69]),directions:Object.freeze(["down", "same", "up"])}),
  Object.freeze({notes:Object.freeze([67, 64, 64, 64]),directions:Object.freeze(["down", "same", "same"])}),
  Object.freeze({notes:Object.freeze([67, 65, 65, 64]),directions:Object.freeze(["down", "same", "down"])}),
  Object.freeze({notes:Object.freeze([67, 65, 62, 64]),directions:Object.freeze(["down", "down", "up"])}),
  Object.freeze({notes:Object.freeze([67, 65, 64, 64]),directions:Object.freeze(["down", "down", "same"])}),
  Object.freeze({notes:Object.freeze([67, 65, 64, 62]),directions:Object.freeze(["down", "down", "down"])})
]);
export { DEMOS, MOTIFS };
