import { alongPlane, ellipse, rect } from './scenery-mesh.js';
import { plant, rock } from './scenery-land.js';

const PI = Math.PI;
const stone = '#e3d3b0',
  light = '#f1e3c0',
  lintel = '#cfb797',
  shade = '#b19171',
  pale = '#f0e5ca',
  teal = '#4b9990',
  darkTeal = '#37706a',
  bronze = '#a16b45',
  gold = '#d3a160',
  wood = '#80523d',
  ink = '#455858';

function axisBox(m, x, z, w, d, bottom, top, color, tag, angle = 0, cap = color) {
  m.prism(rect(x, z, w, d, angle), bottom, top, color, tag, cap);
}
// A smooth-looking vault is a row of narrow voussoirs. Each soffit uses the same
// linear height field in the mesh and in collision, including at the keystone.
export function arcade(m, x, z, gap, depth, base, spring, rise, crest, angle = 0, openingOnly = false) {
  const tx = Math.cos(angle),
    tz = Math.sin(angle),
    r = gap / 2,
    n = 14,
    wall = 0.76;
  for (let i = 0; i < n; i++) {
    const a = -r * Math.cos((PI * i) / n),
      b = -r * Math.cos((PI * (i + 1)) / n);
    const ya = spring + rise * Math.sin((PI * i) / n),
      yb = spring + rise * Math.sin((PI * (i + 1)) / n);
    const low = alongPlane(x + a * tx, z + a * tz, tx, tz, ya, (yb - ya) / (b - a)),
      dx = (a + b) / 2;
    const c = i === 6 || i === 7 ? light : i % 4 === 1 ? lintel : stone;
    axisBox(m, x + tx * dx, z + tz * dx, b - a, depth, low, crest, stone, 'arch', angle);
    // Projecting archivolt on each face draws the opening even in the shade.
    for (const side of [-1, 1]) {
      const nudge = side * (depth / 2 + 0.038),
        offset = 0.3;
      const hi = alongPlane(x + a * tx, z + a * tz, tx, tz, ya + offset, (yb - ya) / (b - a));
      axisBox(
        m,
        x + tx * dx - tz * nudge,
        z + tz * dx + tx * nudge,
        b - a - 0.008,
        0.1,
        low,
        hi,
        c,
        'arch trim',
        angle
      );
    }
  }
  for (const side of [-1, 1]) {
    const px = x + tx * (r + wall / 2) * side,
      pz = z + tz * (r + wall / 2) * side;
    axisBox(m, px, pz, wall, depth, base, crest, stone, 'pier', angle);
    if (!openingOnly) {
      axisBox(m, px, pz, wall + 0.35, depth + 0.34, base, base + 0.4, lintel, 'pier foot', angle);
      axisBox(
        m,
        px,
        pz,
        wall + 0.24,
        depth + 0.22,
        spring - 0.16,
        spring + 0.12,
        light,
        'capital',
        angle
      );
    }
  }
  if (!openingOnly)
    axisBox(
      m,
      x,
      z,
      gap + 2 * wall + 0.35,
      depth + 0.24,
      crest,
      crest + 0.24,
      light,
      'arch lintel',
      angle
    );
}
function column(m, x, z, r, base, height, fluted = false) {
  const n = fluted ? 10 : 8;
  m.cylinder(x, z, r * 1.3, base, base + 0.27, lintel, 'column base', n);
  m.cone(x, z, r * 1.18, r * 0.84, base + 0.27, base + 0.52, light, 'column base', n);
  m.cone(x, z, r * 0.84, r * 0.73, base + 0.52, base + height - 0.52, stone, 'column', n);
  m.cone(x, z, r * 0.78, r * 1.28, base + height - 0.57, base + height - 0.23, lintel, 'capital', n);
  m.cylinder(x, z, r * 1.28, base + height - 0.23, base + height, light, 'capital', n);
}
function terrace(m, x, z, r, y, n = 12) {
  // Each visible riser is a genuine step; a side approach cannot climb the plinth.
  m.cylinder(x, z, r, 0, y * 0.34, lintel, 'stairs', n);
  m.cylinder(x, z, r - 0.35, y * 0.34, y * 0.68, stone, 'stairs', n);
  m.cylinder(x, z, r - 0.71, y * 0.68, y, pale, 'stairs', n);
}
function finial(m, x, z, y, s = 1) {
  m.cone(x, z, 0.45 * s, 0.28 * s, y, y + 0.34 * s, gold, 'spire', 8);
  m.cone(x, z, 0.3 * s, 0.46 * s, y + 0.34 * s, y + 0.72 * s, bronze, 'spire', 8);
  m.cone(x, z, 0.46 * s, 0.19 * s, y + 0.72 * s, y + 1.11 * s, gold, 'spire', 8);
  m.cone(x, z, 0.19 * s, 0.022 * s, y + 1.08 * s, y + 2.43 * s, gold, 'spire', 8);
}
// The four-to-seven courses form a faceted hemisphere. Fine copper meridians
// follow its surface from drum to lantern and read as curved ribs in silhouette.
function dome(m, x, z, y, r, h, white = false, n = 16) {
  const bands = white ? 7 : 5,
    colors = white
      ? ['#e1e3d2', '#f2efde', '#eae6d3', '#e5ead5']
      : ['#458d86', '#539f93', '#71b0a1', '#66a494'];
  const radial = (t) => Math.max(0.042, Math.cos((t * PI) / 2));
  const elev = (t) => y + h * Math.sin((t * PI) / 2);
  for (let j = 0; j < bands; j++) {
    const a = j / bands,
      b = (j + 1) / bands,
      ra = r * radial(a),
      rb = r * radial(b);
    m.cone(x, z, ra, rb, elev(a), elev(b), colors[j % colors.length], 'dome roof', n);
  }
  for (let i = 0; i < n; i += white ? 2 : 3) {
    const a = (i * 2 * PI) / n;
    for (let j = 0; j < bands; j++) {
      const p = (t) => [
        x + (r * radial(t) + 0.025) * Math.cos(a),
        elev(t) + 0.025,
        z + (r * radial(t) + 0.025) * Math.sin(a),
      ];
      m.rod(
        p(j / bands),
        p((j + 1) / bands),
        white ? 0.055 : 0.038,
        white ? '#ae885d' : '#ab9872',
        null,
        4
      );
    }
  }
  m.cylinder(x, z, r * 1.025, y - 0.12, y + 0.08, white ? gold : bronze, 'dome sill', n);
}
function meridianFrame(m, x, z, y, r, h) {
  // A graduated brass quadrant stands clear of the masonry dome. Its two
  // trunnions, tie rods and inward-facing tick marks make the mechanism legible.
  const dx = 0.89,
    dz = -0.456,
    nx = -dz,
    nz = dx;
  const point = (a, spread = 0, offset = 0) => [
    x + dx * Math.cos(a) * (r + spread) + nx * (0.48 * Math.sin(a) + offset),
    y + Math.sin(a) * (h + spread),
    z + dz * Math.cos(a) * (r + spread) + nz * (0.48 * Math.sin(a) + offset),
  ];
  for (const sign of [-1, 1]) {
    const bx = x + sign * dx * r,
      bz = z + sign * dz * r;
    m.cylinder(bx, bz, 0.37, y - 0.49, y - 0.19, stone, 'trunnion base', 8);
    m.cone(bx, bz, 0.29, 0.24, y - 0.22, y + 0.19, bronze, 'trunnion', 8);
    m.rod(
      [bx - nx * 0.33, y, bz - nz * 0.33],
      [bx + nx * 0.33, y, bz + nz * 0.33],
      0.18,
      gold,
      'trunnion',
      8
    );
  }
  for (let i = 0; i < 22; i++) {
    const a = (i * PI) / 22,
      b = ((i + 1) * PI) / 22;
    m.rod(point(a), point(b), 0.082, gold, 'brass meridian', 6);
    m.rod(point(a, -0.18, -0.11), point(b, -0.18, -0.11), 0.052, bronze, null, 5);
    m.rod(
      point(a, 0.02),
      point(a, i % 4 === 0 ? -0.31 : -0.16, -0.1),
      i % 4 === 0 ? 0.04 : 0.025,
      bronze,
      null,
      5
    );
  }
}
function lancet(m, x, z, face, r, y, w, h) {
  // Recesses are inlays on an already solid drum. Alternating headstones frame the glazing.
  const ux = -Math.sin(face),
    uz = Math.cos(face),
    vx = Math.cos(face),
    vz = Math.sin(face);
  const P = (a, b, pad) => [x + vx * (r + pad) + ux * a, y + b, z + vz * (r + pad) + uz * a];
  const ring = [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h * 0.64],
    [w * 0.38, h * 0.82],
    [0, h],
    [-w * 0.38, h * 0.82],
    [-w / 2, h * 0.64],
  ];
  for (let j = 1; j < ring.length - 1; j++)
    m.triangle(P(...ring[0], 0.025), P(...ring[j + 1], 0.025), P(...ring[j], 0.025), darkTeal);
  m.rod(P(-w * 0.51, 0, 0.052), P(w * 0.51, 0, 0.052), 0.055, light, null, 4);
  m.rod(P(0, 0, 0.052), P(0, h * 0.9, 0.052), 0.032, bronze, null, 4);
}
function tower(m, x, z, r, base, h, roof = true) {
  const n = 10,
    rot = PI / n;
  m.cylinder(x, z, r * 1.09, base, base + 0.43, lintel, 'tower base', n, r * 1.09, rot);
  m.cone(x, z, r, r * 0.86, base + 0.43, base + h * 0.62, stone, 'tower wall', n, stone, rot);
  m.cylinder(x, z, r * 0.9, base + h * 0.62, base + h * 0.65, light, 'tower sill', n, r * 0.9, rot);
  m.cylinder(x, z, r * 0.86, base + h * 0.65, base + h, stone, 'tower drum', n, r * 0.86, rot);
  for (let i = 0; i < 10; i++) {
    const a = (2 * PI * i) / 10;
    lancet(m, x, z, a, r * 0.86 * Math.cos(PI / n), base + h * 0.69, r * 0.48, h * 0.22);
  }
  m.cone(x, z, r * 0.92, r * 1.09, base + h - 0.19, base + h + 0.16, lintel, 'cornice', n);
  m.cylinder(x, z, r * 1.09, base + h + 0.16, base + h + 0.38, light, 'cornice', n);
  if (roof) {
    dome(m, x, z, base + h + 0.38, r, r * 1.12, false, 12);
    finial(m, x, z, base + h + 0.4 + r * 1.12, r * 0.46);
  }
}
export function armillary(m, x, z, y, r, withFoot = true) {
  if (withFoot) {
    m.cylinder(x, z, r * 0.84, y, y + 0.17, stone, 'instrument base', 10);
    m.cone(x, z, r * 0.55, r * 0.3, y + 0.17, y + 0.72, bronze, 'instrument stand', 8);
  }
  const center = [x, y + (withFoot ? 0.79 : 0) + r, z];
  m.hoop(center, [1, 0, 0], [0, 0.88, 0.475], r, 0.071 * r, gold, 'instrument rim', 24);
  m.hoop(center, [0.85, 0.38, 0.365], [-0.395, 0.91, -0.03], r * 0.8, 0.059 * r, bronze, null, 22);
  m.hoop(center, [0.64, 0, -0.77], [0.54, 0.71, 0.45], r * 1.04, 0.048 * r, teal, null, 24);
  m.rod(
    [x - r * 0.86, center[1] - r * 0.69, z],
    [x + r * 0.86, center[1] + r * 0.69, z],
    0.038 * r,
    gold,
    null,
    5
  );
  m.cone(x, z, r * 0.085, r * 0.25, center[1] - r * 0.24, center[1], gold, null, 8);
  m.cone(x, z, r * 0.25, r * 0.085, center[1], center[1] + r * 0.24, '#ddd098', null, 8);
}
function meridianDisc(m, x, z, r, y) {
  const ring = (rad, width, color) => {
    for (let i = 0; i < 36; i++) {
      const p = (j, rr) => [x + rr * Math.cos((j * PI) / 18), z + rr * Math.sin((j * PI) / 18)];
      m.flat([p(i, rad), p(i + 1, rad), p(i + 1, rad - width), p(i, rad - width)], y, color);
    }
  };
  ring(r, 0.075, bronze);
  ring(r * 0.85, 0.04, pale);
  for (let i = 0; i < 16; i++) {
    const a = (2 * PI * i) / 16;
    m.flat(
      rect(x + Math.cos(a) * r * 0.93, z + Math.sin(a) * r * 0.93, r * 0.09, 0.055, a),
      y + 0.004,
      bronze
    );
  }
}
export function centralCity(m) {
  const x = 5.5,
    z = -11.1,
    r = 4.65;
  terrace(m, x, z, 5.75, 1.72, 16);
  // The rotunda has a walkable colonnade around a recessed drum, a deep balcony
  // and fluted pillars rather than a painted-on row of windows.
  m.cylinder(x, z, r * 0.77, 1.72, 7.1, lintel, 'rotunda inner wall', 16);
  for (let i = 0; i < 16; i++) {
    const a = (i * 2 * PI) / 16,
      px = x + Math.cos(a) * r * 0.97,
      pz = z + Math.sin(a) * r * 0.97;
    column(m, px, pz, 0.33, 1.72, 4.17);
    lancet(m, x, z, a + PI / 16, r * 0.77 * Math.cos(PI / 16), 2.07, 0.87, 2.77);
  }
  m.cone(x, z, r * 1.01, r * 1.13, 5.89, 6.28, stone, 'rotunda gallery', 16);
  m.cylinder(x, z, r * 1.14, 6.28, 6.54, light, 'rotunda gallery', 16);
  m.cylinder(x, z, r * 1.05, 6.54, 7.12, stone, 'drum', 16);
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      px = x + r * 1.043 * Math.cos(a),
      pz = z + r * 1.043 * Math.sin(a);
    m.box(px, pz, 0.17, 0.18, 6.58, 6.97, i % 2 ? teal : bronze, null, a);
  }
  for (const i of [1, 3, 6, 9, 12, 15]) {
    const a = (i * PI) / 8,
      tx = -Math.sin(a),
      tz = Math.cos(a),
      px = x + Math.cos(a) * r * 1.065,
      pz = z + Math.sin(a) * r * 1.065;
    const q = (u, yy, dr = 0) => [px + tx * u + Math.cos(a) * dr, yy, pz + tz * u + Math.sin(a) * dr];
    m.rod(q(-0.38, 6.42, 0.03), q(0.38, 6.42, 0.03), 0.05, bronze, null, 6);
    const left = q(-0.32, 6.39),
      right = q(0.32, 6.39),
      l = q(-0.3, 5.24, 0.05),
      rr = q(0.3, 5.24, 0.05),
      tip = q(0, 4.93, 0.06);
    m.triangle(left, right, l, darkTeal);
    m.triangle(right, rr, l, teal);
    m.triangle(l, rr, tip, darkTeal);
    m.triangle(q(0, 5.94, 0.05), q(0.12, 5.73, 0.07), q(0, 5.51, 0.09), gold);
    m.triangle(q(0, 5.94, 0.05), q(0, 5.51, 0.09), q(-0.12, 5.73, 0.07), gold);
  }
  m.cylinder(x, z, r * 1.085, 7.12, 7.35, gold, 'azimuth ring', 16);
  m.cylinder(x, z, r * 1.08, 7.35, 7.67, light, 'dome base', 16);
  dome(m, x, z, 7.67, r * 1.04, 4.52, true, 24);
  meridianFrame(m, x, z, 7.7, r * 1.2, 5.21);
  m.cylinder(x, z, 0.77, 12.13, 12.53, teal, 'lantern', 10);
  m.cone(x, z, 0.68, 0.46, 12.53, 13.32, light, 'lantern', 8);
  m.cylinder(x, z, 0.73, 13.32, 13.49, gold, 'lantern', 8);
  armillary(m, x, z, 13.44, 0.87, false);
  finial(m, x, z, 15.02, 0.82);
  // Satellite towers set distinct silhouettes on either side of the main dome.
  tower(m, 11.85, -9.15, 1.14, 0, 5.9);
  tower(m, -4.45, -14.45, 1.02, 0, 6.05);
  tower(m, 11.35, -15.0, 1.32, 0, 8.8);
  // South facade and smaller adjoining roofs.
  arcade(m, 4.8, -4.7, 3.6, 1.1, 0, 2.42, 1.77, 4.79);
  m.box(7.75, -4.8, 1.85, 1.8, 0, 4.78, stone, 'gallery wall');
  m.box(7.75, -4.8, 2.12, 2.02, 4.78, 5.02, light, 'roof');
  arcade(m, -7.85, -9.2, 3.4, 1.04, 0, 2.19, 1.56, 4.3, -0.23);
  tower(m, -10.6, -11.5, 1.45, 0, 5.75);
  m.box(-11.88, -10.82, 2.51, 2.1, 0, 3.2, lintel, 'annex', 0.18);
  m.box(-11.88, -10.82, 2.78, 2.32, 3.2, 3.46, light, 'annex roof', 0.18);
  arcade(m, -10.9, 3.7, 2.65, 0.84, 0, 1.94, 1.39, 3.88, 0.31);
  tower(m, -13.35, 3.15, 0.87, 0, 4.32);
  // Paved plaza and the original survey disc in front of the entry console.
  paving(m, 0, 1.8, 7.5, 7.1, 0);
  meridianDisc(m, 0, -2.8, 1.39, 0.024);
  m.cylinder(0, -4.47, 0.64, 0, 0.32, lintel, 'console base', 8);
  m.cone(0, -4.47, 0.48, 0.35, 0.32, 1.1, stone, 'console', 8);
  m.cone(0, -4.47, 0.46, 0.66, 1.1, 1.25, bronze, 'console', 8);
  m.cylinder(0, -4.47, 0.6, 1.25, 1.31, teal, 'console', 8);
}
export function paving(m, x, z, w, d, y, angle = 0) {
  const n = Math.ceil(w / 1.45),
    k = Math.ceil(d / 1.12),
    c = Math.cos(angle),
    s = Math.sin(angle);
  const colors = ['#dcaf83', '#e7bd91', '#e5b88b', '#e0b489', '#ebc398'];
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const dx = -w / 2 + ((i + 0.5) * w) / n,
        dz = -d / 2 + ((j + 0.5) * d) / k;
      m.flat(
        rect(x + c * dx - s * dz, z + s * dx + c * dz, w / n - 0.038, d / k - 0.038, angle),
        y + 0.014,
        colors[Math.floor(m.random() * colors.length)]
      );
    }
}
export function bridge(m, { from, to, width }) {
  const [x1, z1] = from,
    [x2, z2] = to,
    dx = x2 - x1,
    dz = z2 - z1,
    len = Math.hypot(dx, dz),
    tx = dx / len,
    tz = dz / len,
    px = -tz,
    pz = tx,
    x = (x1 + x2) / 2,
    z = (z1 + z2) / 2,
    angle = Math.atan2(dz, dx);
  axisBox(m, x, z, len, width, -0.72, 0, stone, 'bridge deck', angle, light);
  // A masonry viaduct with actual open vaults below the deck.
  const spans = Math.max(2, Math.round(len / 5.6)),
    size = len / spans;
  for (let i = 0; i < spans; i++) {
    const t = (i + 0.5) * size;
    arcade(
      m,
      x1 + tx * t,
      z1 + tz * t,
      size - 0.86,
      width - 0.59,
      -16.0,
      -5.6,
      3.74,
      -0.72,
      angle,
      true
    );
  }
  paving(m, x, z, len - 0.07, width - 0.17, 0, angle);
  for (const side of [-1, 1]) {
    const ex = x + px * side * (width / 2 - 0.16),
      ez = z + pz * side * (width / 2 - 0.16);
    axisBox(m, ex, ez, len - 0.54, 0.31, 0, 0.53, lintel, 'bridge railing', angle);
    axisBox(m, ex, ez, len - 0.49, 0.39, 0.53, 0.68, light, 'bridge railing', angle);
    for (let i = 0; i <= spans; i++) {
      const u = 0.41 + ((len - 0.82) * i) / spans,
        ax = x1 + tx * u + px * side * (width / 2 - 0.15),
        az = z1 + tz * u + pz * side * (width / 2 - 0.15);
      axisBox(m, ax, az, 0.45, 0.46, 0, 0.9, stone, 'bridge post', angle);
      axisBox(m, ax, az, 0.51, 0.51, 0.9, 1.02, light, 'bridge post', angle);
      if (i === 0 || i === spans) m.cone(ax, az, 0.16, 0.11, 1.02, 1.17, gold, 'bridge cap', 6);
    }
  }
}
function pennant(m, x, z, h, angle = 0, cloth = teal) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  m.cylinder(x, z, 0.18, 0, 0.33, lintel, 'flag foot', 6);
  m.cylinder(x, z, 0.06, 0.25, h + 0.22, bronze, 'flag pole', 6);
  const p = (a, y, b = 0) => [x + c * a - s * b, y, z + s * a + c * b];
  m.rod(p(-0.23, h), p(1.16, h), 0.048, gold, 'flag rail', 5);
  const a = p(0.03, h - 0.04),
    b = p(1.08, h - 0.05),
    c1 = p(1.04, h - 1.65, 0.1),
    d = p(0.55, h - 2.02, 0.11),
    e = p(0.045, h - 1.73, 0.055);
  m.triangle(a, b, e, cloth);
  m.triangle(b, c1, e, cloth);
  m.triangle(c1, d, e, cloth);
  for (const side of [-0.015, 0.015]) {
    const u = p(0.56, h - 0.42, side + 0.019),
      v = p(0.76, h - 0.71, side + 0.043),
      w = p(0.56, h - 1.0, side + 0.06),
      v2 = p(0.36, h - 0.71, side + 0.032);
    m.triangle(u, v, v2, '#d8b888');
    m.triangle(v, w, v2, '#d8b888');
  }
}
export function districts(m) {
  // The wind vane and wind towers.
  terrace(m, -43, -3.13, 1.18, 0.48, 10);
  m.cone(-43, -3.13, 0.52, 0.28, 0.47, 2.05, bronze, 'wind vane', 8);
  m.hoop([-43, 2.37, -3.13], [1, 0, 0], [0, 0.54, 0.84], 0.78, 0.053, gold, null);
  m.rod([-44.09, 2.44, -3.13], [-41.88, 2.44, -3.13], 0.1, teal, 'wind vane');
  const tip = [-42.14, 2.45, -3.13];
  m.triangle(tip, [-42.72, 2.83, -3.13], [-42.72, 2.12, -3.13], gold);
  tower(m, -47.1, -7.65, 1.43, 0, 7.85);
  tower(m, -50.3, -5.3, 0.92, 0, 4.42);
  arcade(m, -43.15, -7.45, 3.4, 1.3, 0, 2.94, 1.8, 5.1);
  for (const [x, z, h] of [
    [-41.5, 4.85, 4.35],
    [-48, 2.4, 3.38],
  ])
    pennant(m, x, z, h, -0.34);
  meridianDisc(m, -43, -1.2, 2.35, 0.02);
  // The clepsydra is recognisable from its twin copper bowls and suspended arm.
  const wx = 43,
    wz = -6.13;
  terrace(m, wx, wz, 1.02, 0.52, 10);
  m.cone(wx, wz, 0.3, 0.56, 0.52, 0.87, bronze, 'water clock', 10);
  m.cone(wx, wz, 0.56, 0.92, 0.87, 1.18, teal, 'water basin', 12, '#86c4ba');
  for (const side of [-1, 1]) {
    const xx = wx + side * 0.69;
    m.rod([xx, 0.65, wz - 0.14], [xx, 2.65, wz - 0.14], 0.079, gold, 'water-clock pillar');
  }
  m.rod([wx - 0.76, 2.63, wz - 0.14], [wx + 0.76, 2.63, wz - 0.14], 0.085, gold, 'water-clock crown');
  m.cone(wx, wz, 0.13, 0.53, 1.93, 2.39, bronze, 'water bowl', 10, '#90c4b9');
  m.rod([wx, 1.2, wz], [wx, 1.94, wz], 0.026, '#91d4cb', null);
  for (let i = 0; i < 3; i++) arcade(m, 41.4 + i * 3.37, -10.3, 2.66, 0.94, 0, 2.34, 1.52, 4.14);
  tower(m, 51.6, -9.5, 1.6, 0, 7.25);
  tower(m, 38.3, -9.1, 1.08, 0, 4.85);
  m.box(48.6, -11.75, 5.22, 1.89, 0, 3.12, lintel, 'cistern wall');
  m.box(48.6, -11.75, 5.49, 2.1, 3.12, 3.44, light, 'cistern roof');
  // Northern calculation garden with an open split colonnade and a sky-sphere.
  armillary(m, 1, -53.0, 0, 1.02);
  tower(m, 7.95, -57.3, 1.65, 0, 8.45);
  tower(m, -5.8, -57.6, 1.32, 0, 6.25);
  arcade(m, 1.1, -58.9, 4.96, 1.16, 0, 2.75, 2.03, 5.27);
  for (const [x, z, h] of [
    [-7.2, -54.4, 3.25],
    [7.8, -50.5, 4.6],
    [-8.5, -46, 2.6],
  ])
    column(m, x, z, 0.39, 0, h, true);
  meridianDisc(m, 1, -51.8, 2.65, 0.017);
}

