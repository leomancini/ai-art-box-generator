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
  "1950s screen-printed illustration: five or six flat ink colors in a warm retro palette, bold simplified shapes, no gradients or fine linework, halftone dots, slight misregistration and paper grain, with 1950s cars, clothes and details",
  "Afrofuturist digital art: surfaces, vehicles, buildings and clothing redesigned with African textile patterns (kente, mudcloth, Ankara), gold and brass ornament, glowing neon circuitry and sleek futuristic technology, in saturated purple, gold, teal and magenta",
  "oil painting in the manner of Monet: thick, short, clearly visible dabs of broken color with heavy impasto across the whole canvas, no outlines, no fine detail, edges dissolved into shimmering light, colored shadows",
  "classical Chinese ink wash landscape painting (shan shui) on aged silk: expressive black ink brushwork, layered ink washes, sparse muted mineral color, mist and empty space, forms simplified into brush strokes, with a column of Chinese calligraphy and a red seal stamp in a corner",
  "1960s space-program poster art: flat vector-like shapes, a limited retro palette of deep navy, orange, teal and cream, bold geometric simplification, starfields, planets, rockets or orbit rings in the background, atomic-age streamlined design",
  "heavily stylized 1940s film still: black and white only, extreme chiaroscuro with deep blacks, hard raking light, long dramatic shadows, fog, smoke, wet reflective surfaces and heavy film grain, with 1940s clothes and cars"
];

// Who appears in each style in slotOptions[1], in the same order, so the people
// belong to the style's world (dress, era and ethnicity).
export const stylePeople = [
  "1950s Americans in mid-century clothing",
  "Black people in Afrofuturist fashion, with natural hair, braids or locs",
  "late 19th-century French people in period dress",
  "Chinese people in traditional Chinese dress",
  "people in retro space-age 1960s outfits",
  "1940s film noir characters in trench coats, suits, dresses and fedoras"
];

// Export default for convenience
export default { slotOptions, styleNotes, stylePeople };
