// Original classroom drawings on a 24 × 24 grid. The same paths work on white
// paper and on the site's coloured tiles, where the ink and washes turn white.
const blue = '#98C4FF', mint = '#75DFB3', gold = '#FFD263', coral = '#FF937F', lilac = '#C8B3FF';
const path = (d, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const box = (x, y, w, h, fill = 'none', r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (x, y, r, fill = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const dot = (x, y, r = 1.15) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="currentColor"/>`;
const fine = body => `<g stroke-width="1.4">${body}</g>`;
const grid = (xs, ys, draw) => ys.flatMap(y => xs.map(x => draw(x, y))).join('');
const question = path('M9 9a3 3 0 1 1 4.4 2.7q-1.4.7-1.4 2.3') + dot(12, 17.5);
const letterA = path('M4.5 15.5 7.4 8l2.9 7.5m-4.7-2.3h3.6');
const axes = path('M4 2v18h18M2 5l2-3 2 3m13 12 3 3-3 2');

export const toolIcons = {
  // Your class
  Stopwatch: circle(12, 13.5, 8.5) + path('M9 2h6m-3 0v3m6.5 3 2-2M20 5.5 21 6.5')
    + path('M12 8a5.5 5.5 0 0 1 5.5 5.5H12Z', blue) + dot(12, 13.5),
  'Name Wheel': circle(11, 12, 9) + fine(path('M11 3v18m-9-9h13M4.6 5.6l12.8 12.8m0-12.8L4.6 18.4'))
    + circle(11, 12, 2, gold) + path('M16 12l6-3v6Z', coral),
  'Group Maker': circle(9, 8, 4, mint) + path('M2 20a7 6 0 0 1 14 0Z', mint)
    + path('M16 5a3.5 3.5 0 0 1 0 7m2 3q4 1 4 5h-3'),
  Checklist: box(4, 4, 16, 18) + box(8, 2, 8, 4, mint, 1.5)
    + fine(path('M7 10.5l1.5 1.6 2.5-3M7 16.5l1.5 1.6 2.5-3M14 11h3m-3 6h3')),
  Tree: path('M7 16a5 5 0 0 1-.6-10A6 6 0 0 1 18 7a4.6 4.6 0 0 1-1 9Z', mint)
    + path('M12 21V9m0 6-3.5-3m3.5 1 3-3M7 22q5-1.6 10 0'),
  Rotation: path('M3 10a9 9 0 0 1 16-3m0-4v4h-4M21 14a9 9 0 0 1-16 3m0 4v-4h4') + box(9, 9, 6, 6, gold),
  Target: circle(11, 13, 9) + circle(11, 13, 5, coral) + path('M11 13 21 3m-3 3V2m0 4h4'),

  // Games
  'Number Ball': circle(12, 12, 10, gold) + fine(circle(12, 12, 6.6)) + path('M10 9h4l-3 6'),
  Dice: box(3, 3, 18, 18, coral, 4) + grid([7.5, 16.5], [7.5, 16.5], (x, y) => dot(x, y, 1.55)) + dot(12, 12, 1.55),
  'Letter Grid': box(2, 2, 20, 20, 'none', 3) + path('M14 2v20m0-10h8')
    + fine(path('M4.8 16 8 8l3.2 8M6 13.5h4')) + box(14, 2, 8, 10, lilac),
  'Number Grid': box(2, 2, 20, 20, blue, 3) + fine(path('M2 7h20M6 12l2-2v8m7-8a2.6 4 0 1 1-.01 0Z')),
  'Word Guess': path('M6 15a6 6 0 1 1 12 0', blue) + circle(12, 6, 4)
    + dot(10.6, 5.4, .8) + dot(13.4, 5.4, .8) + path('M4 10l3 2m10 0 3-2M3 20h4m3 0h4m3 0h4'),
  Scoreboard: box(2, 4, 20, 16) + path('M12 4v16M7 6V2m10 4V2') + fine(path('M5 10l2-1v7m8-5q0-3 3-2 2 1 0 3l-3 4h4')),
  Trophy: path('M6 6H2q0 7 6 7m10-7h4q0 7-6 7M12 16v4m-5 1h10')
    + path('M6 3h12v6a6 7 0 0 1-12 0Z', gold) + path('M10 8h4m-2-2v4'),
  'Quiz Board': box(2, 3, 20, 18, lilac, 3) + question,
  'Flash Cards': path('M18 17v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9q0-2 2-2')
    + box(6, 3, 16, 14, blue) + path('M11 12V9q0-2 2-2h4m-2-2 2 2-2 2'),
  'Tic Tac Toe': path('M9 2v20m6-20v20M2 9h20M2 15h20M3 3l3 3m0-3L3 6m15 12 3 3m0-3-3 3') + circle(12, 12, 1.9, coral),
  'Connect Four': box(2, 7, 20, 14, blue) + circle(15, 3, 1.6, gold)
    + grid([6, 12, 18], [11, 17], (x, y) => dot(x, y, 1.65)),
  'Dots and Boxes': path('M4 4h8v8H4Z', mint) + path('M12 4h8m0 8v8h-8')
    + grid([4, 12, 20], [4, 12, 20], (x, y) => dot(x, y, 1.8)),
  Sudoku: box(2, 2, 20, 20) + fine(path('M9 2v20m6-20v20M2 9h20M2 15h20M4.5 5 6 4v3m11-3h3l-2 3M4.5 19l2-2v3')) + box(9, 9, 6, 6, mint, 0),

  // Math
  'Clock Face': circle(12, 12, 10, blue) + path('M12 6v6l4 2M4 12h.5m15 0h.5m-8 8v-.5') + dot(12, 12, 1.45),
  'Number Line': path('M2 15h20m-3-3 3 3-3 3M5 12v6m6-6v6m5-5v4M5 8q3-6 7 0m-3 0h3V5'),
  'Fraction Strips': box(2, 3, 20, 5, blue, 1) + box(2, 10, 10, 5, gold, 1)
    + box(12, 10, 10, 5, gold, 1) + box(2, 17, 20, 5, mint, 1) + path('M9 17v5m6-5v5'),
  'Base Ten': box(2, 5, 13, 16, blue, 1) + box(18, 5, 4, 10, gold, 1) + box(18, 17, 4, 4, coral, 1)
    + fine(path('M6.3 5v16m4.4-16v16M2 10h13m-13 5h13m3-5h4')),
  'Hundreds Chart': box(2, 2, 20, 20) + box(7, 2, 5, 20, gold, 0)
    + fine(path('M2 7h20M2 12h20M2 17h20M17 2v20')),
  'Fraction Circle': path('M11 3a9 9 0 1 0 10 10H11Z', mint) + path('M14 2a8 8 0 0 1 8 8h-8Z', gold),
  'Number Bond': path('M6 15 12 6l6 9') + circle(12, 6, 4, blue) + circle(6, 18, 3.7, mint) + circle(18, 18, 3.7, gold),
  Money: circle(12, 12, 10, gold) + path('M15 8h-5a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9m3-10v12'),
  'Problem Set': path('M6 3h13q3 0 3 3v10') + box(2, 7, 16, 14, mint) + path('M5 14h4m-2-2v4m5-3h3m-3 3h3'),
  Calculator: box(4, 2, 16, 20) + box(7, 5, 10, 4, blue, 1) + grid([8, 12, 16], [12.5, 16], (x, y) => dot(x, y, 1)) + path('M8 19h4m4-3v3'),
  'Bar Chart': box(3, 13, 4, 7, mint, 1) + box(10, 8, 4, 12, blue, 1) + box(17, 3, 4, 17, gold, 1) + path('M2 21h20'),

  // Shapes and measuring
  Geoboard: box(2, 2, 20, 20) + path('M6 18 12 6l6 12Z', lilac) + grid([6, 12, 18], [6, 12, 18], dot),
  'Pattern Blocks': path('M5 3h6l3 5-3 5H5L2 8Z', gold) + path('M13 14l5-9 4 9Z', coral) + path('M3 21l3-5h14l-3 5Z', mint),
  'Coordinate Grid': axes + fine(path('M4 8h12v12')) + circle(16, 8, 3, coral),
  Ruler: '<g transform="rotate(-45 12 12)">' + box(1, 8, 22, 8, gold, 1)
    + fine(path('M5 8v4m3-4v2m4-2v4m4-4v2m3-2v4')) + '</g>',
  Protractor: path('M2 17a10 10 0 0 1 20 0Z', blue) + path('M7 17a5 5 0 0 1 10 0M12 7v2m-7 1 1.5 1.5M19 10l-1.5 1.5'),

  // Words and presentation
  'Letter Tiles': box(2, 5, 11, 14, gold) + box(13, 5, 9, 14, mint) + fine(letterA + path('M16 9v6m0-2a1.8 2 0 1 0 0-.1')),
  'Bubble Letters': path('M2 17 7 5q2-4 5 0l5 12q1 5-4 4l-1.5-3h-4L6 21q-5 1-4-4ZM8 13h3L9.5 9Z', lilac)
    + circle(19, 7, 2.6, coral) + dot(21, 13),
  Text: path('M4 9V4h16v5h-2V7h-5v11h3v2H8v-2h3V7H6v2Z', blue),
  Video: box(2, 4, 20, 16, coral, 4) + path('M10 8l6 4-6 4Z', 'currentColor'),
  Website: box(2, 3, 20, 18) + path('M2 9h20M6 6h.1m3.4 0h.1') + path('M11 12l7 3-3 1-1 3Z', blue),
  Steps: path('M2 21v-5h6v-5h6V6h7v15Z', mint) + path('M3 11 10 4M5 4h5v5'),
  'Sticky Note': path('M3 3h18v12l-6 6H3Z', gold) + path('M21 15h-6v6M7 8h10M7 12h6'),
  Venn: circle(8.5, 12, 6.5) + circle(15.5, 12, 6.5)
    + path('M12 6.5a6.5 6.5 0 0 1 0 11 6.5 6.5 0 0 1 0-11Z', lilac),
  Draw: path('M3 21l1.3-5.6L17 2.7q1.5-1.5 3 0l1.3 1.4q1.4 1.4 0 3L8.6 19.7Z', gold)
    + path('M4.3 15.4l4.3 4.3M14.5 5.2l4.3 4.3M13 21h8'),

  // Music and art
  Piano: box(2, 4, 20, 16) + fine(path('M7 4v16m5-16v16m5-16v16'))
    + [7, 12, 17].map(x => box(x - 1, 5, 2, 7, 'currentColor', .4)).join(''),
  Xylophone: box(2, 3, 4, 17, coral, 1) + box(8, 5, 4, 13, gold, 1)
    + box(14, 7, 4, 9, mint, 1) + path('M15 22l6-4') + dot(21, 18, 1.8),
  Metronome: path('M9 3h6l5 18H4Z', lilac) + path('M6 16h12m-6 0L20 4m-5 3 3 2') + dot(12, 16, 1.5),
  Tuner: path('M2 10a11 11 0 0 1 20 0M12 4v2m-6 1 1 1m11-1-1 1m-5 8 4-6') + circle(12, 17, 3, mint),
  Rhythm: path('M9 16V6l12-3v11M9 10l12-3') + circle(6, 17, 3, coral) + circle(18, 14, 3, coral),
  Staff: fine(path('M2 7h20M2 11h20M2 15h20M2 19h20')) + path('M16 3v12') + circle(12.5, 16, 3.5, blue),
  'Pixel Art': path('M2 7h3V4h5v3h4V4h5v3h3v6h-3v3h-3v3h-3v2h-2v-2H8v-3H5v-3H2Z', coral),

  // Maps, print and board accessories
  Maple: path('M12 22v-5l-7 1 1-3-4-4 2-1-1-4 5 2-1-5 3 2 2-4 2 4 3-2-1 5 5-2-1 4 2 1-4 4 1 3-7-1', coral),
  Globe: circle(12, 12, 10, blue) + path('M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z'),
  Poster: box(4, 2, 16, 20) + path('M8 6h8m-8 3h5') + path('M4 18l6-6 4 4 2-2 4 4v2q0 2-2 2H6q-2 0-2-2Z', mint),
  Certificate: box(2, 4, 20, 14) + path('M6 8h12M6 12h4m4 6v4l3-2 3 2v-4') + circle(17, 15, 3.6, gold),
  Lock: path('M7 10V7a5 5 0 0 1 10 0v3') + box(4, 10, 16, 12, blue, 3) + dot(12, 15, 1.6) + path('M12 15v3'),
  Background: box(2, 4, 20, 16) + circle(16.5, 9, 2, gold) + path('M2 16l6-6 6 6 3-3 5 5q0 2-2 2H4q-2 0-2-2Z', mint),
  Cover: box(2, 5, 16, 16, blue) + path('M6 2h14q2 0 2 2v13M7.5 11a2.5 2.5 0 1 1 4 2L10 14') + dot(10, 17),
  Hyperlink: path('M10 7 13 4a5 5 0 0 1 7 7l-3 3M14 17l-3 3a5 5 0 0 1-7-7l3-3M8 16l8-8'),
  Stickers: path('M22 12C22 6.5 17.5 2 12 2a10 10 0 0 0 0 20q5 0 10-10Z', gold)
    + path('M14 21q-2-8 8-9M7 13q1.5 3 5 2') + dot(8, 9) + dot(15, 9),
};
