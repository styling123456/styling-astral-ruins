import test from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_KEYS, MIRRORS, RINGS, SITES } from '../src/atlas.js';
import {
  Race,
  RING_RADIUS,
  SAVE_KEY,
  freshProgress,
  loadProgress,
  saveProgress,
  collectGrain,
  nextMain,
  completeStation,
  lightDome,
  readEcho,
  unlockArchive,
  traceMirrors,
  turnMirror,
  mirrorTangent,
  ringNormal,
  ringCrossing,
  alignedInstrument,
  rotateWind,
  changeWater,
  chooseStar,
  STAR_ROUTE,
} from '../src/expedition.js';

function memoryStorage() {
  const entries = new Map();
  return { getItem: (key) => entries.get(key) ?? null, setItem: (key, text) => entries.set(key, text) };
}
const footPoint = (i, offset = 0, extraY = 0) => {
  const [x, y, z] = RINGS[i],
    [nx, , nz] = ringNormal(i);
  return [x + nx * offset, y - 0.9 + extraY, z + nz * offset];
};

test('observatories can be explored out of order and each reward is permanent', () => {
  const p = freshProgress();
  assert.equal(nextMain(p), 'wind');
  assert.equal(lightDome(p), false);
  assert.equal(completeStation(p, 'stars'), true);
  assert.equal(completeStation(p, 'stars'), false);
  assert.equal(nextMain(p), 'wind');
  for (const key of ['wind', 'water']) completeStation(p, key);
  assert.deepEqual(p.stations.slice().sort(), MAIN_KEYS.slice().sort());
  assert.equal(nextMain(p), 'dome');
  assert.equal(lightDome(p), true);
  assert.equal(nextMain(p), null);
  assert.equal(lightDome(p), false);
  assert.equal(collectGrain(p, 2), true);
  assert.equal(collectGrain(p, 2), false);
});

test('each dial has a discoverable solution and rejects incorrect configurations', () => {
  const p = freshProgress();
  for (const key of MAIN_KEYS) assert.equal(alignedInstrument(p, key), false);
  while (p.instruments.wind !== 7) rotateWind(p, 1);
  assert.equal(alignedInstrument(p, 'wind'), true);
  assert.equal(changeWater(p, -2), false);
  assert.equal(changeWater(p, 3), true);
  assert.equal(changeWater(p, 3), true);
  assert.equal(changeWater(p, 3), false);
  assert.equal(changeWater(p, -2), true);
  assert.equal(alignedInstrument(p, 'water'), true);
  assert.equal(chooseStar(p, STAR_ROUTE[0]), true);
  assert.equal(chooseStar(p, STAR_ROUTE[0]), false);
  for (const star of STAR_ROUTE.slice(1)) chooseStar(p, star);
  assert.equal(alignedInstrument(p, 'stars'), true);
});

test('archive requires all three decoded memories even when the password is known', () => {
  const p = freshProgress();
  assert.equal(unlockArchive(p, '472'), false);
  for (const i of [2, 0, 1]) assert.equal(readEcho(p, i), true);
  assert.equal(readEcho(p, 0), false);
  assert.equal(unlockArchive(p, '427'), false);
  assert.equal(unlockArchive(p, '472'), true);
  assert.equal(unlockArchive(p, '472'), false);
});

test('the initial mirror configuration misses; the geometric solution reflects at all four centers', () => {
  const p = freshProgress();
  assert.equal(traceMirrors(p.mirrors).solved, false);
  const beam = traceMirrors([3, 3, 1, 1]);
  assert.deepEqual(beam.hitIndices, [0, 1, 2, 3]);
  assert.equal(beam.solved, true);
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.hypot(...beam.points[i + 1].map((v, j) => v - MIRRORS[i][j])) < 1e-6);
    const [x, , z] = beam.points[i + 1],
      after = beam.points[i + 2],
      before = beam.points[i];
    const [tx, tz] = mirrorTangent([3, 3, 1, 1][i]);
    const ix = x - before[0],
      iz = z - before[2],
      il = Math.hypot(ix, iz),
      dot = (ix * tx + iz * tz) / il;
    const ox = after[0] - x,
      oz = after[2] - z,
      ol = Math.hypot(ox, oz);
    assert.ok(Math.hypot(ox / ol - (2 * dot * tx - ix / il), oz / ol - (2 * dot * tz - iz / il)) < 1e-7);
  }
  const solutions = [];
  for (let n = 0; n < 256; n++) {
    const angles = [0, 1, 2, 3].map((i) => (n >> (i * 2)) & 3);
    if (traceMirrors(angles).solved) solutions.push(angles);
  }
  assert.deepEqual(solutions, [[3, 3, 1, 1]]);
  for (const [i, goal] of [3, 3, 1, 1].entries()) while (p.mirrors[i] !== goal) turnMirror(p, i);
  assert.equal(p.mirrorSolved, true);
  assert.equal(turnMirror(p, 0), false);
});

