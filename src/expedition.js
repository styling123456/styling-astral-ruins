import {
  SPAWN,
  SITES,
  MAIN_KEYS,
  MEMORIES,
  GRAINS,
  EMITTER,
  MIRRORS,
  RECEIVER,
  RINGS,
} from './atlas.js';

export const SAVE_KEY = 'styling.astral-ruins.v1';
export const WATER_TARGET = 5;
export const WIND_TARGET = 7;
export const STAR_ROUTE = [0, 2, 4, 3];
export const STARS = [
  { name: '港灯', x: 47, y: 91 },
  { name: '北冕', x: 90, y: 29 },
  { name: '桅顶', x: 144, y: 39 },
  { name: '白帆', x: 116, y: 104 },
  { name: '南风', x: 215, y: 91 },
  { name: '沙舟', x: 238, y: 39 },
];

export function freshProgress() {
  return {
    stations: [],
    grains: [],
    echoes: [],
    archive: false,
    ending: false,
    mirrorSolved: false,
    mirrors: [2, 0, 2, 0],
    best: null,
    safe: [...SPAWN],
    tracked: null,
    sound: true,
    instruments: { wind: 2, water: 1, stars: [] },
  };
}
const isIndex = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
const unique = (list, valid) => (Array.isArray(list) ? [...new Set(list.filter(valid))] : []);
const isPoint = (values) =>
  Array.isArray(values) && values.length === 3 && values.every(Number.isFinite);

function validReplay(best) {
  if (
    !best ||
    !Number.isFinite(best.time) ||
    best.time <= 0 ||
    best.time > RACE_LIMIT ||
    !Array.isArray(best.route) ||
    best.route.length < 2 ||
    best.route.length > 2000
  )
    return false;
  let previous = -1;
  for (const pose of best.route) {
    if (
      !Array.isArray(pose) ||
      pose.length !== 5 ||
      !pose.every(Number.isFinite) ||
      pose[0] <= previous ||
      pose[0] < 0 ||
      pose[0] > best.time + 0.001
    )
      return false;
    previous = pose[0];
  }
  return best.route[0][0] === 0 && Math.abs(previous - best.time) <= 0.001;
}

export function loadProgress(storage) {
  const p = freshProgress();
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(SAVE_KEY));
    if (!raw || typeof raw !== 'object') return p;
    p.stations = unique(raw.stations, (key) => MAIN_KEYS.includes(key));
    p.grains = unique(raw.grains, (n) => isIndex(n, GRAINS.length));
    p.echoes = unique(raw.echoes, (n) => isIndex(n, MEMORIES.length));
    p.ending = raw.ending === true && MAIN_KEYS.every((key) => p.stations.includes(key));
    p.archive = raw.archive === true && p.echoes.length === MEMORIES.length;
    if (
      Array.isArray(raw.mirrors) &&
      raw.mirrors.length === MIRRORS.length &&
      raw.mirrors.every((n) => isIndex(n, 4))
    )
      p.mirrors = raw.mirrors;
    p.mirrorSolved = traceMirrors(p.mirrors).solved;
    if (isPoint(raw.safe)) p.safe = raw.safe;
    if (typeof raw.sound === 'boolean') p.sound = raw.sound;
    if (Object.hasOwn(SITES, raw.tracked) || MEMORIES.some((m) => m.key === raw.tracked))
      p.tracked = raw.tracked;
    if (validReplay(raw.best)) p.best = raw.best;
    const dials = raw.instruments ?? {};
    if (isIndex(dials.wind, 8)) p.instruments.wind = dials.wind;
    if (isIndex(dials.water, 9)) p.instruments.water = dials.water;
    p.instruments.stars = unique(dials.stars, (n) => isIndex(n, STARS.length)).slice(
      0,
      STAR_ROUTE.length
    );
  } catch {
    return p;
  }
  return p;
}

