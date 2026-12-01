// Adapted once from legacy/pre-v1/src/data/trainingLevels.js. No legacy runtime is imported.
export const adaptedBank={
  "notes": [
    {
      "label": "C",
      "notes": [
        60
      ],
      "offsets": [
        0
      ]
    },
    {
      "label": "E",
      "notes": [
        64
      ],
      "offsets": [
        0
      ]
    },
    {
      "label": "G",
      "notes": [
        67
      ],
      "offsets": [
        0
      ]
    },
    {
      "label": "A",
      "notes": [
        69
      ],
      "offsets": [
        0
      ]
    }
  ],
  "intervals": [
    {
      "label": "Major 2nd",
      "notes": [
        60,
        62
      ],
      "offsets": [
        0,
        2
      ]
    },
    {
      "label": "Major 3rd",
      "notes": [
        60,
        64
      ],
      "offsets": [
        0,
        4
      ]
    },
    {
      "label": "Perfect 5th",
      "notes": [
        60,
        67
      ],
      "offsets": [
        0,
        7
      ]
    },
    {
      "label": "Octave",
      "notes": [
        60,
        72
      ],
      "offsets": [
        0,
        12
      ]
    }
  ],
  "chords": [
    {
      "label": "Major triad",
      "notes": [
        60,
        64,
        67
      ],
      "offsets": [
        0,
        4,
        7
      ]
    },
    {
      "label": "Minor triad",
      "notes": [
        60,
        63,
        67
      ],
      "offsets": [
        0,
        3,
        7
      ]
    },
    {
      "label": "Major triad",
      "notes": [
        55,
        59,
        62
      ],
      "offsets": [
        0,
        4,
        7
      ]
    },
    {
      "label": "Minor triad",
      "notes": [
        57,
        60,
        64
      ],
      "offsets": [
        0,
        3,
        7
      ]
    },
    {
      "label": "Diminished triad",
      "notes": [
        62,
        65,
        68
      ],
      "offsets": [
        0,
        3,
        6
      ]
    },
    {
      "label": "Augmented triad",
      "notes": [
        60,
        64,
        68
      ],
      "offsets": [
        0,
        4,
        8
      ]
    },
    {
      "label": "Dominant 7th",
      "notes": [
        55,
        59,
        62,
        65
      ],
      "offsets": [
        0,
        4,
        7,
        10
      ]
    },
    {
      "label": "Major 7th",
      "notes": [
        60,
        64,
        67,
        71
      ],
      "offsets": [
        0,
        4,
        7,
        11
      ]
    },
    {
      "label": "Minor 7th chord",
      "notes": [
        57,
        60,
        64,
        67
      ],
      "offsets": [
        0,
        3,
        7,
        10
      ]
    }
  ],
  "scales": [
    {
      "label": "Major scale",
      "notes": [
        60,
        62,
        64,
        65,
        67,
        69,
        71,
        72
      ],
      "offsets": [
        0,
        2,
        4,
        5,
        7,
        9,
        11,
        12
      ]
    },
    {
      "label": "Natural minor",
      "notes": [
        57,
        59,
        60,
        62,
        64,
        65,
        67,
        69
      ],
      "offsets": [
        0,
        2,
        3,
        5,
        7,
        8,
        10,
        12
      ]
    },
    {
      "label": "Pentatonic",
      "notes": [
        60,
        62,
        64,
        67,
        69,
        72
      ],
      "offsets": [
        0,
        2,
        4,
        7,
        9,
        12
      ]
    },
    {
      "label": "Dorian",
      "notes": [
        62,
        64,
        65,
        67,
        69,
        71,
        72,
        74
      ],
      "offsets": [
        0,
        2,
        3,
        5,
        7,
        9,
        10,
        12
      ]
    }
  ]
};
export const archivedOffsets=(group,label)=>adaptedBank[group].find(example=>example.label===label).offsets;
