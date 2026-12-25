import { memo } from 'react'

// An original, hand-built illustration of Middle-earth's geography.
// World coordinates are 1000 x 750; labels are stored in the same units.
export const WORLD_WIDTH = 1000
export const WORLD_HEIGHT = 750

// Deterministic pseudo-random numbers so the map looks the same every render.
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// Smooth path through points (Catmull-Rom converted to cubic Béziers).
function smooth(points, closed = false) {
  const p = points
  const n = p.length
  const get = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  let d = `M${p[0][0]},${p[0][1]}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`
  }
  return closed ? d + 'Z' : d
}

// Place little mountain glyphs along a polyline.
function mountainRange(points, { spacing = 13, size = 11, seed = 1 } = {}) {
  const rand = rng(seed)
  const peaks = []
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    const len = Math.hypot(x2 - x1, y2 - y1)
    const steps = Math.max(1, Math.round(len / spacing))
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      peaks.push({
        x: x1 + (x2 - x1) * t + (rand() - 0.5) * 6,
        y: y1 + (y2 - y1) * t + (rand() - 0.5) * 6,
        h: size * (0.75 + rand() * 0.5),
      })
    }
  }
  // Draw back-to-front so lower peaks overlap higher ones.
  return peaks.sort((a, b) => a.y - b.y)
}

function Peak({ x, y, h, fill = '#cbb894', stroke = '#5c4a32' }) {
  const w = h * 0.75
  return (
    <g>
      <path d={`M${x - w},${y} L${x},${y - h} L${x + w},${y} Z`} fill={fill} stroke={stroke} strokeWidth="0.9" strokeLinejoin="round" />
      <path d={`M${x},${y - h} L${x + w * 0.25},${y - h * 0.35} L${x + w * 0.05},${y}`} fill="none" stroke={stroke} strokeWidth="0.6" opacity="0.7" />
    </g>
  )
}

function Range({ points, seed, size, spacing, fill, stroke }) {
  return mountainRange(points, { seed, size, spacing }).map((p, i) => (
    <Peak key={i} {...p} fill={fill} stroke={stroke} />
  ))
}

// ---- Geography -----------------------------------------------------------

const LAND = [
  [150, 0], [285, 0], [305, 38], [360, 52], [420, 34], [445, 0], [1000, 0], [1000, 750],
  [725, 750], [700, 716], [665, 690], [640, 674], [605, 652], [572, 662], [546, 642],
  [520, 664], [482, 680], [440, 690], [408, 702], [388, 690], [418, 664], [448, 638],
  [400, 608], [352, 578], [302, 540], [262, 500], [232, 450], [206, 400], [190, 352],
  [168, 322], [150, 300], [192, 280], [240, 263], [244, 250], [196, 240], [160, 226],
  [175, 180], [150, 130], [166, 80], [140, 40],
]

const LAKES = [
  [[860, 350], [910, 335], [955, 355], [960, 400], [925, 425], [880, 415], [855, 385]], // Sea of Rhûn
  [[870, 650], [915, 640], [945, 660], [925, 680], [880, 678]], // Sea of Núrnen
  [[812, 160], [822, 158], [826, 185], [816, 190]], // Long Lake
  [[360, 165], [380, 160], [385, 178], [366, 182]], // Lake Evendim
]

const RIVERS = [
  { w: 2.6, pts: [[645, 60], [650, 150], [640, 250], [650, 330], [640, 400], [660, 460], [680, 520], [702, 560], [716, 600], [700, 640], [660, 676]] }, // Anduin
  { w: 1.8, pts: [[372, 182], [345, 240], [335, 320], [300, 400], [268, 478]] }, // Brandywine
  { w: 1.6, pts: [[560, 280], [525, 380], [452, 470], [380, 560]] }, // Greyflood
  { w: 1.4, pts: [[232, 140], [246, 200], [242, 250]] }, // Lune
  { w: 1.3, pts: [[612, 482], [650, 522], [692, 560]] }, // Entwash
  { w: 1.3, pts: [[566, 510], [522, 570], [470, 622]] }, // Isen
  { w: 1.4, pts: [[818, 190], [832, 250], [858, 320], [880, 352]] }, // River Running
  { w: 1.2, pts: [[625, 395], [645, 400]] }, // Silverlode
  { w: 1.2, pts: [[560, 210], [600, 240], [642, 250]] }, // Gladden-ish tributary
]

