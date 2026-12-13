// Configuration file for AI Art Box Generator
// Shared slot options used across different generation scripts

export const slotOptions = [
  [
    "People on a crowded subway",
    "Sunset over a city skyline",
    "Blimps flying over the desert at night",
    "Ice cream truck in a snowstorm",
    "People eating at a diner",
    "Lighthouse on a foggy cliff"
  ],
  [
    "vintage American travel brochure",
    "Afro-futuristic computer rendering",
    "French impressionist painting",
    "traditional Chinese painting",
    "space-age NASA poster",
    "film noir cinematography"
  ],
  [
    "reading a book",
    "washing dishes at a window",
    "gardening in their backyard",
    "picking apples from a tree",
    "petting a cat",
    "riding a bicycle"
  ]
];

// What each style in slotOptions[1] looks like, in the same order. Used by
// generate-images-nano-banana-3.js so the model commits to the style instead
// of handing back a lightly filtered photo.
export const styleNotes = [
  "flat screen-printed colors, simplified shapes, halftone dots and paper grain",
  "stylized digital illustration with bold geometric patterns, saturated color and glowing neon accents",
  "thick, loose, visible oil brushstrokes, dabs of broken color, soft edges, no fine detail",
  "ink brush lines and soft watercolor washes on aged rice paper",
  "retro-futurist flat illustration with bold simplified shapes and a limited palette",
  "high-contrast black and white, deep shadows, hard light and film grain"
];

// Export default for convenience
export default { slotOptions, styleNotes };
