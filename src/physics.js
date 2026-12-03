export const BODY_RADIUS = 0.33;
export const BODY_HEIGHT = 1.8;

const EPS = 0.00002;
const STEP = BODY_RADIUS / 3;
const CELL = 6;

function clipPlane(plane) {
  return Array.isArray(plane) && plane[0] === 0 && plane[1] === 0 ? plane[2] : plane;
}

function inside(edges, x, z) {
  return edges.every((e) => (x - e.x) * e.nx + (z - e.z) * e.nz <= EPS);
}

function touches(solid, x, z, radius) {
  if (
    x + radius < solid.minX ||
    x - radius > solid.maxX ||
    z + radius < solid.minZ ||
    z - radius > solid.maxZ
  )
    return false;
  if (inside(solid.edges, x, z)) return true;
  const r2 = radius * radius;
  for (const e of solid.edges) {
    const along = Math.max(0, Math.min(1, ((x - e.x) * e.dx + (z - e.z) * e.dz) / e.length2));
    const dx = x - (e.x + along * e.dx),
      dz = z - (e.z + along * e.dz);
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

// Extremise the sloped face over the actual intersection of the foot disk
// and polygon. Sampling just the axis misses landings that graze a corner.
function faceHeight(plane, solid, x, z, radius, sign) {
  if (typeof plane === 'number') return plane;
  const [a, b, c] = plane;
  const scale = (sign * radius) / Math.hypot(a, b);
  const tipX = x + a * scale,
    tipZ = z + b * scale;
  if (inside(solid.edges, tipX, tipZ)) return a * tipX + b * tipZ + c;
  let best = -Infinity;
  for (const e of solid.edges) {
    const ox = x - e.x,
      oz = z - e.z;
    const projection = (ox * e.dx + oz * e.dz) / e.length2;
    const perpX = ox - projection * e.dx,
      perpZ = oz - projection * e.dz;
    const gap = radius * radius - perpX * perpX - perpZ * perpZ;
    if (gap < -EPS) continue;
    const half = Math.sqrt(Math.max(0, gap) / e.length2);
    const lo = Math.max(0, projection - half),
      hi = Math.min(1, projection + half);
    if (lo > hi) continue;
    const u = sign * (a * e.dx + b * e.dz) >= 0 ? hi : lo;
    best = Math.max(best, sign * (a * (e.x + u * e.dx) + b * (e.z + u * e.dz) + c));
  }
  return sign * best;
}

function contactNormal(solid, x, z) {
  let best = Infinity,
    nx = 0,
    nz = 0;
  const contained = inside(solid.edges, x, z);
  for (const e of solid.edges) {
    const u = Math.max(0, Math.min(1, ((x - e.x) * e.dx + (z - e.z) * e.dz) / e.length2));
    const dx = x - e.x - u * e.dx,
      dz = z - e.z - u * e.dz,
      d2 = dx * dx + dz * dz;
    if (d2 >= best) continue;
    best = d2;
    if (contained || d2 < EPS * EPS) {
      nx = e.nx;
      nz = e.nz;
    } else {
      const length = Math.sqrt(d2);
      nx = dx / length;
      nz = dz / length;
    }
  }
  return [nx, nz];
}

function cameraPlanes(edges, bottom, top) {
  const planes = edges.map((e) => [e.nx, 0, e.nz, -e.x * e.nx - e.z * e.nz]);
  for (const [face, sign] of [
    [top, 1],
    [bottom, -1],
  ]) {
    const [a, b, c] = typeof face === 'number' ? [0, 0, face] : face;
    const length = Math.hypot(a, 1, b);
    planes.push([(-sign * a) / length, sign / length, (-sign * b) / length, (-sign * c) / length]);
  }
  return planes;
}

export class PhysicsWorld {
  constructor(solids = []) {
    this.grid = new Map();
    for (const solid of solids) this.addSolid(solid);
  }

  addSolid({ poly, bottom, top, tag }) {
    const xs = poly.map((p) => p[0]),
      zs = poly.map((p) => p[1]);
    const area = poly.reduce((sum, p, i) => {
      const next = poly[(i + 1) % poly.length];
      return sum + p[0] * next[1] - p[1] * next[0];
    }, 0);
    const winding = Math.sign(area);
    const edges = [];
    for (let i = 0; i < poly.length; i++) {
      const [x, z] = poly[i],
        [x1, z1] = poly[(i + 1) % poly.length];
      const dx = x1 - x,
        dz = z1 - z,
        length = Math.hypot(dx, dz);
      if (!length) continue;
      edges.push({
        x,
        z,
        dx,
        dz,
        length2: length * length,
        nx: (winding * dz) / length,
        nz: (-winding * dx) / length,
      });
    }
    const solid = {
      tag,
      edges,
      bottom: clipPlane(bottom),
      top: clipPlane(top),
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minZ: Math.min(...zs),
      maxZ: Math.max(...zs),
    };
    solid.slope = typeof solid.top === 'number' ? 0 : Math.hypot(solid.top[0], solid.top[1]);
    solid.planes = cameraPlanes(edges, solid.bottom, solid.top);
    for (let x = Math.floor(solid.minX / CELL); x <= Math.floor(solid.maxX / CELL); x++) {
      for (let z = Math.floor(solid.minZ / CELL); z <= Math.floor(solid.maxZ / CELL); z++) {
        const key = x + ',' + z;
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(solid);
      }
    }
    return solid;
  }

  removeSolid(solid) {
    for (let x = Math.floor(solid.minX / CELL); x <= Math.floor(solid.maxX / CELL); x++) {
      for (let z = Math.floor(solid.minZ / CELL); z <= Math.floor(solid.maxZ / CELL); z++) {
        const key = x + ',' + z,
          cell = this.grid.get(key);
        if (!cell) continue;
        const index = cell.indexOf(solid);
        if (index >= 0) cell.splice(index, 1);
        if (!cell.length) this.grid.delete(key);
      }
    }
  }

  nearby(minX, minZ, maxX, maxZ) {
    const x0 = Math.floor(minX / CELL),
      x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL),
      z1 = Math.floor(maxZ / CELL);
    if (x0 === x1 && z0 === z1) return this.grid.get(x0 + ',' + z0) || [];
    const found = new Set();
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++) {
        for (const solid of this.grid.get(x + ',' + z) || []) found.add(solid);
      }
    return found;
  }

  footprint(x, z) {
    return this.nearby(x - BODY_RADIUS, z - BODY_RADIUS, x + BODY_RADIUS, z + BODY_RADIUS);
  }

  support(x, y, z) {
    let highest = -Infinity;
    for (const s of this.footprint(x, z)) {
      if (!touches(s, x, z, BODY_RADIUS)) continue;
      const top = faceHeight(s.top, s, x, z, BODY_RADIUS, 1);
      if (top <= y + EPS) highest = Math.max(highest, top);
    }
    return highest;
  }

  // First test every intersecting volume at the current height. Only a
  // continuous walkable plane can raise the feet, after headroom is checked.
  horizontalResult(body, dx, dz, grounded) {
    const x = body.x + dx,
      z = body.z + dz,
      distance = Math.hypot(dx, dz);
    const nearby = this.footprint(x, z);
    let landingY = body.y,
      obstruction = null,
      obstructingTop = -Infinity;
    for (const s of nearby) {
      if (!touches(s, x, z, BODY_RADIUS)) continue;
      const top = faceHeight(s.top, s, x, z, BODY_RADIUS, 1);
      if (top <= body.y + EPS) continue;
      const bottom = faceHeight(s.bottom, s, x, z, BODY_RADIUS, -1);
      if (bottom >= body.y + BODY_HEIGHT - EPS) continue;
      if (grounded && s.slope > 0 && s.slope <= 1 && top - body.y <= s.slope * distance + EPS) {
        landingY = Math.max(landingY, top);
      } else if (top > obstructingTop) {
        obstruction = s;
        obstructingTop = top;
      }
    }
    // A flat landing joined to the end of a ramp can overlap the footprint
    // in the very substep in which the ramp reaches that landing's height.
    if (obstructingTop > landingY + EPS) return { block: obstruction };
    if (landingY > body.y) {
      for (const s of nearby) {
        if (!touches(s, x, z, BODY_RADIUS)) continue;
        const bottom = faceHeight(s.bottom, s, x, z, BODY_RADIUS, -1);
        if (bottom >= body.y + BODY_HEIGHT - EPS && bottom < landingY + BODY_HEIGHT - EPS)
          return { block: s };
      }
    }
    if (grounded && landingY === body.y) {
      const floor = this.support(x, body.y, z);
      if (body.y - floor <= distance + EPS) landingY = floor;
    }
    return { y: landingY };
  }

  horizontal(body, dx, dz, grounded, slide = true) {
    if (Math.abs(dx) + Math.abs(dz) < EPS) return false;
    const result = this.horizontalResult(body, dx, dz, grounded);
    if (!result.block) {
      body.x += dx;
      body.z += dz;
      body.y = result.y;
      return false;
    }
    // Keep the contact point accurate even for a fast oblique collision.
    let lo = 0,
      hi = 1,
      y = body.y;
    for (let i = 0; i < 9; i++) {
      const t = (lo + hi) / 2,
        partial = this.horizontalResult(body, dx * t, dz * t, grounded);
      if (partial.block) hi = t;
      else {
        lo = t;
        y = partial.y;
      }
    }
    body.x += dx * lo;
    body.z += dz * lo;
    body.y = y;
    if (slide && lo < 1) {
      const [nx, nz] = contactNormal(result.block, body.x, body.z);
      const dot = dx * nx + dz * nz;
      if (dot < 0)
        this.horizontal(body, (dx - dot * nx) * (1 - lo), (dz - dot * nz) * (1 - lo), grounded, false);
    }
    return true;
  }

  vertical(body, dy) {
    let y = body.y + dy;
    for (const s of this.footprint(body.x, body.z)) {
      if (!touches(s, body.x, body.z, BODY_RADIUS)) continue;
      if (dy < 0) {
        const top = faceHeight(s.top, s, body.x, body.z, BODY_RADIUS, 1);
        if (top <= body.y + EPS && top >= y) y = top;
      } else {
        const ceiling = faceHeight(s.bottom, s, body.x, body.z, BODY_RADIUS, -1) - BODY_HEIGHT;
        if (ceiling >= body.y - EPS && ceiling <= y) y = ceiling;
      }
    }
    const stopped = Math.abs(body.y + dy - y) > EPS;
    body.y = y;
    return stopped;
  }

  move(body, dx, dy, dz) {
    const count = Math.max(1, Math.ceil(Math.max(Math.hypot(dx, dz), Math.abs(dy)) / STEP));
    const sx = dx / count,
      sy = dy / count,
      sz = dz / count;
    let grounded = Math.abs(body.y - this.support(body.x, body.y, body.z)) <= EPS;
    let wall = false,
      ceiling = false;
    for (let i = 0; i < count; i++) {
      if (sy > 0 && !ceiling) {
        ceiling = this.vertical(body, sy);
        grounded = false;
      }
      if (this.horizontal(body, sx, sz, grounded)) wall = true;
      if (sy < 0) this.vertical(body, sy);
      grounded = Math.abs(body.y - this.support(body.x, body.y, body.z)) <= EPS;
    }
    return { grounded, ceiling, wall };
  }

  cameraDistance(origin, direction, maxDistance) {
    const padding = 0.2;
    const toX = origin.x + direction.x * maxDistance,
      toZ = origin.z + direction.z * maxDistance;
    const nearby = this.nearby(
      Math.min(origin.x, toX) - padding,
      Math.min(origin.z, toZ) - padding,
      Math.max(origin.x, toX) + padding,
      Math.max(origin.z, toZ) + padding
    );
    let distance = maxDistance;
    for (const s of nearby) {
      let enter = 0,
        exit = distance;
      for (const [nx, ny, nz, c] of s.planes) {
        const gap = padding - (origin.x * nx + origin.y * ny + origin.z * nz + c);
        const speed = direction.x * nx + direction.y * ny + direction.z * nz;
        if (Math.abs(speed) < EPS) {
          if (gap < 0) {
            exit = -1;
            break;
          }
        } else if (speed < 0) enter = Math.max(enter, gap / speed);
        else exit = Math.min(exit, gap / speed);
        if (enter > exit) break;
      }
      if (enter <= exit && exit >= 0) distance = Math.min(distance, Math.max(0, enter - 0.02));
    }
    return distance;
  }
}
