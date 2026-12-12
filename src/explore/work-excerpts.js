// Score excerpts for works of the music library that had none (V15), engraved by the same
// microscope as the older pieces. The notes come from the work's own timeline in the library
// (W03: Mutopia Project, Beethoven op. 27 no. 2, I, from the MIDI the app plays), spelled in the
// key of the piece and checked against the printed score.

const TRIPLET = {value: .5, tuplet: 3};

/** Triplet eighths, three per quarter: [[lowest, middle, top] names per quarter]. */
function triplets(quarters) {
  return quarters.flatMap((names, q) => names.map((name, k) => ({at: q + k / 3, duration: 1 / 3, ...TRIPLET, notes: [MIDI[name]], name})));
}

const MIDI = {
  'F#1': 30, 'G#1': 32, 'A1': 33, 'B1': 35, 'C#2': 37, 'F#2': 42, 'G#2': 44, 'A2': 45, 'B2': 47, 'C#3': 49,
  'F#3': 54, 'G#3': 56, 'A3': 57, 'B#3': 60, 'C#4': 61, 'D4': 62, 'D#4': 63, 'E4': 64, 'F#4': 66
};
const octave = (at, duration, low, high) => ({at, duration, value: duration, notes: [MIDI[low], MIDI[high]], names: [low, high]});

export const WORK_EXCERPTS = {
  W03: {
    title: 'Місячна соната',
    meter: [2, 2], fifths: 4, bpm: 60, pickup: 0,
    source: 'Mutopia Project, op. 27 № 2, I; такти 1–4.',
    layerNames: {treble: 'Тріолі супроводу', bass: 'Бас октавами'},
    staves: {
      treble: triplets([
        ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'],
        ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'],
        ['A3', 'C#4', 'E4'], ['A3', 'C#4', 'E4'], ['A3', 'D4', 'F#4'], ['A3', 'D4', 'F#4'],
        ['G#3', 'B#3', 'F#4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'D#4'], ['F#3', 'B#3', 'D#4']
      ]),
      bass: [
        octave(0, 4, 'C#2', 'C#3'), octave(4, 4, 'B1', 'B2'),
        octave(8, 2, 'A1', 'A2'), octave(10, 2, 'F#1', 'F#2'),
        octave(12, 2, 'G#1', 'G#2'), octave(14, 2, 'G#1', 'G#2')
      ]
    }
  }
};