function awning(m, x, z, w, d, h, angle, canvas) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const point = (u, v) => [x + c * u - s * v, z + s * u + c * v];
  const post = (u, v, height) => {
    const [px, pz] = point(u, v);
    m.cylinder(px, pz, 0.1, 0, height, wood, 'awning post', 7);
    m.cylinder(px, pz, 0.15, 0, 0.22, bronze, 'post foot', 7);
  };
  const edge = h * 0.69;
  for (const u of [-w / 2 + 0.13, w / 2 - 0.13])
    for (const v of [-d / 2 + 0.16, d / 2 - 0.16]) post(u, v, edge);
  for (const v of [-d / 2 + 0.13, d / 2 - 0.13]) post(0, v, h + 0.1);
  for (const side of [-1, 1]) {
    const ramp = ((edge - h) / (w / 2)) * side;
    const lo = alongPlane(x, z, c, s, h - 0.095, ramp),
      hi = alongPlane(x, z, c, s, h, ramp);
    const build = (a, b, v1, v2, colour) => {
      const foot = [point(a, v1), point(b, v1), point(b, v2), point(a, v2)];
      m.prism(foot, lo, hi, colour, 'canopy');
    };
    const left = side < 0 ? -w / 2 : 0,
      right = side < 0 ? 0 : w / 2;
    const seams = [-d / 2, -d * 0.38, -d * 0.34, -d * 0.31, d * 0.31, d * 0.34, d * 0.38, d / 2];
    for (let i = 0; i < seams.length - 1; i++)
      build(
        left,
        right,
        seams[i],
        seams[i + 1],
        i === 1 || i === 5 ? '#518781' : i === 2 || i === 4 ? '#e7c28d' : canvas
      );
    const [mx, mz] = point((side * w) / 2, 0);
    axisBox(m, mx, mz, 0.09, d, edge - 0.22, edge, canvas, 'canopy hem', angle);
    for (let i = 0; i < 9; i++) {
      const v0 = -d / 2 + (d * i) / 9,
        v1 = -d / 2 + (d * (i + 1)) / 9,
        vm = (v0 + v1) / 2;
      const [ax, az] = point((side * w) / 2, v0),
        [bx, bz] = point((side * w) / 2, v1),
        [cx, cz] = point(side * (w / 2 + 0.035), vm);
      m.triangle(
        [ax, edge - 0.18, az],
        [bx, edge - 0.18, bz],
        [cx, edge - 0.39, cz],
        i % 2 === 0 ? '#bc865e' : canvas
      );
    }
  }
  const [a, az] = point(0, -d / 2 - 0.16),
    [b, bz] = point(0, d / 2 + 0.16);
  m.rod([a, h + 0.02, az], [b, h + 0.02, bz], 0.075, wood, 'ridgepole');
}
function crate(m, x, z, w, h, a = 0, lo = 0) {
  const d = w * 0.78,
    c = Math.cos(a),
    s = Math.sin(a);
  m.box(x, z, w, d, lo, lo + h, wood, 'crate', a, '#ad805b');
  for (const side of [-1, 1]) {
    m.box(
      x,
      z,
      w + 0.035,
      d + 0.035,
      lo + (side < 0 ? 0.05 : h - 0.12),
      lo + (side < 0 ? 0.14 : h - 0.035),
      side < 0 ? '#875e48' : '#c59468',
      'crate band',
      a
    );
    const dx = side * w * 0.32;
    m.box(x + c * dx, z + s * dx, 0.065, d + 0.06, lo + 0.04, lo + h + 0.025, bronze, 'crate band', a);
  }
}
function vessel(m, x, z, r, h) {
  m.cone(x, z, r * 0.69, r, 0, h * 0.38, '#b47754', 'jar', 9);
  m.cone(x, z, r, r * 0.75, h * 0.38, h * 0.76, '#c2885f', 'jar', 9);
  m.cone(x, z, r * 0.75, r * 0.44, h * 0.76, h * 0.92, bronze, 'jar', 9);
  m.cylinder(x, z, r * 0.49, h * 0.92, h, teal, 'jar', 9);
}
function surveySign(m, x, z, a) {
  m.cylinder(x, z, 0.095, 0, 1.93, wood, 'signpost', 7);
  m.box(x, z, 1.21, 0.18, 1.4, 1.78, teal, 'waymarker', a);
  const c = Math.cos(a),
    s = Math.sin(a),
    q = (v, y, e) => [x + c * v - s * e, y, z + s * v + c * e];
  for (const side of [-1, 1]) {
    m.triangle(
      q(0.34, 1.51, side * 0.092),
      q(0.5, 1.59, side * 0.092),
      q(0.34, 1.68, side * 0.092),
      pale
    );
    m.rod(q(-0.36, 1.58, side * 0.091), q(0.31, 1.58, side * 0.091), 0.019, pale, null, 4);
  }
}
function lamp(m, x, z, h = 1.1) {
  m.cylinder(x, z, 0.24, 0, 0.19, lintel, 'lamp foot', 6);
  m.cone(x, z, 0.15, 0.095, 0.19, h, bronze, 'lamp post', 6);
  m.cone(x, z, 0.19, 0.29, h, h + 0.3, '#e6bf7f', 'lamp', 6);
  m.cone(x, z, 0.3, 0.11, h + 0.3, h + 0.47, teal, 'lamp', 6);
}
export function camp(m) {
  awning(m, -8.9, 39.3, 5.65, 5.11, 3.44, 0.18, '#d39b69');
  awning(m, 8.8, 44.7, 3.82, 3.18, 2.72, -0.23, '#cba16e');
  m.flat(rect(-8.8, 39.4, 4.58, 4.21, 0.18), 0.023, '#a26c55');
  m.flat(rect(-8.8, 39.4, 3.9, 3.7, 0.18), 0.025, '#b78765');
  crate(m, -10.4, 41.0, 0.96, 0.88, 0.11);
  crate(m, -9.39, 41.34, 0.76, 0.65, -0.16);
  crate(m, -10.4, 41.0, 0.6, 0.49, -0.14, 0.88);
  vessel(m, -6.85, 40.75, 0.38, 0.82);
  crate(m, 10.34, 42.62, 0.91, 0.77, -0.22);
  vessel(m, 10.8, 43.6, 0.44, 1.03);
  m.box(7.99, 39.66, 1.75, 0.83, 0, 0.23, lintel, 'archive base');
  m.box(7.99, 39.66, 1.48, 0.53, 0.23, 0.9, wood, 'archive console');
  m.box(7.99, 39.66, 1.82, 0.84, 0.9, 1.03, bronze, 'archive console', 0, '#c79b64');
  m.box(7.98, 39.55, 0.75, 0.39, 1.03, 1.09, teal, 'archive console');
  for (let i = 0; i < 3; i++)
    m.cylinder(7.77 + i * 0.21, 39.54, 0.046, 1.09, 1.12, pale, 'archive key', 6);
  m.hoop([8.62, 1.31, 39.72], [1, 0, 0], [0, 0.97, 0.24], 0.28, 0.027, gold, null, 15);
  pennant(m, -5.7, 32.5, 4.35, 0.24, darkTeal);
  pennant(m, 11.4, 33.35, 3.5, -0.58, '#bc785d');
  surveySign(m, 2.71, 29.5, -0.17);
  lamp(m, -3.22, 27.05);
  lamp(m, 3.22, 27.05);
  const fireX = -5.03,
    fireZ = 41.44;
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * PI) / 7;
    m.cylinder(
      fireX + Math.cos(a) * 0.47,
      fireZ + Math.sin(a) * 0.4,
      0.18,
      0,
      0.2,
      '#a6866a',
      'hearth stone',
      5
    );
  }
  m.rod(
    [fireX - 0.28, 0.13, fireZ - 0.25],
    [fireX + 0.31, 0.19, fireZ + 0.23],
    0.073,
    '#6a5043',
    'hearth log',
    5
  );
  m.cone(fireX, fireZ, 0.17, 0.03, 0.14, 0.58, '#eea153', null, 5);
  paving(m, 0.1, 32.0, 3.9, 8.5, 0, 0.018);
  meridianDisc(m, -10, 32, 1.42, 0.024);
}
export function court(m) {
  // A low terrace marks off the mirror garden. Its middle is open for the real beam.
  paving(m, 28.5, 34.8, 21.5, 11.0, 0);
  for (const [x, z, r, h] of [
    [21.2, 28.8, 0.39, 2.1],
    [31.9, 27.6, 0.41, 3.2],
    [41.5, 32, 0.43, 2.75],
    [38.6, 42.4, 0.34, 1.39],
  ])
    column(m, x, z, r, 0, h);
  for (let i = 0; i < 2; i++) arcade(m, 23 + i * 3.8, 43.2, 3.05, 0.82, 0, 2.08, 1.35, 3.82, 0.06);
  surveySign(m, 18.8, 35.9, 0.28);
}
export function accents(m) {
  // Thresholds, survey lamps and paired markers announce the route from either direction.
  arcade(m, 0, 9.1, 4.12, 1.12, 0, 2.8, 1.91, 5.07);
  m.box(0, 9.685, 1.16, 0.09, 4.75, 5.04, darkTeal, 'gateway cartouche');
  m.rod([-0.44, 4.89, 9.739], [0.44, 4.89, 9.739], 0.018, gold, null, 5);
  m.hoop([0, 4.89, 9.755], [1, 0, 0], [0, 1, 0], 0.092, 0.017, gold, null, 14);
  for (const side of [-1, 1]) {
    const x = side * 2.46;
    m.cone(x, 9.1, 0.36, 0.2, 5.31, 5.63, gold, 'arch cap', 6);
    lamp(m, side * 3.13, 5.4, 0.92);
  }
  surveySign(m, -4.25, 0.67, -0.18);
  surveySign(m, 4.08, -0.17, 0.33);
  surveySign(m, -2.78, -14.9, -0.26);
  for (const [x, z] of [
    [-35.1, 3.49],
    [36.38, -0.1],
    [2.88, -43.6],
    [-1.95, -48.1],
  ])
    lamp(m, x, z, 0.94);
  const gardens = [
    [-11.6, 29, 0.97],
    [-10.9, 28.8, 0.69],
    [-9.0, 43.4, 0.95],
    [-3.7, 45.9, 1.1],
    [3.6, 43, 0.72],
    [5.6, 26.6, 0.92],
    [10.5, 31.7, 1.02],
    [-6.5, 24.3, 0.77],
    [-13, 36.6, 0.98],
    [6.9, 41.8, 0.67],
    [-8.5, 8.35, 1.12],
    [-9.38, 8.1, 0.76],
    [-12.9, 3.32, 0.79],
    [11.2, 5.6, 1.31],
    [10.92, 6.44, 0.73],
    [13.5, -1.1, 0.93],
    [-11.4, -6.79, 0.73],
    [-9.45, -13.8, 0.96],
    [-6.1, -15.5, 0.63],
    [-50.5, 5.2, 1.12],
    [-52.5, 2.5, 0.7],
    [-47, 8.8, 1.02],
    [-38, -7.9, 0.9],
    [-37.1, -7.52, 0.62],
    [-35.6, 5.7, 0.88],
    [47.3, 7.9, 0.91],
    [52, 3.7, 1.04],
    [47.4, -11.6, 0.76],
    [37, -7.95, 0.65],
    [37.6, 6.4, 0.76],
    [1.75, -59.75, 0.83],
    [-8.6, -54.1, 1.09],
    [8.45, -44.3, 1.01],
    [10.3, -51.3, 0.95],
    [-5.9, -42.2, 0.92],
    [4.8, -41.7, 0.75],
    [41.3, 39.2, 0.83],
    [35.4, 42.9, 1.11],
    [20.1, 39.7, 0.93],
    [22.7, 28.2, 0.65],
    [17.5, 32.1, 0.75],
  ];
  for (const [x, z, s] of gardens) {
    plant(m, x, z, s, 0, true);
    plant(m, x + 0.5 * s, z + 0.34 * s, s * 0.64, 0, false);
  }
  for (const [x, z, r, h] of [
    [-12.1, 28.72, 0.78, 0.68],
    [-10.9, 44.9, 1.12, 0.79],
    [4.2, 45, 0.75, 0.38],
    [11.25, 30.8, 0.81, 0.45],
    [-8.8, 8.8, 0.98, 0.68],
    [12.3, 5.41, 1.1, 0.88],
    [-13.8, -6.4, 0.72, 0.51],
    [-40.2, 8.8, 1.22, 0.8],
    [-50.2, -6.8, 0.75, 0.47],
    [50.5, 6.8, 0.92, 0.58],
    [36.9, 6.8, 0.59, 0.41],
    [9.2, -43.8, 0.8, 0.61],
    [-8.5, -53.3, 0.88, 0.58],
    [38.5, 42.5, 0.78, 0.45],
  ])
    rock(m, x, z, r, h);
}