test('gates require a forward plane crossing within the aperture', () => {
  assert.equal(ringCrossing(0, footPoint(0, -2), footPoint(0, -0.05)), null);
  assert.equal(ringCrossing(0, footPoint(0, 2), footPoint(0, -2)), null);
  assert.equal(
    ringCrossing(0, footPoint(0, -2, RING_RADIUS + 0.05), footPoint(0, 2, RING_RADIUS + 0.05)),
    null
  );
  assert.ok(Math.abs(ringCrossing(0, footPoint(0, -20), footPoint(0, 20)) - 0.5) < 1e-7);
});

function launch(p) {
  const race = new Race(p);
  assert.equal(race.start(SITES.race.pos), true);
  assert.equal(race.status, 'countdown');
  assert.equal(race.update(3, SITES.race.pos, { grounded: true }).type, 'go');
  return race;
}
function flyCourse(race, legTime = 1) {
  for (let i = 0; i < RINGS.length; i++) {
    race.update(legTime, footPoint(i, -0.6), { flying: true, yaw: i / 5 });
    race.update(0.2, footPoint(i, 0.6), { flying: true, yaw: i / 5 });
  }
}

test('course rejects early starts, ground crossings, out-of-order gates, landing and timeout', () => {
  const p = freshProgress(),
    race = new Race(p);
  assert.equal(race.start([50, 0, -30]), false);
  race.start(SITES.race.pos);
  assert.equal(race.update(1, footPoint(0), { flying: true }).type, 'fail');
  assert.equal(race.status, 'failed');
  race.start(SITES.race.pos);
  race.update(3, SITES.race.pos, { grounded: true });
  race.update(1, footPoint(0, -1), { flying: false });
  race.update(0.1, footPoint(0, 1), { flying: false });
  assert.equal(race.index, 0);
  race.update(0.2, footPoint(1, -1), { flying: true });
  race.update(0.2, footPoint(1, 1), { flying: true });
  assert.equal(race.index, 0);
  assert.equal(race.update(0.1, footPoint(1, 1), { grounded: true }).type, 'fail');
  assert.equal(p.best, null);
  const idle = launch(p);
  assert.equal(idle.update(9, SITES.race.pos, { grounded: true }).type, 'fail');
  const slow = launch(p);
  assert.equal(slow.update(86, SITES.race.pos, { flying: true }).type, 'fail');
});

test('all eight crossings produce a time at the finish plane, save a replay and retain faster records', () => {
  const p = freshProgress(),
    race = launch(p);
  flyCourse(race);
  assert.equal(race.index, 8);
  assert.equal(race.status, 'success');
  assert.equal(race.result.record, true);
  assert.equal(race.time, p.best.time);
  assert.ok(Math.abs(p.best.time - 9.5) < 1e-5);
  assert.deepEqual(
    p.best.route
      .at(-1)
      .slice(1, 4)
      .map((n) => Math.round(n * 10) / 10),
    footPoint(7)
  );
  const initialRecord = p.best.time,
    storage = memoryStorage();
  saveProgress(p, storage);
  const loaded = loadProgress(storage),
    repeated = launch(loaded);
  const ghost = repeated.ghostAt(1.1);
  assert.equal(ghost.length, 4);
  assert.ok(ghost.every(Number.isFinite));
  const atGate = footPoint(0);
  assert.ok(Math.hypot(ghost[0] - atGate[0], ghost[1] - atGate[1], ghost[2] - atGate[2]) < 0.1);
  flyCourse(repeated, 2);
  assert.equal(repeated.result.record, false);
  assert.equal(loaded.best.time, initialRecord);
  repeated.start(SITES.race.pos);
  repeated.update(3, SITES.race.pos, { grounded: true });
  flyCourse(repeated, 0.6);
  assert.equal(repeated.result.record, true);
  assert.ok(loaded.best.time < initialRecord);
});

