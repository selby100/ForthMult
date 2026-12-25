// Starter labels, in the built-in map's 1000 x 750 world coordinates.
const seed = [
  ['The Shire', 305, 258],
  ['Bree', 382, 250],
  ['Weathertop', 442, 238],
  ['Rivendell', 560, 236],
  ['Grey Havens', 205, 262],
  ['Blue Mountains', 226, 170],
  ['Misty Mountains', 602, 160],
  ['Moria', 598, 360],
  ['Lothlórien', 637, 392],
  ['Mirkwood', 752, 260],
  ['Lonely Mountain', 800, 118],
  ['Great River', 652, 320],
  ['Fangorn Forest', 593, 468],
  ['Isengard', 566, 500],
  ['Rohan', 625, 520],
  ["Helm's Deep", 556, 536],
  ['Minas Tirith', 712, 590],
  ['Dead Marshes', 760, 490],
  ['Mordor', 870, 600],
  ['Mount Doom', 832, 598],
]

export const defaultLabels = seed.map(([name, x, y], i) => ({ id: `default-${i}`, name, x, y }))
