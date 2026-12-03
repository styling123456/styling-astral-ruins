import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { PhysicsWorld, BODY_HEIGHT, BODY_RADIUS } from '../src/physics.js';
import { Explorer, createExplorerModel } from '../src/explorer.js';
import { BRIDGES, RINGS, SITES, THERMALS } from '../src/atlas.js';
import { Race, freshProgress, ringNormal } from '../src/expedition.js';
import { createWorld } from '../src/world.js';

function prism(x0, x1, z0, z1, bottom, top, tag = 'stone') {
  return {
    poly: [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    bottom,
    top,
    tag,
  };
}
const floor = prism(-80, 80, -80, 80, -2, 0, 'ground');
function near(a, b, tolerance = 0.002) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} expected ${b} within ${tolerance}`);
}

test('a wall blocks sprinting bodies and permits movement along the face', () => {
  const world = new PhysicsWorld([floor, prism(2, 2.1, -8, 8, 0, 5, 'wall')]);
  const body = { x: 0, y: 0, z: -2 };
  const result = world.move(body, 12, -0.1, 4);
  assert.equal(result.wall, true);
  assert.equal(result.grounded, true);
  near(body.x, 2 - BODY_RADIUS);
  near(body.z, 2);
  near(body.y, 0);
});

test('a high platform and each visible stair riser require clearance before entry', () => {
  const world = new PhysicsWorld([floor, prism(2, 3, -1, 1, 0, 0.55), prism(3, 5, -1, 1, 0, 1.1)]);
  const body = { x: 0, y: 0, z: 0 };
  world.move(body, 5, 0, 0);
  near(body.x, 2 - BODY_RADIUS);
  near(body.y, 0);
  world.move(body, 0, 0.44, 0);
  world.move(body, 3, 0, 0);
  near(body.x, 2 - BODY_RADIUS);
  world.move(body, 0, 0.16, 0);
  world.move(body, 0.8, 0, 0);
  assert.equal(world.move(body, 0, -2, 0).grounded, true);
  near(body.y, 0.55);
  world.move(body, 3, 0, 0);
  near(body.x, 3 - BODY_RADIUS);
  near(body.y, 0.55);
});

test('sloped land can be climbed and descended through both level seams', () => {
  const world = new PhysicsWorld([
    prism(-4, 0, -2, 2, -2, 0),
    prism(0, 4, -2, 2, -2, [0.5, 0, 0]),
    prism(4, 8, -2, 2, -2, 2),
  ]);
  const body = { x: -2, y: 0, z: 0 };
  let hit = world.move(body, 8, -0.15, 0);
  assert.deepEqual(hit, { grounded: true, ceiling: false, wall: false });
  near(body.x, 6);
  near(body.y, 2);
  hit = world.move(body, -8, -0.1, 0);
  assert.equal(hit.wall, false);
  near(body.x, -2);
  near(body.y, 0);
});

test('a ramp entered from its elevated side has a solid face', () => {
  const world = new PhysicsWorld([floor, prism(0, 5, -1, 1, 0, [0.5, 0, 0])]);
  const body = { x: 4, y: 0, z: 3 };
  assert.equal(world.move(body, 0, 0, -4).wall, true);
  near(body.z, 1 + BODY_RADIUS);
  near(body.y, 0);
});

test('a bridge buried inside a higher mesa cannot be followed through the side', () => {
  const bridge = prism(-3, 7, -1, 1, -0.25, 0, 'bridge');
  const mesa = prism(2, 9, -6, 6, -3, 2.4, 'mesa');
  const body = { x: -1, y: 0, z: 0 },
    world = new PhysicsWorld([bridge, mesa]);
  assert.equal(world.move(body, 12, -0.1, 0).wall, true);
  near(body.x, 2 - BODY_RADIUS);
  near(body.y, 0);
  body.y = 3;
  world.move(body, 5, -0.1, 0);
  world.move(body, 0, -5, 0);
  near(body.y, 2.4);
});

test('one cylinder footprint governs side, edge and rounded-corner landings', () => {
  const world = new PhysicsWorld([prism(0, 2, 0, 2, -2, 1)]);
  for (const [x, z] of [
    [2 + 0.9 * BODY_RADIUS, 1],
    [2 + 0.65 * BODY_RADIUS, 2 + 0.65 * BODY_RADIUS],
  ]) {
    const body = { x, y: 7, z };
    assert.equal(world.move(body, 0, -11, 0).grounded, true);
    near(body.y, 1);
    near(world.support(x, 1, z), 1);
  }
  const missesCorner = { x: 2 + 0.8 * BODY_RADIUS, y: 7, z: 2 + 0.8 * BODY_RADIUS };
  assert.equal(world.move(missesCorner, 0, -11, 0).grounded, false);
  near(missesCorner.y, -4);
});

test('roof undersides stop jumping from below and support landing from above', () => {
  const world = new PhysicsWorld([floor, prism(-2, 2, -2, 2, 2.4, 2.52, 'canopy')]);
  const body = { x: 0, y: 0, z: 0 };
  assert.equal(world.move(body, 0, 16, 0).ceiling, true);
  near(body.y, 2.4 - BODY_HEIGHT);
  body.y = 8;
  assert.equal(world.move(body, 0, -16, 0).grounded, true);
  near(body.y, 2.52);
});

test('a sloped tent uses the underside and top over the entire footprint', () => {
  const world = new PhysicsWorld([floor, prism(-3, 3, -2, 2, [0.24, 0.08, 2.6], [0.24, 0.08, 2.68])]);
  const body = { x: 0, y: 0, z: 0 };
  assert.equal(world.move(body, 0, 9, 0).ceiling, true);
  near(body.y, 2.6 - BODY_RADIUS * Math.hypot(0.24, 0.08) - BODY_HEIGHT);
  body.y = 9;
  world.move(body, 0, -11, 0);
  near(body.y, 2.68 + BODY_RADIUS * Math.hypot(0.24, 0.08));
});

test('ascending a ramp under a low canopy requires full headroom', () => {
  const world = new PhysicsWorld([
    prism(-3, 0, -1, 1, -1, 0),
    prism(0, 4, -1, 1, -1, [0.5, 0, 0]),
    prism(-2, 4, -1, 1, 2.35, 2.5),
  ]);
  const body = { x: -2, y: 0, z: 0 };
  const hit = world.move(body, 6, -0.1, 0);
  assert.equal(hit.wall, true);
  near(body.y + BODY_HEIGHT, 2.35);
  assert.ok(body.x < 1);
});

test('a single fast glide cannot tunnel through a thin rail or change polygon winding behavior', () => {
  const rail = prism(-4, 4, -0.009, 0.009, 0, 4, 'rail');
  rail.poly.reverse();
  const world = new PhysicsWorld([rail]);
  const body = { x: 0, y: 1, z: -12 };
  assert.equal(world.move(body, 0, 0.4, 30).wall, true);
  near(body.z, -0.009 - BODY_RADIUS);
  near(body.y, 1.4);
});

test('arch pillars and lintel block their own volumes while the central passage stays open', () => {
  const world = new PhysicsWorld([
    floor,
    prism(-2, -0.95, -0.25, 0.25, 0, 3),
    prism(0.95, 2, -0.25, 0.25, 0, 3),
    prism(-2, 2, -0.25, 0.25, 2.45, 3),
  ]);
  const body = { x: 0, y: 0, z: -3 };
  assert.equal(world.move(body, 0, 0, 6).wall, false);
  near(body.z, 3);
  body.x = 1.45;
  assert.equal(world.move(body, 0, 0, -6).wall, true);
  near(body.z, 0.25 + BODY_RADIUS);
});

test('an oblique wall lets a cylinder slide on the actual polygon edge', () => {
  const world = new PhysicsWorld([
    floor,
    {
      poly: [
        [0, -3],
        [0.1, -3.1],
        [5, 1.9],
        [4.9, 2],
      ],
      bottom: 0,
      top: 5,
      tag: 'diagonal wall',
    },
  ]);
  const body = { x: 1, y: 0, z: 2 };
  const hit = world.move(body, 0, 0, -6);
  assert.equal(hit.wall, true);
  assert.ok(body.x < 0.9);
  assert.ok(body.z > -4);
});

test('camera ray contracts at walls, roofs and the ground, and passes through a doorway', () => {
  const world = new PhysicsWorld([
    floor,
    prism(-2, -0.8, 2, 2.1, 0, 3),
    prism(0.8, 2, 2, 2.1, 0, 3),
    prism(-2, 2, 2, 2.1, 2.45, 3),
  ]);
  const forward = { x: 0, y: 0, z: 1 };
  near(world.cameraDistance({ x: 0, y: 1.5, z: 0 }, forward, 6), 6);
  near(world.cameraDistance({ x: 1.4, y: 1.5, z: 0 }, forward, 6), 1.78);
  near(world.cameraDistance({ x: 0, y: 2.7, z: 0 }, forward, 6), 1.78);
  near(world.cameraDistance({ x: 0, y: 1.5, z: 0 }, { x: 0, y: -1, z: 0 }, 6), 1.28);
});

test('rotating a mirror unregisters its old plate in every spatial grid cell', () => {
  const world = new PhysicsWorld([floor]),
    body = { x: 9, y: 0, z: -2 };
  const old = world.addSolid(prism(-11, 11, -0.05, 0.05, 0, 3, 'mirror'));
  assert.equal(world.move(body, 0, 0, 4).wall, true);
  world.removeSolid(old);
  world.addSolid(prism(-0.05, 0.05, -11, 11, 0, 3, 'mirror'));
  assert.equal(world.move(body, 0, 0, 4).wall, false);
  body.x = -3;
  body.z = 9;
  assert.equal(world.move(body, 6, 0, 0).wall, true);
});

function advance(player, seconds, input = {}, progress = {}) {
  for (let n = 0; n < Math.round(seconds * 60); n++) player.update(1 / 60, input, progress);
}

test('flight can launch from the ground but cannot lift through a low ceiling', () => {
  const world = new PhysicsWorld([floor, prism(-15, 15, -15, 15, 2.2, 2.34)]);
  const player = new Explorer(world, [0, 0, 0]);
  player.update(1 / 60, { wing: true, lift: true });
  assert.equal(player.flying, true);
  advance(player, 0.75, { lift: true });
  assert.ok(player.position.y > 0);
  assert.ok(player.position.y + BODY_HEIGHT <= 2.201);
});

test('a third grain unlocks one airborne jump per landing', () => {
  for (const length of [2, 3]) {
    const player = new Explorer(new PhysicsWorld([floor]), [0, 0, 0]);
    const progress = { grains: Array.from({ length }, (_, i) => i) };
    player.update(1 / 60, { jump: true }, progress);
    advance(player, 0.4, {}, progress);
    assert.ok(player.velocity.y < 2);
    player.update(1 / 60, { jump: true }, progress);
    if (length === 2) assert.ok(player.velocity.y < 2);
    else {
      assert.ok(player.velocity.y > 7);
      advance(player, 0.3, {}, progress);
      player.update(1 / 60, { jump: true }, progress);
      assert.ok(player.velocity.y < 3);
      advance(player, 2, {}, progress);
      assert.equal(player.grounded, true);
      assert.equal(player.jumps, 0);
    }
  }
});

test('wings steer, climb, dive, consume energy and refill in rising air', () => {
  const world = new PhysicsWorld([floor]);
  const player = new Explorer(world, [0, 8, 0]);
  player.update(1 / 60, { wing: true, forward: 1, lift: true, cameraYaw: Math.PI / 2 });
  advance(player, 1, { forward: 1, lift: true, cameraYaw: Math.PI / 2 });
  assert.ok(player.position.x > 5 && player.position.y > 12 && player.energy < 95);
  const peak = player.position.y;
  advance(player, 1, { forward: 1, dive: true, cameraYaw: Math.PI / 2 });
  assert.ok(player.position.y < peak - 3);
  const [x, y, z] = THERMALS[0];
  player.setPosition([x, y + 3, z]);
  player.energy = 15;
  player.update(1 / 60, { wing: true });
  advance(player, 0.28);
  assert.equal(player.inThermal, true);
  assert.ok(player.energy > 15 && player.position.y > y + 3);
  player.update(1 / 60, {}, { mirrorSolved: true });
  assert.equal(player.maxEnergy, 140);
});

test('energy depletion folds the wings and falling out restores the last supported feet', () => {
  const island = prism(-2, 2, -2, 2, -2, 0);
  const player = new Explorer(new PhysicsWorld([island]), [0, 0, 0]);
  advance(player, 0.18, { right: 1 });
  const safe = player.safe.slice();
  player.setPosition([8, 6, 0]);
  player.energy = 8.1;
  player.update(1 / 60, { wing: true });
  advance(player, 1.1, { lift: true });
  assert.equal(player.flying, false);
  player.position.set(15, -24, 5);
  player.update(1 / 60, {});
  assert.equal(player.respawned, true);
  near(player.position.x, safe[0]);
  near(player.position.y, safe[1]);
  near(player.position.z, safe[2]);
  assert.equal(player.energy, 100);
});

test('avatar and ghost animate with visible wing geometry and an archive livery', () => {
  for (const ghost of [false, true]) {
    const { group, animate } = createExplorerModel({ ghost });
    animate(0.1, { state: 'walk', speed: 4, yaw: Math.PI / 2 });
    near(group.rotation.y, -Math.PI / 2);
    const wings = [];
    group.traverse((o) => {
      if (o.isMesh && o.material.color.getHexString() === '49cbbc') wings.push(o);
    });
    assert.equal(wings.length, 2);
    const folded = wings[0].parent.scale.x;
    animate(0.8, { state: 'fly', archive: true });
    assert.ok(wings[0].parent.scale.x > folded * 2);
    assert.equal(wings[0].material.color.getHexString(), 'e7a2d6');
  }
});

test('continuous player steering, lift and dive fly all eight gates in the generated world', () => {
  const physics = new PhysicsWorld(createWorld(new Scene()).solids);
  const progress = freshProgress(),
    race = new Race(progress);
  const player = new Explorer(physics, SITES.race.pos);
  assert.equal(race.start(player.position), true);
  race.update(3, player.position, player);
  for (let i = 0; i < 1800 && race.status === 'running'; i++) {
    const [x, y, z] = RINGS[race.index],
      [nx, , nz] = ringNormal(race.index);
    const p = player.position,
      heightError = y - 0.9 - p.y - player.velocity.y * 0.22;
    const heading = Math.atan2(x + nx * 1.8 - p.x, -(z + nz * 1.8 - p.z));
    player.update(
      1 / 60,
      {
        forward: 1,
        cameraYaw: heading,
        lift: heightError > 0.12,
        dive: heightError < -0.65,
        wing: i === 0,
      },
      progress
    );
    race.update(1 / 60, p, player);
  }
  assert.equal(race.status, 'success');
  assert.equal(race.index, 8);
  assert.ok(progress.best.route.length > 50);
});

test('the five actual bridge entrances and their central passages are open both ways', () => {
  const physics = new PhysicsWorld(createWorld(new Scene()).solids);
  for (const { from, to } of BRIDGES) {
    for (const [start, end] of [
      [from, to],
      [to, from],
    ]) {
      const feet = { x: start[0], y: 0, z: start[1] };
      const hit = physics.move(feet, end[0] - feet.x, -0.1, end[1] - feet.z);
      assert.equal(hit.wall, false);
      assert.equal(hit.grounded, true);
      near(feet.x, end[0]);
      near(feet.z, end[1]);
      near(feet.y, 0);
    }
  }
});

test('crossing the map boundary on solid ground returns to the last in-bounds checkpoint', () => {
  const floor = prism(85, 110, -3, 3, -2, 0);
  const player = new Explorer(new PhysicsWorld([floor]), [104.1, 0, 0]);
  for (let i = 0; i < 100; i++) {
    player.update(1 / 60, { right: 1, sprint: true });
    if (player.respawned) break;
  }
  assert.equal(player.respawned, true);
  assert.ok(player.position.x >= 104.1 && player.position.x < 104.7);
  near(player.position.z, 0);
});