test('local progress round-trips collected items, partial instruments, position, tracking and rewards', () => {
  const p = freshProgress(),
    s = memoryStorage();
  for (let i = 0; i < 12; i++) collectGrain(p, i);
  for (let i = 0; i < 3; i++) readEcho(p, i);
  unlockArchive(p, '472');
  completeStation(p, 'stars');
  changeWater(p, 3);
  chooseStar(p, 2);
  turnMirror(p, 0);
  p.safe = [-10, 2.1, 25];
  p.tracked = 'echo1';
  p.sound = false;
  assert.equal(saveProgress(p, s), true);
  assert.deepEqual(loadProgress(s), p);
  s.setItem(SAVE_KEY, '{');
  assert.deepEqual(loadProgress(s), freshProgress());
  s.setItem(
    SAVE_KEY,
    JSON.stringify({
      grains: [0, 0, null, 72],
      safe: [null, 0, 0],
      mirrors: ['bad'],
      best: { time: 1, route: [] },
    })
  );
  const recovered = loadProgress(s);
  assert.deepEqual(recovered.grains, [0]);
  assert.deepEqual(recovered.safe, freshProgress().safe);
  assert.deepEqual(recovered.mirrors, freshProgress().mirrors);
  assert.equal(recovered.best, null);
  assert.equal(
    saveProgress(p, {
      setItem() {
        throw Error('storage unavailable');
      },
    }),
    false
  );
});

test('a stale tab keeps milestones, solved instruments, mirror configuration and the fastest replay', () => {
  const storage = memoryStorage();
  const a = loadProgress(storage),
    b = loadProgress(storage);
  a.instruments.wind = 7;
  for (const station of ['wind', 'water', 'stars']) completeStation(a, station);
  for (const i of [0, 1, 2]) readEcho(a, i);
  collectGrain(a, 0);
  unlockArchive(a, '472');
  lightDome(a);
  a.mirrors = [3, 3, 1, 1];
  a.mirrorSolved = true;
  flyCourse(launch(a));
  saveProgress(a, storage);
  collectGrain(b, 8);
  flyCourse(launch(b), 2);
  saveProgress(b, storage);
  const merged = loadProgress(storage);
  assert.deepEqual(new Set(merged.grains), new Set([0, 8]));
  assert.deepEqual(merged.stations, a.stations);
  assert.equal(merged.instruments.wind, 7);
  assert.ok(merged.archive && merged.ending && merged.mirrorSolved);
  assert.deepEqual(merged.mirrors, [3, 3, 1, 1]);
  assert.deepEqual(merged.best, a.best);
});

test('the complete ring course is flyable with the normal controls in the actual canyon', async () => {
  const { Scene } = await import('three');
  const { createWorld } = await import('../src/world.js');
  const { PhysicsWorld } = await import('../src/physics.js');
  const { Explorer } = await import('../src/explorer.js');
  const { Landmarks } = await import('../src/landmarks.js');
  const scene = new Scene(),
    world = createWorld(scene),
    physics = new PhysicsWorld(world.solids);
  const p = freshProgress(),
    explorer = new Explorer(physics, SITES.race.pos);
  new Landmarks(scene, physics).sync(p);
  const race = launch(p);
  for (let frame = 0; frame < 1800 && race.status === 'running'; frame++) {
    const [x, y, z] = RINGS[race.index],
      [nx, , nz] = ringNormal(race.index);
    const aheadX = x + nx * 1.1 - explorer.position.x,
      aheadZ = z + nz * 1.1 - explorer.position.z;
    const altitudeError = y - 0.9 - explorer.position.y - explorer.velocity.y * 0.21;
    explorer.update(
      1 / 60,
      {
        forward: 1,
        cameraYaw: Math.atan2(aheadX, -aheadZ),
        wing: frame === 0,
        lift: altitudeError > 0.3,
        dive: altitudeError < -0.65,
      },
      p
    );
    race.update(1 / 60, explorer.position, explorer);
  }
  assert.equal(race.status, 'success');
  assert.equal(race.index, 8);
  assert.ok(p.best.route.length > 50);
});
