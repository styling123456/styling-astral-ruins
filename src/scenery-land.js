import { ellipse, plane3, rect } from './scenery-mesh.js';

const sandstone = [
  '#a65343',
  '#c06a51',
  '#cb7958',
  '#ac5a4b',
  '#db8562',
  '#df9269',
  '#bc6c52',
  '#e8a577',
  '#efb888',
];
const meadow = '#e6ad80';
const STEP = 12,
  ORIGIN = -132;
const bedHeight = (x, z) =>
  -12.3 +
  1.0 * Math.sin(x * 0.073 + z * 0.047) +
  0.9 * Math.cos(z * 0.096 - x * 0.035) +
  0.4 * Math.cos(x * 0.15 + z * 0.17);
export function sandHeight(x, z) {
  const bx = ORIGIN + Math.floor((x - ORIGIN) / STEP) * STEP,
    bz = ORIGIN + Math.floor((z - ORIGIN) / STEP) * STEP;
  const u = (x - bx) / STEP,
    v = (z - bz) / STEP,
    a = bedHeight(bx, bz),
    b = bedHeight(bx + STEP, bz),
    c = bedHeight(bx + STEP, bz + STEP),
    d = bedHeight(bx, bz + STEP);
  return u > v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v;
}

function randomOutline(m, x, z, rx, rz) {
  return [
    [-0.96, -0.57],
    [-0.58, -0.93],
    [0.35, -1],
    [0.85, -0.78],
    [1, -0.2],
    [0.92, 0.52],
    [0.53, 0.9],
    [-0.24, 1],
    [-0.83, 0.73],
    [-1, 0.21],
  ].map(([a, b]) => [
    x + rx * (a + (m.random() - 0.5) * 0.065),
    z + rz * (b + (m.random() - 0.5) * 0.065),
  ]);
}
function mesa(m, poly, low, high, cap, tag, contrast = 1) {
  const cx = poly.reduce((v, p) => v + p[0], 0) / poly.length,
    cz = poly.reduce((v, p) => v + p[1], 0) / poly.length;
  const levels = [0, 0.1, 0.25, 0.31, 0.47, 0.54, 0.73, 0.8, 0.93, 1];
  const shape = [1.25, 1.19, 1.14, 1.15, 1.085, 1.115, 1.04, 1.06, 0.99, 1];
  for (let i = 0; i < levels.length - 1; i++) {
    const c = sandstone[i];
    m.loft(
      poly,
      cx,
      cz,
      low + (high - low) * levels[i],
      low + (high - low) * levels[i + 1],
      shape[i],
      shape[i + 1],
      c,
      tag,
      i === levels.length - 2 ? cap : c,
      0.14 * contrast
    );
  }
}
// Bedding planes weather at different rates. Alternating profiles create broad
// mesas, narrow fins, sloping shoulders and overhanging hoodoos in one canyon.
const ridgeProfiles = [
  [
    [1.16, 0.85, 0.78, 0.73, 0.745, 0.7, 0.66, 0.68, 0.61],
    [0, 0.25, 0.31, 0.6, 0.66, 0.77, 0.89, 0.94, 1],
  ],
  [
    [1.1, 0.93, 0.9, 0.64, 0.65, 0.63, 0.55, 0.55, 0.48],
    [0, 0.14, 0.31, 0.41, 0.71, 0.74, 0.82, 0.95, 1],
  ],
  [
    [1.13, 0.75, 0.58, 0.5, 0.44, 0.5, 0.38, 0.47, 0.43],
    [0, 0.18, 0.28, 0.49, 0.61, 0.69, 0.81, 0.9, 1],
  ],
  [
    [1.13, 0.99, 0.78, 0.79, 0.59, 0.61, 0.57, 0.47, 0.46],
    [0, 0.18, 0.33, 0.43, 0.64, 0.72, 0.84, 0.91, 1],
  ],
  [
    [1.18, 0.86, 0.75, 0.63, 0.56, 0.49, 0.38, 0.24, 0.13],
    [0, 0.18, 0.34, 0.46, 0.63, 0.73, 0.84, 0.94, 1],
  ],
];
function butte(m, x, z, rx, rz, top, tag) {
  const foot = sandHeight(x, z) - 1.8,
    h = top - foot,
    p = randomOutline(m, x, z, rx, rz);
  const index = Math.abs(Math.round(x * 0.83 + z * 1.87)) % ridgeProfiles.length;
  const [scales, levels] = ridgeProfiles[index];
  const pivotX = x + (m.random() - 0.5) * rx * 0.68,
    pivotZ = z + (m.random() - 0.5) * rz * 0.64;
  const color = ['#a85d48', '#c57654', '#b86750', '#c98160', '#aa614d', '#d99772', '#c18062', '#e2a980'];
  for (let i = 0; i < levels.length - 1; i++) {
    m.loft(
      p,
      pivotX,
      pivotZ,
      foot + h * levels[i],
      foot + h * levels[i + 1],
      scales[i],
      scales[i + 1],
      color[i],
      tag,
      '#e4ad80',
      0.24
    );
  }
  return p.map(([a, b]) => [pivotX + (a - pivotX) * scales[0], pivotZ + (b - pivotZ) * scales[0]]);
}
// Rain-cut sandstone fins break up exposed cliff faces with fluted, tapering ribs.
function fin(m, x, z, rx, rz, base, peak, tag) {
  const p = [
    [x - rx, z - rz * 0.2],
    [x - rx * 0.36, z - rz],
    [x + rx * 0.56, z - rz * 0.72],
    [x + rx, z + rz * 0.14],
    [x + rx * 0.34, z + rz],
    [x - rx * 0.55, z + rz * 0.73],
  ];
  const cx = x + rx * 0.3,
    cz = z - rz * 0.23,
    h = peak - base;
  for (const [a, b, ra, rb, col] of [
    [0, 0.28, 1.18, 0.78, '#b66950'],
    [0.28, 0.65, 0.78, 0.57, '#c67b58'],
    [0.65, 0.73, 0.57, 0.58, '#b46c52'],
    [0.73, 0.92, 0.58, 0.42, '#ce8966'],
    [0.92, 1, 0.42, 0.3, '#db9b73'],
  ]) {
    m.loft(p, cx, cz, base + h * a, base + h * b, ra, rb, col, tag, '#deaa7b', 0.22);
  }
}
export function rock(m, x, z, r, h, y = 0, color = '#b86e52', tag = 'rock') {
  const p = randomOutline(m, x, z, r, r * (0.63 + m.random() * 0.36));
  m.loft(p, x, z, y - 0.05, y + h * 0.49, 0.91, 1, color, tag, color, 0.23);
  m.loft(p, x, z, y + h * 0.49, y + h, 0.999, 0.57, color, tag, '#e0a07b', 0.23);
}
export function plant(m, x, z, size = 1, y = 0, purple = true) {
  const crown = purple
    ? ['#704c66', '#935d80', '#ae7593', '#d49aac']
    : ['#647868', '#7e8b71', '#9ba481', '#a5a785'];
  const n = 7 + Math.floor(m.random() * 4);
  for (let i = 0; i < n; i++) {
    const angle = ((i + m.random() * 0.45) * 2 * Math.PI) / n;
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      r = size * (0.21 + m.random() * 0.41),
      h = size * (0.4 + m.random() * 0.63),
      w = size * (0.072 + m.random() * 0.1);
    const left = [x - dz * w, y + 0.08, z + dx * w],
      right = [x + dz * w, y + 0.08, z - dx * w];
    const mid = [x + dx * r * 0.53, y + h * 0.4, z + dz * r * 0.53],
      tip = [x + dx * r, y + h, z + dz * r];
    m.triangle(left, mid, tip, crown[i % 3]);
    m.triangle(mid, right, tip, crown[(i + 1) % 4]);
    m.triangle(left, right, mid, crown[0]);
  }
  if (purple && size > 0.88) {
    const a = [x, y, z],
      b = [x + 0.08 * size, y + 1.42 * size, z - 0.1 * size];
    m.rod(a, b, size * 0.033, '#78645e', null, 4);
    for (let i = 0; i < 4; i++) {
      const hi = y + size * (1.02 + i * 0.11),
        d = (i % 2 ? 1 : -1) * size * 0.115;
      m.cone(
        x + d,
        z - 0.08 * size,
        0.095 * size,
        0.022 * size,
        hi,
        hi + 0.15 * size,
        '#c2829e',
        null,
        5
      );
    }
  }
}
export function landscape(m) {
  const zones = [
    {
      key: 'camp',
      poly: [
        [-14, 29],
        [-10, 23],
        [-2, 22],
        [7, 23],
        [14, 30],
        [14, 40],
        [9, 48],
        [-1, 51],
        [-11, 48],
        [-15, 40],
      ],
      color: '#d4a07a',
    },
    {
      key: 'dome',
      poly: [
        [-17, -7],
        [-12, -16],
        [-3, -19],
        [7, -18],
        [15, -13],
        [17, -5],
        [16, 4],
        [11, 10],
        [2, 13],
        [-8, 12],
        [-15, 6],
      ],
      color: '#d3ae82',
    },
    {
      key: 'wind',
      poly: [
        [-55, -4],
        [-51, -11],
        [-44, -14],
        [-36, -11],
        [-32, -4],
        [-32, 3],
        [-37, 9],
        [-46, 12],
        [-52, 9],
        [-55, 4],
      ],
      color: '#bd8d72',
    },
    {
      key: 'water',
      poly: [
        [32, -7],
        [36, -13],
        [45, -15],
        [52, -12],
        [55, -5],
        [55, 2],
        [50, 9],
        [42, 12],
        [35, 9],
        [32, 3],
      ],
      color: '#d6a782',
    },
    {
      key: 'stars',
      poly: [
        [-13, -51],
        [-11, -58],
        [-4, -63],
        [5, -63],
        [12, -59],
        [15, -51],
        [12, -43],
        [7, -39],
        [-2, -39],
        [-9, -42],
      ],
      color: '#c7977e',
    },
    {
      key: 'mirrors',
      poly: [
        [15, 33],
        [19, 27],
        [29, 25],
        [39, 26],
        [45, 31],
        [45, 39],
        [40, 45],
        [32, 47],
        [21, 45],
        [16, 40],
      ],
      color: '#dcb78d',
    },
  ];
  // Triangulated ground shares its exact piecewise-linear surface with the walking solver.
  for (let x = ORIGIN; x < 132; x += STEP)
    for (let z = ORIGIN; z < 132; z += STEP) {
      const v = [
        [x, z],
        [x + STEP, z],
        [x + STEP, z + STEP],
        [x, z + STEP],
      ].map(([a, b]) => [a, bedHeight(a, b), b]);
      for (const k of [
        [0, 2, 1],
        [0, 3, 2],
      ]) {
        const tri = k.map((i) => v[i]);
        m.triangle(...tri, '#d99569', 0.92 + m.random() * 0.085);
        m.solid(
          tri.map((p) => [p[0], p[2]]),
          -24,
          plane3(...tri),
          'canyon sand'
        );
      }
    }
  for (const zone of zones)
    mesa(m, zone.poly, -13.8, 0, zone.key === 'dome' ? '#dfac7d' : meadow, 'plateau');
  for (const [x, z, rx, rz, peak] of [
    [-8.8, 12.8, 4.3, 2.4, -0.55],
    [-11.28, 11.85, 2.1, 1.46, -1.52],
    [8.8, 11.39, 3.25, 1.74, -0.68],
    [12.02, 9.25, 2.28, 1.44, -1.44],
    [15.69, 3.95, 2.95, 2.35, -1.03],
    [-15.43, -3.0, 2.87, 1.84, -0.74],
    [-13.62, 27.7, 2.5, 2.62, -1.18],
    [-10.95, 23.16, 3.95, 2.3, -0.42],
    [8.65, 24.0, 2.83, 2.4, -0.77],
    [-44.2, 12.5, 4.3, 2.3, -0.62],
    [-37.85, 9.96, 2.76, 2.74, -1.25],
    [43.3, 12.35, 3.66, 2.05, -0.75],
    [36.2, 9.7, 2.05, 2.16, -0.88],
    [-8.07, -42.3, 2.35, 2.27, -0.5],
    [8.55, -40.5, 2.86, 2.14, -0.74],
    [30.68, 24.75, 3.08, 2.0, -0.74],
    [16.3, 30.1, 2.3, 2.07, -0.64],
  ])
    fin(m, x, z, rx, rz, -12.7, peak, 'cliff flute');
  // The middle distance includes landing ledges and outcroppings. Leave clear sky around the race.
  const outcrops = [
    [-23, 38, 8, 7, 4.4],
    [-14, 13, 4.8, 3.5, -2.0],
    [24, 14, 7, 4, 2.6],
    [29, -19, 5, 4, 1.1],
    [-29, -12, 5, 5, 1.5],
    [-18, -33, 6, 5, -1.3],
    [13, -33, 4, 6, -1.9],
    [61, -11, 9, 10, 7],
    [60, 14, 7, 4, 4.3],
    [47, 20, 5, 4, 1],
    [-30, 55, 10, 6, 2.2],
    [14, 58, 7, 6, -1],
    [-4, -72, 8, 5, 5.3],
    [-43, -42, 9, 7, 5.3],
    [41, -43, 12, 8, 7.5],
    // Monument-like pillars around the perimeter shape the canyon skyline.
    [-87, 30, 24, 17, 16],
    [-82, 15, 9, 11, 24],
    [-78, -10, 11, 19, 9],
    [-83, -49, 21, 17, 22],
    [-68, -55, 11, 10, 23],
    [-60, -67, 19, 11, 14],
    [-55, -69, 8, 12, 25],
    [-28, -90, 28, 18, 16],
    [-31, -90, 9, 10, 29],
    [-10, -99, 17, 9, 15],
    [20, -88, 18, 12, 11],
    [36, -82, 14, 16, 21],
    [52, -79, 8, 7, 29],
    [72, -57, 25, 16, 23],
    [80, -30, 18, 13, 16],
    [78, -25, 9, 9, 24],
    [84, 10, 16, 23, 13],
    [90, 28, 12, 12, 20],
    [73, 60, 25, 14, 17],
    [38, 75, 21, 11, 10],
    [-54, 76, 25, 15, 12],
  ];
  const mappedLedges = outcrops.map(([x, z, rx, rz, h]) => ({
    poly: butte(m, x, z, rx, rz, h, 'outer ledge'),
    color: '#906d57',
  }));
  const pillars = [
    [-68, -43, 5.5, 4.2, 16],
    [-74, -42, 4.8, 3.4, 23],
    [-48, -70, 4.3, 4.9, 24],
    [-39, -81, 4.5, 3.4, 23],
    [-20, -82, 4.2, 3, 14],
    [23, -77, 4.1, 4, 16],
    [30, -76, 3.3, 3.5, 12],
    [59, -61, 7, 4.8, 27],
    [60, -46, 4.4, 3.9, 17],
    [66, -34, 4.8, 4.2, 18],
    [75, 21, 6.3, 4.2, 18],
    [-67, 28, 5, 3.95, 15],
  ];
  for (const [x, z, rx, rz, peak] of pillars)
    fin(m, x, z, rx, rz, sandHeight(x, z) - 1, peak, 'rock spire');
  // The distant skyline is scenery beyond the boundary. Any buttress that
  // reaches a playable corner still carries the complete physical profile.
  for (let i = 0; i < 31; i++) {
    const a = (i * 2 * Math.PI) / 31,
      r = 137 + m.random() * 23,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const rx = 11 + m.random() * 19,
      rz = 9 + m.random() * 13,
      h = 8 + m.random() * 20;
    const reachable = Math.abs(x) - rx * 1.4 < 106 && z + rz * 1.4 > -109 && z - rz * 1.4 < 96;
    const poly = butte(m, x, z, rx, rz, h, reachable ? 'outer ledge' : null);
    if (reachable) mappedLedges.push({ poly, color: '#906d57' });
  }
  // Sandstone debris and wind-swept seams in the dry riverbed.
  for (let i = 0; i < 142; i++) {
    const x = (m.random() - 0.5) * 158,
      z = (m.random() - 0.5) * 147,
      r = 0.25 + m.random() ** 2 * 1.6;
    rock(m, x, z, r, 0.25 + r * 0.65, sandHeight(x, z), '#be7959', 'rock');
  }
  for (let i = 0; i < 490; i++) {
    const x = (m.random() - 0.5) * 146,
      z = (m.random() - 0.5) * 138,
      w = 0.4 + m.random() * 1.9,
      d = 0.025 + m.random() * 0.09;
    const poly = rect(x, z, w, d, 0.24 + Math.sin(z * 0.15) * 0.3);
    const tri = poly.map(([a, b]) => [a, sandHeight(a, b) + 0.025, b]);
    m.triangle(tri[0], tri[2], tri[1], '#c48760');
    m.triangle(tri[0], tri[3], tri[2], '#c48760');
  }
  return [...mappedLedges, ...zones];
}
import { ellipse, plane3, rect } from './scenery-mesh.js';