const FORESTS = [
  { fill: 'url(#trees)', pts: [[680, 120], [760, 100], [830, 140], [822, 250], [800, 350], [760, 420], [702, 410], [690, 300], [670, 200]] }, // Mirkwood
  { fill: 'url(#trees)', pts: [[368, 270], [400, 260], [412, 296], [376, 310]] }, // Old Forest
  { fill: 'url(#trees)', pts: [[570, 440], [612, 446], [616, 490], [576, 496]] }, // Fangorn
  { fill: 'url(#gold-trees)', pts: [[618, 375], [650, 368], [656, 408], [624, 416]] }, // Lothlórien
  { fill: 'url(#trees)', pts: [[518, 228], [546, 224], [546, 256], [520, 258]] }, // Trollshaws
  { fill: 'url(#trees)', pts: [[668, 590], [692, 586], [694, 606], [670, 608]] }, // Drúadan
]

const MORDOR = [[750, 520], [970, 525], [1000, 560], [1000, 722], [870, 706], [790, 692], [756, 640]]

const EAST_ROAD = [[190, 250], [300, 262], [380, 252], [440, 245], [520, 242], [560, 240]]
const SOUTH_ROAD = [[380, 252], [420, 330], [470, 420], [540, 500], [600, 540], [700, 585]]