export function saveProgress(progress, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const previous = loadProgress(store);
    // A tab left open before another expedition must keep its discoveries and records.
    for (const station of previous.stations) {
      if (addOnce(progress.stations, station))
        progress.instruments[station] = previous.instruments[station];
    }
    for (const index of previous.grains) addOnce(progress.grains, index);
    for (const index of previous.echoes) addOnce(progress.echoes, index);
    progress.ending ||= previous.ending;
    progress.archive ||= previous.archive;
    if (previous.mirrorSolved) {
      progress.mirrors = previous.mirrors;
      progress.mirrorSolved = true;
    }
    if (previous.best && (!progress.best || previous.best.time < progress.best.time))
      progress.best = previous.best;
    store.setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

function addOnce(list, value) {
  if (list.includes(value)) return false;
  list.push(value);
  return true;
}
export const collectGrain = (p, index) => isIndex(index, GRAINS.length) && addOnce(p.grains, index);
export const readEcho = (p, index) => isIndex(index, MEMORIES.length) && addOnce(p.echoes, index);
export const completeStation = (p, key) => MAIN_KEYS.includes(key) && addOnce(p.stations, key);
export const nextMain = (p) =>
  MAIN_KEYS.find((key) => !p.stations.includes(key)) ?? (p.ending ? null : 'dome');

export function lightDome(p) {
  if (p.ending || nextMain(p) !== 'dome') return false;
  p.ending = true;
  return true;
}

export function unlockArchive(p, code) {
  if (
    p.archive ||
    p.echoes.length !== MEMORIES.length ||
    String(code) !== MEMORIES.map((m) => m.digit).join('')
  )
    return false;
  p.archive = true;
  return true;
}

export function rotateWind(p, step) {
  if (p.stations.includes('wind') || ![1, -1].includes(step)) return false;
  p.instruments.wind = (p.instruments.wind + step + 8) % 8;
  return true;
}

export function changeWater(p, delta) {
  const level = p.instruments.water + delta;
  if (p.stations.includes('water') || ![3, -2].includes(delta) || !isIndex(level, 9)) return false;
  p.instruments.water = level;
  return true;
}

export function chooseStar(p, index) {
  const route = p.instruments.stars;
  if (
    p.stations.includes('stars') ||
    !isIndex(index, STARS.length) ||
    route.length === STAR_ROUTE.length
  )
    return false;
  return addOnce(route, index);
}

export function alignedInstrument(p, key) {
  if (key === 'wind') return p.instruments.wind === WIND_TARGET;
  if (key === 'water') return p.instruments.water === WATER_TARGET;
  if (key === 'stars') return STAR_ROUTE.every((star, i) => p.instruments.stars[i] === star);
  return false;
}

// A mirror's physical face spans this tangent in the XZ plane, in 45° increments.
export const MIRROR_HALF_WIDTH = 0.86;
export const mirrorTangent = (angle) => [
  Math.cos((angle * Math.PI) / 4),
  Math.sin((angle * Math.PI) / 4),
];
const cross2 = (ax, az, bx, bz) => ax * bz - az * bx;

export function traceMirrors(angles) {
  const points = [[...EMITTER]],
    hitIndices = [];
  let x = EMITTER[0],
    z = EMITTER[2],
    dx = 1,
    dz = 0;
  const rayEpsilon = 0.00001;
  for (let bounce = 0; bounce < 12; bounce++) {
    let nearest = Infinity,
      hit = -1,
      tx = 0,
      tz = 0;
    for (let i = 0; i < MIRRORS.length; i++) {
      const [mx, , mz] = MIRRORS[i],
        [tX, tZ] = mirrorTangent(angles[i]);
      const det = cross2(dx, dz, tX, tZ);
      if (Math.abs(det) < rayEpsilon) continue;
      const distance = cross2(mx - x, mz - z, tX, tZ) / det;
      const across = cross2(mx - x, mz - z, dx, dz) / det;
      if (distance > rayEpsilon && distance < nearest && Math.abs(across) <= MIRROR_HALF_WIDTH) {
        nearest = distance;
        hit = i;
        tx = tX;
        tz = tZ;
      }
    }
    const cx = RECEIVER[0] - x,
      cz = RECEIVER[2] - z,
      along = cx * dx + cz * dz;
    const acrossCore = cross2(cx, cz, dx, dz);
    const radius = 0.59;
    if (Math.abs(acrossCore) <= radius) {
      const entry = along - Math.sqrt(radius * radius - acrossCore * acrossCore);
      if (entry > rayEpsilon && entry < nearest) {
        points.push([x + dx * entry, EMITTER[1], z + dz * entry]);
        const solved = hitIndices.length === MIRRORS.length && hitIndices.every((v, i) => v === i);
        return { points, hitIndices, solved };
      }
    }
    if (hit < 0) {
      points.push([x + dx * 16, EMITTER[1], z + dz * 16]);
      break;
    }
    x += dx * nearest;
    z += dz * nearest;
    points.push([x, EMITTER[1], z]);
    hitIndices.push(hit);
    const parallel = dx * tx + dz * tz;
    dx = 2 * parallel * tx - dx;
    dz = 2 * parallel * tz - dz;
  }
  return { points, hitIndices, solved: false };
}

export function turnMirror(p, index) {
  if (p.mirrorSolved || !isIndex(index, MIRRORS.length)) return false;
  p.mirrors[index] = (p.mirrors[index] + 1) % 4;
  p.mirrorSolved = traceMirrors(p.mirrors).solved;
  return true;
}

export const RING_RADIUS = 3.15;
export const RACE_LIMIT = 75;
const HEIGHT_TO_CHEST = 0.9;
const SAMPLE_STEP = 0.12;
const asFeet = (p) => (Array.isArray(p) ? [...p] : [p.x, p.y, p.z]);
const mix = (a, b, t) => a + (b - a) * t;
const mixPoint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const mixYaw = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export function ringNormal(i) {
  const before = i > 0 ? RINGS[i - 1] : SITES.race.pos;
  const after = RINGS[Math.min(i + 1, RINGS.length - 1)];
  const dx = after[0] - before[0],
    dz = after[2] - before[2],
    length = Math.hypot(dx, dz);
  return [dx / length, 0, dz / length];
}

// Both arguments are feet, matching the physics and ghost coordinate convention.
export function ringCrossing(i, from, to) {
  const [x, y, z] = RINGS[i],
    [nx, , nz] = ringNormal(i);
  const before = (from[0] - x) * nx + (from[2] - z) * nz;
  const after = (to[0] - x) * nx + (to[2] - z) * nz;
  if (before >= 0 || after < 0) return null;
  const t = -before / (after - before);
  const across = (mix(from[0], to[0], t) - x) * nz - (mix(from[2], to[2], t) - z) * nx;
  const height = mix(from[1], to[1], t) + HEIGHT_TO_CHEST - y;
  return across * across + height * height <= RING_RADIUS * RING_RADIUS ? t : null;
}

export class Race {
  constructor(progress) {
    this.progress = progress;
    this.reset();
  }

  reset() {
    this.status = 'idle';
    this.index = 0;
    this.remaining = 0;
    this.time = 0;
    this.result = null;
    this.previous = [...SITES.race.pos];
    this.yaw = 0;
    this.hasFlown = false;
    this.route = [];
    this.nextSample = 1;
    this.ghost = null;
  }

  start(position = SITES.race.pos) {
    const feet = asFeet(position);
    if (Math.hypot(...feet.map((v, i) => v - SITES.race.pos[i])) > 4.5) return false;
    this.reset();
    this.status = 'countdown';
    this.remaining = 3;
    this.previous = feet;
    this.ghost = this.progress.best;
    return true;
  }

  fail(reason) {
    this.status = 'failed';
    this.result = { reason };
    return { type: 'fail', reason };
  }

  update(dt, position, { flying = false, grounded = false, yaw = this.yaw } = {}) {
    if ((this.status !== 'countdown' && this.status !== 'running') || !(dt > 0) || !Number.isFinite(dt))
      return null;
    let to = asFeet(position),
      event = null;
    if (this.status === 'countdown') {
      if (Math.hypot(...to.map((v, i) => v - SITES.race.pos[i])) > 5.2)
        return this.fail('提前离开了起点，请等待倒计时结束。');
      const wait = Math.min(dt, this.remaining);
      this.previous = mixPoint(this.previous, to, wait / dt);
      this.yaw = mixYaw(this.yaw, yaw, wait / dt);
      this.remaining = Math.max(0, this.remaining - wait);
      if (this.remaining > 0) return null;
      this.status = 'running';
      this.route.push([0, ...this.previous, this.yaw]);
      event = { type: 'go' };
      dt -= wait;
      if (dt <= 0) return event;
    }
    if (flying) this.hasFlown = true;
    if (grounded && !flying && this.hasFlown && this.time + dt > 1)
      return this.fail('已落地，风环航线中断。');
    if (!this.hasFlown && this.time + dt > 8) return this.fail('起飞时间已过，请在起点展开风翼。');

    const frameTime = Math.min(dt, RACE_LIMIT - this.time);
    if (frameTime < dt) {
      to = mixPoint(this.previous, to, frameTime / dt);
      yaw = mixYaw(this.yaw, yaw, frameTime / dt);
    }
    let lastCrossing = -1;
    while (flying && this.index < RINGS.length) {
      const t = ringCrossing(this.index, this.previous, to);
      if (t === null || t <= lastCrossing) break;
      lastCrossing = t;
      this.index++;
      event = { type: 'ring', index: this.index };
    }
    const finished = this.index === RINGS.length;
    const fraction = finished ? lastCrossing : 1;
    const nextTime = this.time + frameTime * fraction;
    const sampleUntil = finished ? nextTime - 1e-7 : nextTime + 1e-8;
    while (this.nextSample * SAMPLE_STEP <= sampleUntil) {
      const stamp = this.nextSample++ * SAMPLE_STEP,
        t = Math.min(1, (stamp - this.time) / frameTime);
      this.route.push([stamp, ...mixPoint(this.previous, to, t), mixYaw(this.yaw, yaw, t)]);
    }
    this.previous = mixPoint(this.previous, to, fraction);
    this.yaw = mixYaw(this.yaw, yaw, fraction);
    this.time = nextTime;
    if (finished) {
      this.route.push([this.time, ...this.previous, this.yaw]);
      const record = !this.progress.best || this.time < this.progress.best.time;
      if (record) this.progress.best = { time: this.time, route: this.route };
      const grade = this.time <= 22 ? '金翼' : this.time <= 38 ? '银翼' : '铜翼';
      this.status = 'success';
      this.result = { time: this.time, grade, record };
      return { type: 'success', ...this.result };
    }
    if (this.time >= RACE_LIMIT) return this.fail('航线计时结束。');
    return event;
  }

  ghostAt(elapsed = this.time) {
    const route = this.ghost?.route;
    if (!route || elapsed < 0 || elapsed > this.ghost.time) return null;
    let left = 0,
      right = route.length - 1;
    while (right - left > 1) {
      const mid = (left + right) >> 1;
      if (route[mid][0] <= elapsed) left = mid;
      else right = mid;
    }
    const a = route[left],
      b = route[right],
      t = (elapsed - a[0]) / (b[0] - a[0]);
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), mixYaw(a[4], b[4], t)];
  }
}