const sandstone = [
  '#a65343',
  '#c06a51',
  '#cb7958',
  '#ac5a4b',
  '#db8562',
  '#df9269',
  '#bc6c52',
  '#e8a577',
  '#efb888',
];
const meadow = '#e6ad80';
const STEP = 12,
  ORIGIN = -132;
const bedHeight = (x, z) =>
  -12.3 +
  1.0 * Math.sin(x * 0.073 + z * 0.047) +
  0.9 * Math.cos(z * 0.096 - x * 0.035) +
  0.4 * Math.cos(x * 0.15 + z * 0.17);
export function sandHeight(x, z) {
  const bx = ORIGIN + Math.floor((x - ORIGIN) / STEP) * STEP,
    bz = ORIGIN + Math.floor((z - ORIGIN) / STEP) * STEP;
  const u = (x - bx) / STEP,
    v = (z - bz) / STEP,
    a = bedHeight(bx, bz),
    b = bedHeight(bx + STEP, bz),
    c = bedHeight(bx + STEP, bz + STEP),
    d = bedHeight(bx, bz + STEP);
  return u > v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v;
}

function randomOutline(m, x, z, rx, rz) {
  return [
    [-0.96, -0.57],
    [-0.58, -0.93],
    [0.35, -1],
    [0.85, -0.78],
    [1, -0.2],
    [0.92, 0.52],
    [0.53, 0.9],
    [-0.24, 1],
    [-0.83, 0.73],
    [-1, 0.21],
  ].map(([a, b]) => [
    x + rx * (a + (m.random() - 0.5) * 0.065),
    z + rz * (b + (m.random() - 0.5) * 0.065),
  ]);
}
function mesa(m, poly, low, high, cap, tag, contrast = 1) {
  const cx = poly.reduce((v, p) => v + p[0], 0) / poly.length,
    cz = poly.reduce((v, p) => v + p[1], 0) / poly.length;
  const levels = [0, 0.1, 0.25, 0.31, 0.47, 0.54, 0.73, 0.8, 0.93, 1];
  const shape = [1.25, 1.19, 1.14, 1.15, 1.085, 1.115, 1.04, 1.06, 0.99, 1];
  for (let i = 0; i < levels.length - 1; i++) {
    const c = sandstone[i];
    m.loft(
      poly,
      cx,
      cz,
      low + (high - low) * levels[i],
      low + (high - low) * levels[i + 1],
      shape[i],
      shape[i + 1],
      c,
      tag,
      i === levels.length - 2 ? cap : c,
      0.14 * contrast
    );
  }
}
// Bedding planes weather at different rates. Alternating profiles create broad
// mesas, narrow fins, sloping shoulders and overhanging hoodoos in one canyon.
const ridgeProfiles = [
  [
    [1.16, 0.85, 0.78, 0.73, 0.745, 0.7, 0.66, 0.68, 0.61],
    [0, 0.25, 0.31, 0.6, 0.66, 0.77, 0.89, 0.94, 1],
  ],
  [
    [1.1, 0.93, 0.9, 0.64, 0.65, 0.63, 0.55, 0.55, 0.48],
    [0, 0.14, 0.31, 0.41, 0.71, 0.74, 0.82, 0.95, 1],
  ],
  [
    [1.13, 0.75, 0.58, 0.5, 0.44, 0.5, 0.38, 0.47, 0.43],
    [0, 0.18, 0.28, 0.49, 0.61, 0.69, 0.81, 0.9, 1],
  ],
  [
    [1.13, 0.99, 0.78, 0.79, 0.59, 0.61, 0.57, 0.47, 0.46],
    [0, 0.18, 0.33, 0.43, 0.64, 0.72, 0.84, 0.91, 1],
  ],
  [
    [1.18, 0.86, 0.75, 0.63, 0.56, 0.49, 0.38, 0.24, 0.13],
    [0, 0.18, 0.34, 0.46, 0.63, 0.73, 0.84, 0.94, 1],
  ],
];
function butte(m, x, z, rx, rz, top, tag) {
  const foot = sandHeight(x, z) - 1.8,
    h = top - foot,
    p = randomOutline(m, x, z, rx, rz);
  const index = Math.abs(Math.round(x * 0.83 + z * 1.87)) % ridgeProfiles.length;
  const [scales, levels] = ridgeProfiles[index];
  const pivotX = x + (m.random() - 0.5) * rx * 0.68,
    pivotZ = z + (m.random() - 0.5) * rz * 0.64;
  const color = ['#a85d48', '#c57654', '#b86750', '#c98160', '#aa614d', '#d99772', '#c18062', '#e2a980'];
  for (let i = 0; i < levels.length - 1; i++) {
    m.loft(
      p,
      pivotX,
      pivotZ,
      foot + h * levels[i],
      foot + h * levels[i + 1],
      scales[i],
      scales[i + 1],
      color[i],
      tag,
      '#e4ad80',
      0.24
    );
  }
}
// Rain-cut sandstone fins break up exposed cliff faces with fluted, tapering ribs.
function fin(m, x, z, rx, rz, base, peak, tag) {
  const p = [
    [x - rx, z - rz * 0.2],
    [x - rx * 0.36, z - rz],
    [x + rx * 0.56, z - rz * 0.72],
    [x + rx, z + rz * 0.14],
    [x + rx * 0.34, z + rz],
    [x - rx * 0.55, z + rz * 0.73],
  ];
  const cx = x + rx * 0.3,
    cz = z - rz * 0.23,
    h = peak - base;
  for (const [a, b, ra, rb, col] of [
    [0, 0.28, 1.18, 0.78, '#b66950'],
    [0.28, 0.65, 0.78, 0.57, '#c67b58'],
    [0.65, 0.73, 0.57, 0.58, '#b46c52'],
    [0.73, 0.92, 0.58, 0.42, '#ce8966'],
    [0.92, 1, 0.42, 0.3, '#db9b73'],
  ]) {
    m.loft(p, cx, cz, base + h * a, base + h * b, ra, rb, col, tag, '#deaa7b', 0.22);
  }
}
export function rock(m, x, z, r, h, y = 0, color = '#b86e52', tag = 'rock') {
  const p = randomOutline(m, x, z, r, r * (0.63 + m.random() * 0.36));
  m.loft(p, x, z, y - 0.05, y + h * 0.49, 0.91, 1, color, tag, color, 0.23);
  m.loft(p, x, z, y + h * 0.49, y + h, 0.999, 0.57, color, tag, '#e0a07b', 0.23);
}
export function plant(m, x, z, size = 1, y = 0, purple = true) {
  const crown = purple
    ? ['#704c66', '#935d80', '#ae7593', '#d49aac']
    : ['#647868', '#7e8b71', '#9ba481', '#a5a785'];
  const n = 7 + Math.floor(m.random() * 4);
  for (let i = 0; i < n; i++) {
    const angle = ((i + m.random() * 0.45) * 2 * Math.PI) / n;
    const dx = Math.cos(angle),
      dz = Math.sin(angle),
      r = size * (0.21 + m.random() * 0.41),
      h = size * (0.4 + m.random() * 0.63),
      w = size * (0.072 + m.random() * 0.1);
    const left = [x - dz * w, y + 0.08, z + dx * w],
      right = [x + dz * w, y + 0.08, z - dx * w];
    const mid = [x + dx * r * 0.53, y + h * 0.4, z + dz * r * 0.53],
      tip = [x + dx * r, y + h, z + dz * r];
    m.triangle(left, mid, tip, crown[i % 3]);
    m.triangle(mid, right, tip, crown[(i + 1) % 4]);
    m.triangle(left, right, mid, crown[0]);
  }
  if (purple && size > 0.88) {
    const a = [x, y, z],
      b = [x + 0.08 * size, y + 1.42 * size, z - 0.1 * size];
    m.rod(a, b, size * 0.033, '#78645e', null, 4);
    for (let i = 0; i < 4; i++) {
      const hi = y + size * (1.02 + i * 0.11),
        d = (i % 2 ? 1 : -1) * size * 0.115;
      m.cone(
        x + d,
        z - 0.08 * size,
        0.095 * size,
        0.022 * size,
        hi,
        hi + 0.15 * size,
        '#c2829e',
        null,
        5
      );
    }
  }
}
export function landscape(m) {
  const zones = [
    {
      key: 'camp',
      poly: [
        [-14, 29],
        [-10, 23],
        [-2, 22],
        [7, 23],
        [14, 30],
        [14, 40],
        [9, 48],
        [-1, 51],
        [-11, 48],
        [-15, 40],
      ],
      color: '#d4a07a',
    },
    {
      key: 'dome',
      poly: [
        [-17, -7],
        [-12, -16],
        [-3, -19],
        [7, -18],
        [15, -13],
        [17, -5],
        [16, 4],
        [11, 10],
        [2, 13],
        [-8, 12],
        [-15, 6],
      ],
      color: '#d3ae82',
    },
    {
      key: 'wind',
      poly: [
        [-55, -4],
        [-51, -11],
        [-44, -14],
        [-36, -11],
        [-32, -4],
        [-32, 3],
        [-37, 9],
        [-46, 12],
        [-52, 9],
        [-55, 4],
      ],
      color: '#bd8d72',
    },
    {
      key: 'water',
      poly: [
        [32, -7],
        [36, -13],
        [45, -15],
        [52, -12],
        [55, -5],
        [55, 2],
        [50, 9],
        [42, 12],
        [35, 9],
        [32, 3],
      ],
      color: '#d6a782',
    },
    {
      key: 'stars',
      poly: [
        [-13, -51],
        [-11, -58],
        [-4, -63],
        [5, -63],
        [12, -59],
        [15, -51],
        [12, -43],
        [7, -39],
        [-2, -39],
        [-9, -42],
      ],
      color: '#c7977e',
    },
    {
      key: 'mirrors',
      poly: [
        [15, 33],
        [19, 27],
        [29, 25],
        [39, 26],
        [45, 31],
        [45, 39],
        [40, 45],
        [32, 47],
        [21, 45],
        [16, 40],
      ],
      color: '#dcb78d',
    },
  ];
  // Triangulated ground shares its exact piecewise-linear surface with the walking solver.
  for (let x = ORIGIN; x < 132; x += STEP)
    for (let z = ORIGIN; z < 132; z += STEP) {
      const v = [
        [x, z],
        [x + STEP, z],
        [x + STEP, z + STEP],
        [x, z + STEP],
      ].map(([a, b]) => [a, bedHeight(a, b), b]);
      for (const k of [
        [0, 2, 1],
        [0, 3, 2],
      ]) {
        const tri = k.map((i) => v[i]);
        m.triangle(...tri, '#d99569', 0.92 + m.random() * 0.085);
        m.solid(
          tri.map((p) => [p[0], p[2]]),
          -24,
          plane3(...tri),
          'canyon sand'
        );
      }
    }
  for (const zone of zones)
    mesa(m, zone.poly, -13.8, 0, zone.key === 'dome' ? '#dfac7d' : meadow, 'plateau');
  for (const [x, z, rx, rz, peak] of [
    [-8.8, 12.8, 4.3, 2.4, -0.55],
    [-11.28, 11.85, 2.1, 1.46, -1.52],
    [8.8, 11.39, 3.25, 1.74, -0.68],
    [12.02, 9.25, 2.28, 1.44, -1.44],
    [15.69, 3.95, 2.95, 2.35, -1.03],
    [-15.43, -3.0, 2.87, 1.84, -0.74],
    [-13.62, 27.7, 2.5, 2.62, -1.18],
    [-10.95, 23.16, 3.95, 2.3, -0.42],
    [8.65, 24.0, 2.83, 2.4, -0.77],
    [-44.2, 12.5, 4.3, 2.3, -0.62],
    [-37.85, 9.96, 2.76, 2.74, -1.25],
    [43.3, 12.35, 3.66, 2.05, -0.75],
    [36.2, 9.7, 2.05, 2.16, -0.88],
    [-8.07, -42.3, 2.35, 2.27, -0.5],
    [8.55, -40.5, 2.86, 2.14, -0.74],
    [30.68, 24.75, 3.08, 2.0, -0.74],
    [16.3, 30.1, 2.3, 2.07, -0.64],
  ])
    fin(m, x, z, rx, rz, -12.7, peak, 'cliff flute');
  // The middle distance includes landing ledges and outcroppings. Leave clear sky around the race.
  const outcrops = [
    [-23, 38, 8, 7, 4.4],
    [-14, 13, 4.8, 3.5, -2.0],
    [24, 14, 7, 4, 2.6],
    [29, -19, 5, 4, 1.1],
    [-29, -12, 5, 5, 1.5],
    [-18, -33, 6, 5, -1.3],
    [13, -33, 4, 6, -1.9],
    [61, -11, 9, 10, 7],
    [60, 14, 7, 4, 4.3],
    [47, 20, 5, 4, 1],
    [-30, 55, 10, 6, 2.2],
    [14, 58, 7, 6, -1],
    [-4, -72, 8, 5, 5.3],
    [-43, -42, 9, 7, 5.3],
    [41, -43, 12, 8, 7.5],
    // Monument-like pillars around the perimeter shape the canyon skyline.
    [-87, 30, 24, 17, 16],
    [-82, 15, 9, 11, 24],
    [-78, -10, 11, 19, 9],
    [-83, -49, 21, 17, 22],
    [-68, -55, 11, 10, 23],
    [-60, -67, 19, 11, 14],
    [-55, -69, 8, 12, 25],
    [-28, -90, 28, 18, 16],
    [-31, -90, 9, 10, 29],
    [-10, -99, 17, 9, 15],
    [20, -88, 18, 12, 11],
    [36, -82, 14, 16, 21],
    [52, -79, 8, 7, 29],
    [72, -57, 25, 16, 23],
    [80, -30, 18, 13, 16],
    [78, -25, 9, 9, 24],
    [84, 10, 16, 23, 13],
    [90, 28, 12, 12, 20],
    [73, 60, 25, 14, 17],
    [38, 75, 21, 11, 10],
    [-54, 76, 25, 15, 12],
  ];
  for (const [x, z, rx, rz, h] of outcrops) butte(m, x, z, rx, rz, h, 'outer ledge');
  const pillars = [
    [-68, -43, 5.5, 4.2, 16],
    [-74, -42, 4.8, 3.4, 23],
    [-48, -70, 4.3, 4.9, 24],
    [-39, -81, 4.5, 3.4, 23],
    [-20, -82, 4.2, 3, 14],
    [23, -77, 4.1, 4, 16],
    [30, -76, 3.3, 3.5, 12],
    [59, -61, 7, 4.8, 27],
    [60, -46, 4.4, 3.9, 17],
    [66, -34, 4.8, 4.2, 18],
    [75, 21, 6.3, 4.2, 18],
    [-67, 28, 5, 3.95, 15],
  ];
  for (const [x, z, rx, rz, peak] of pillars)
    fin(m, x, z, rx, rz, sandHeight(x, z) - 1, peak, 'rock spire');
  // The distant skyline is scenery beyond the boundary. Any buttress that
  // reaches a playable corner still carries the complete physical profile.
  for (let i = 0; i < 31; i++) {
    const a = (i * 2 * Math.PI) / 31,
      r = 137 + m.random() * 23,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const rx = 11 + m.random() * 19,
      rz = 9 + m.random() * 13,
      h = 8 + m.random() * 20;
    const reachable = Math.abs(x) - rx * 1.4 < 106 && z + rz * 1.4 > -109 && z - rz * 1.4 < 96;
    butte(m, x, z, rx, rz, h, reachable ? 'outer ledge' : null);
  }
  // Sandstone debris and wind-swept seams in the dry riverbed.
  for (let i = 0; i < 142; i++) {
    const x = (m.random() - 0.5) * 158,
      z = (m.random() - 0.5) * 147,
      r = 0.25 + m.random() ** 2 * 1.6;
    rock(m, x, z, r, 0.25 + r * 0.65, sandHeight(x, z), '#be7959', 'rock');
  }
  for (let i = 0; i < 490; i++) {
    const x = (m.random() - 0.5) * 146,
      z = (m.random() - 0.5) * 138,
      w = 0.4 + m.random() * 1.9,
      d = 0.025 + m.random() * 0.09;
    const poly = rect(x, z, w, d, 0.24 + Math.sin(z * 0.15) * 0.3);
    const tri = poly.map(([a, b]) => [a, sandHeight(a, b) + 0.025, b]);
    m.triangle(tri[0], tri[2], tri[1], '#c48760');
    m.triangle(tri[0], tri[3], tri[2], '#c48760');
  }
  return zones;
}