function MiddleEarthMapImpl() {
  return (
    <svg
      viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
      width={WORLD_WIDTH}
      height={WORLD_HEIGHT}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
      aria-label="Illustrated map of Middle-earth"
      role="img"
    >
      <defs>
        <radialGradient id="parchment" cx="50%" cy="45%" r="75%">
          <stop offset="0%" stopColor="#efe2bf" />
          <stop offset="70%" stopColor="#e2cf9f" />
          <stop offset="100%" stopColor="#c9ad74" />
        </radialGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8fb0b0" />
          <stop offset="100%" stopColor="#6f9597" />
        </linearGradient>
        <pattern id="waves" width="28" height="14" patternUnits="userSpaceOnUse">
          <path d="M2 9 q5 -5 10 0 t10 0" fill="none" stroke="#5c8183" strokeWidth="0.8" opacity="0.55" />
        </pattern>
        <pattern id="trees" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#6f8a4f" />
          <circle cx="3" cy="3" r="2.4" fill="#4f6b36" />
          <circle cx="7.5" cy="7.5" r="2.4" fill="#4a6431" />
        </pattern>
        <pattern id="gold-trees" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#c9a94a" />
          <circle cx="3" cy="3" r="2.4" fill="#a8862c" />
          <circle cx="7.5" cy="7.5" r="2.4" fill="#9b7b25" />
        </pattern>
        <pattern id="marsh" width="8" height="6" patternUnits="userSpaceOnUse">
          <path d="M1 4 h3 M5 2 h2" stroke="#5f6f4c" strokeWidth="0.8" />
        </pattern>
        <filter id="rough">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.15  0 0 0 0.10 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>

      {/* Sea */}
      <rect width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="url(#sea)" />
      <rect width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="url(#waves)" />

      {/* Land */}
      <path d={smooth(LAND, true)} fill="url(#parchment)" stroke="#6b5636" strokeWidth="1.6" />
      <path d={smooth(LAND, true)} fill="#000" filter="url(#rough)" />

      {/* Mordor plains */}
      <path d={smooth(MORDOR, true)} fill="#8a6f5a" opacity="0.55" />
      <ellipse cx="840" cy="612" rx="70" ry="38" fill="#6e5648" opacity="0.45" />

      {/* Dead Marshes */}
      <ellipse cx="760" cy="490" rx="26" ry="16" fill="url(#marsh)" opacity="0.9" />

      {/* Lakes */}
      {LAKES.map((pts, i) => (
        <path key={i} d={smooth(pts, true)} fill="#86a8a9" stroke="#4f7476" strokeWidth="1" />
      ))}

      {/* Rivers */}
      {RIVERS.map((r, i) => (
        <path key={i} d={smooth(r.pts)} fill="none" stroke="#4f7a85" strokeWidth={r.w} strokeLinecap="round" />
      ))}

      {/* Roads */}
      <path d={smooth(EAST_ROAD)} fill="none" stroke="#8a6a44" strokeWidth="1.1" strokeDasharray="5 4" opacity="0.8" />
      <path d={smooth(SOUTH_ROAD)} fill="none" stroke="#8a6a44" strokeWidth="1.1" strokeDasharray="5 4" opacity="0.8" />

      {/* Forests */}
      {FORESTS.map((f, i) => (
        <path key={i} d={smooth(f.pts, true)} fill={f.fill} stroke="#3d5428" strokeWidth="1" opacity="0.95" />
      ))}

      {/* Mountains */}
      <Range seed={11} points={[[220, 60], [232, 130], [216, 212]]} /> {/* Ered Luin north */}
      <Range seed={12} points={[[226, 292], [242, 352], [262, 412]]} /> {/* Ered Luin south */}
      <Range seed={13} size={13} points={[[612, 50], [600, 130], [606, 210], [595, 290], [600, 370], [590, 440], [575, 490]]} /> {/* Misty Mountains */}
      <Range seed={14} points={[[660, 62], [720, 72], [790, 66], [862, 76]]} /> {/* Grey Mountains */}
      <Range seed={15} size={12} points={[[545, 548], [600, 560], [650, 570], [702, 578]]} /> {/* White Mountains */}
      <Range seed={16} size={9} points={[[900, 112], [960, 122]]} /> {/* Iron Hills */}
      <Range seed={17} size={8} spacing={11} points={[[690, 462], [716, 476]]} /> {/* Emyn Muil */}
      <Range seed={18} fill="#7d6a5c" stroke="#2f2620" points={[[745, 520], [820, 504], [900, 510], [972, 526]]} /> {/* Ered Lithui */}
      <Range seed={19} fill="#7d6a5c" stroke="#2f2620" points={[[745, 524], [750, 582], [756, 640], [792, 690], [870, 702], [952, 692]]} /> {/* Ephel Dúath */}
      <Peak x={800} y={128} h={22} /> {/* Erebor */}
      <Peak x={832} y={608} h={20} fill="#9b4a32" stroke="#2f1a12" /> {/* Orodruin */}
      <circle cx="832" cy="586" r="3" fill="#f08a3c" opacity="0.9" />

      {/* Decorative compass rose */}
      <g transform="translate(80 640)" opacity="0.85">
        <circle r="38" fill="none" stroke="#3d4f50" strokeWidth="1" />
        <circle r="30" fill="none" stroke="#3d4f50" strokeWidth="0.6" />
        <path d="M0,-46 L7,0 L0,46 L-7,0 Z" fill="#e9dcb8" stroke="#3d4f50" />
        <path d="M-46,0 L0,7 L46,0 L0,-7 Z" fill="#e9dcb8" stroke="#3d4f50" />
        <path d="M0,-46 L7,0 L-7,0 Z" fill="#7a3324" />
        <text y="-52" textAnchor="middle" fontSize="12" fontFamily="Georgia, serif" fill="#2f3d3e">N</text>
      </g>

      {/* Frame */}
      <rect x="4" y="4" width={WORLD_WIDTH - 8} height={WORLD_HEIGHT - 8} fill="none" stroke="#4a3a24" strokeWidth="3" />
      <rect x="10" y="10" width={WORLD_WIDTH - 20} height={WORLD_HEIGHT - 20} fill="none" stroke="#4a3a24" strokeWidth="0.8" />
    </svg>
  )
}

export const MiddleEarthMap = memo(MiddleEarthMapImpl)
