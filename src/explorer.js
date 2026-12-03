import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPAWN, THERMALS } from './atlas.js';

const ORANGE = '#e67336',
  SUN = '#f19c56',
  RED = '#af4b2d',
  CANVAS = '#e7d9ad';
const CREAM = '#f6e8c8',
  DARK = '#293f43',
  RUBBER = '#293438',
  LEATHER = '#84523a';
const COPPER = '#cb8d4c',
  TEAL = '#6ce3d0';
const sin = Math.sin,
  cos = Math.cos;

export function createExplorerModel({ ghost = false } = {}) {
  const group = new THREE.Group();
  const bone = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const matte = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.77,
    metalness: 0.12,
    transparent: ghost,
    opacity: ghost ? 0.38 : 1,
    depthWrite: !ghost,
  });
  const glass = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.18,
    metalness: 0.32,
    transparent: ghost,
    opacity: ghost ? 0.4 : 1,
    depthWrite: !ghost,
  });
  const buckets = new Map();
  const compose = new THREE.Matrix4(),
    rotation = new THREE.Quaternion();
  const add = (
    parent,
    geo,
    color,
    x,
    y,
    z,
    sx = 1,
    sy = 1,
    sz = 1,
    rx = 0,
    ry = 0,
    rz = 0,
    material = matte
  ) => {
    rotation.setFromEuler(new THREE.Euler(rx, ry, rz));
    compose.compose(new THREE.Vector3(x, y, z), rotation, new THREE.Vector3(sx, sy, sz));
    geo.applyMatrix4(compose);
    if (geo.index) {
      const original = geo;
      geo = original.toNonIndexed();
      original.dispose();
    }
    const tint = new THREE.Color(color);
    if (ghost) tint.lerp(new THREE.Color('#81fff2'), 0.78);
    const values = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) {
      values[i] = tint.r;
      values[i + 1] = tint.g;
      values[i + 2] = tint.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(values, 3));
    if (!buckets.has(parent)) buckets.set(parent, new Map());
    const materials = buckets.get(parent);
    if (!materials.has(material)) materials.set(material, []);
    materials.get(material).push(geo);
  };
  const box = (parent, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, mat) =>
    add(parent, new THREE.BoxGeometry(1, 1, 1), c, x, y, z, w, h, d, rx, ry, rz, mat);
  const orb = (parent, c, x, y, z, w, h, d, mat) =>
    add(parent, new THREE.SphereGeometry(1, 14, 8), c, x, y, z, w, h, d, 0, 0, 0, mat);
  const tube = (parent, c, x, y, z, rt, rb, height, rx = 0, ry = 0, rz = 0) =>
    add(parent, new THREE.CylinderGeometry(rt, rb, height, 12), c, x, y, z, 1, 1, 1, rx, ry, rz);

  const body = bone(group),
    head = bone(body, 0, 1.52, 0),
    legs = [],
    arms = [];
  // Boots, articulated knees and the suit's contrasting pressure seals.
  for (const side of [-1, 1]) {
    const hip = bone(body, side * 0.139, 0.716, 0);
    const knee = bone(hip, 0, -0.31, 0);
    orb(hip, RED, 0, -0.055, 0, 0.135, 0.113, 0.132);
    tube(hip, ORANGE, 0, -0.162, 0, 0.122, 0.096, 0.26);
    box(hip, LEATHER, side * 0.106, -0.14, 0.012, 0.038, 0.11, 0.13);
    orb(knee, DARK, 0, 0, 0, 0.105, 0.112, 0.11);
    box(knee, CANVAS, 0, 0.012, -0.074, 0.156, 0.099, 0.075, -0.18);
    tube(knee, ORANGE, 0, -0.136, 0.004, 0.098, 0.085, 0.193);
    tube(knee, SUN, 0, -0.202, 0.004, 0.097, 0.093, 0.052);
    tube(knee, RUBBER, 0, -0.249, 0.004, 0.09, 0.092, 0.056);
    orb(knee, LEATHER, 0, -0.301, -0.032, 0.112, 0.085, 0.173);
    box(knee, RUBBER, 0, -0.355, -0.043, 0.21, 0.042, 0.305);
    box(knee, CANVAS, 0, -0.285, -0.157, 0.159, 0.041, 0.077, -0.21);
    legs.push({ side, hip, knee });
  }
  orb(body, RED, 0, 0.734, 0, 0.247, 0.145, 0.17);
  orb(body, ORANGE, 0, 1.046, -0.005, 0.287, 0.316, 0.214);
  tube(body, DARK, 0, 0.838, 0, 0.259, 0.247, 0.074);
  box(body, COPPER, 0, 0.838, -0.203, 0.08, 0.06, 0.036);
  box(body, LEATHER, -0.197, 0.833, -0.102, 0.099, 0.1, 0.106);
  box(body, LEATHER, 0.197, 0.833, -0.102, 0.1, 0.107, 0.104);
  box(body, CANVAS, 0, 1.175, -0.159, 0.349, 0.139, 0.079, -0.13);
  for (const side of [-1, 1]) {
    box(body, CANVAS, side * 0.176, 1.044, -0.161, 0.049, 0.327, 0.047, -0.09, 0, side * -0.14);
    box(body, COPPER, side * 0.171, 1.125, -0.199, 0.063, 0.044, 0.023);
    const shoulder = bone(body, side * 0.268, 1.194, 0.008);
    const elbow = bone(shoulder, side * 0.031, -0.227, 0);
    orb(shoulder, SUN, 0, 0, 0, 0.125, 0.13, 0.13);
    tube(shoulder, ORANGE, side * 0.018, -0.127, 0, 0.094, 0.083, 0.187);
    box(shoulder, CREAM, side * 0.09, -0.083, 0, 0.024, 0.074, 0.091, 0, 0, side * -0.15);
    box(shoulder, '#478e89', side * 0.106, -0.082, 0, 0.008, 0.034, 0.047);
    orb(elbow, DARK, 0, 0, 0, 0.079, 0.078, 0.077);
    tube(elbow, ORANGE, 0, -0.104, -0.012, 0.079, 0.066, 0.149, -0.11);
    tube(elbow, CANVAS, 0, -0.172, -0.02, 0.073, 0.073, 0.047);
    orb(elbow, RUBBER, 0, -0.227, -0.031, 0.074, 0.085, 0.085);
    orb(elbow, LEATHER, -side * 0.051, -0.218, -0.064, 0.035, 0.05, 0.04);
    arms.push({ side, shoulder, elbow });
  }
  box(body, DARK, -0.038, 1.102, -0.216, 0.129, 0.094, 0.036);
  box(body, TEAL, -0.05, 1.119, -0.238, 0.072, 0.016, 0.01);
  box(body, COPPER, -0.052, 1.088, -0.238, 0.054, 0.009, 0.01);
  tube(body, DARK, 0, 1.303, 0.004, 0.178, 0.201, 0.088);
  tube(body, COPPER, 0, 1.322, 0.004, 0.187, 0.183, 0.025);
  // Ceramic helmet with a smoked-glass face and a stepped rear service hatch.
  orb(head, CREAM, 0, 0.012, 0.011, 0.312, 0.265, 0.283);
  orb(head, LEATHER, 0, -0.002, -0.081, 0.285, 0.19, 0.222);
  orb(head, '#25474d', 0, 0.005, -0.099, 0.278, 0.172, 0.218, glass);
  box(head, '#77b9b4', -0.116, 0.062, -0.286, 0.093, 0.014, 0.014, -0.16, -0.36, -0.12, glass);
  box(head, '#9bd7ca', -0.052, 0.07, -0.303, 0.033, 0.011, 0.011, -0.08, -0.16, -0.08, glass);
  box(head, '#608887', 0.125, -0.033, -0.283, 0.076, 0.009, 0.014, 0, 0.4, 0.12, glass);
  box(head, COPPER, 0, 0.25, 0.011, 0.053, 0.016, 0.115);
  box(head, CANVAS, 0, 0.1, 0.261, 0.125, 0.14, 0.028, -0.32);
  box(head, COPPER, 0, 0.079, 0.278, 0.075, 0.026, 0.018, -0.32);
  tube(head, CANVAS, 0, -0.148, 0.014, 0.254, 0.221, 0.05);
  for (const side of [-1, 1]) {
    tube(head, LEATHER, side * 0.279, -0.011, 0.021, 0.084, 0.084, 0.043, 0, 0, Math.PI / 2);
    tube(head, CANVAS, side * 0.304, -0.011, 0.021, 0.066, 0.066, 0.022, 0, 0, Math.PI / 2);
    tube(head, COPPER, side * 0.32, -0.011, 0.021, 0.035, 0.035, 0.012, 0, 0, Math.PI / 2);
  }
  tube(head, DARK, -0.25, 0.135, 0.061, 0.012, 0.019, 0.151, 0, 0, 0.13);
  orb(head, TEAL, -0.263, 0.209, 0.061, 0.016, 0.022, 0.015);
  // The rear reads at gameplay distance: twin oxygen cells and a bright pack.
  box(body, LEATHER, 0, 1.013, 0.176, 0.372, 0.454, 0.193, -0.035);
  box(body, CANVAS, 0, 1.02, 0.265, 0.305, 0.342, 0.102);
  box(body, DARK, 0, 1.025, 0.323, 0.19, 0.132, 0.023);
  box(body, TEAL, 0, 1.047, 0.337, 0.113, 0.015, 0.011);
  box(body, COPPER, 0, 1.004, 0.337, 0.08, 0.017, 0.011);
  box(body, SUN, 0, 0.839, 0.282, 0.274, 0.061, 0.082);
  for (const side of [-1, 1]) {
    tube(body, '#609894', side * 0.195, 1.021, 0.209, 0.059, 0.059, 0.282);
    tube(body, COPPER, side * 0.195, 1.16, 0.209, 0.05, 0.061, 0.043);
    tube(body, LEATHER, side * 0.195, 0.902, 0.209, 0.063, 0.057, 0.053);
  }
  const scarf = bone(body, 0.102, 1.289, 0.153);
  box(scarf, '#cc6237', 0.046, -0.017, 0.08, 0.109, 0.047, 0.209, -0.22, -0.31, -0.2);
  box(scarf, SUN, 0.099, -0.061, 0.202, 0.083, 0.03, 0.162, 0.43, -0.43, -0.19);

  // Flexible delta sails fold into the pack. Each half has its own slatted
  // canopy, leading edge and three radial ribs, all sharing the same hinge.
  const sails = [
    new THREE.MeshStandardMaterial({
      color: '#49cbbc',
      emissive: '#0b6259',
      emissiveIntensity: 0.32,
      roughness: 0.4,
      metalness: 0.14,
      transparent: true,
      opacity: ghost ? 0.22 : 0.69,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    new THREE.MeshStandardMaterial({
      color: '#b2f4d9',
      emissive: '#248f82',
      emissiveIntensity: 0.34,
      roughness: 0.38,
      transparent: true,
      opacity: ghost ? 0.25 : 0.79,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  ];
  const rigging = new THREE.MeshStandardMaterial({
    color: '#89e9d2',
    emissive: '#13685c',
    emissiveIntensity: 0.55,
    metalness: 0.38,
    roughness: 0.34,
    transparent: ghost,
    opacity: ghost ? 0.4 : 1,
  });
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = bone(body, side * 0.135, 1.095, 0.279);
    const points = [
      [0.0, 0.03, 0.0],
      [0.87, 0.19, -0.065],
      [1.91, 0.205, 0.12],
      [1.42, 0.045, 0.53],
      [1.16, -0.025, 0.63],
      [0.96, 0.02, 0.51],
      [0.66, -0.09, 0.78],
      [0.27, -0.14, 0.63],
    ].map(([x, y, z]) => new THREE.Vector3(side * x, y, z));
    for (const [material, indices] of [
      [sails[0], [0, 1, 5, 1, 2, 3, 1, 3, 5, 0, 5, 6, 0, 6, 7]],
      [sails[1], [3, 4, 5]],
    ]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          indices.flatMap((i) => points[i].toArray()),
          3
        )
      );
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      mesh.renderOrder = 1;
      wing.add(mesh);
    }
    const rods = [];
    for (const [from, to, rad] of [
      [0, 1, 0.028],
      [1, 2, 0.02],
      [0, 3, 0.012],
      [0, 5, 0.014],
      [0, 6, 0.012],
      [0, 7, 0.014],
    ]) {
      const a = points[from],
        b = points[to],
        diff = b.clone().sub(a);
      const g = new THREE.CylinderGeometry(rad * 0.65, rad, diff.length(), 5);
      g.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize())
      );
      const mid = a.clone().lerp(b, 0.5);
      g.translate(mid.x, mid.y, mid.z);
      rods.push(g);
    }
    wing.add(new THREE.Mesh(mergeGeometries(rods), rigging));
    rods.forEach((g) => g.dispose());
    wings.push({ side, wing });
  }
  for (const [parent, materials] of buckets)
    for (const [material, pieces] of materials) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
      mesh.castShadow = !ghost;
      mesh.receiveShadow = !ghost;
      parent.add(mesh);
      pieces.forEach((g) => g.dispose());
    }
  let phase = 0,
    time = 0,
    spread = 0,
    lastArchive = null;
  function animate(dt, { state = 'idle', speed = 0, yaw, archive = false, flying = false } = {}) {
    const flight = flying || state === 'fly' || state === 'flying';
    const inAir = flight || state === 'jump' || state === 'jumping';
    const running = state === 'run' || state === 'running';
    const moving = running || state === 'walk' || state === 'walking';
    const blend = 1 - Math.exp(-dt * 13);
    spread += ((flight ? 1 : 0) - spread) * blend;
    time += dt;
    phase += dt * (moving ? Math.min(15, 5.5 + speed * 0.94) : 2.3);
    if (Number.isFinite(yaw)) group.rotation.y = -yaw;
    body.position.y = moving
      ? Math.abs(sin(phase)) * (running ? 0.053 : 0.031)
      : 0.007 * (1 + sin(time * 2.1));
    body.rotation.x = THREE.MathUtils.lerp(
      body.rotation.x,
      flight ? -0.43 : running ? -0.105 : inAir ? -0.065 : 0,
      blend
    );
    body.rotation.z = moving ? 0.025 * cos(phase) : flight ? 0.024 * sin(time * 2.6) : 0;
    head.rotation.x = flight ? 0.34 : running ? 0.08 : 0.024 * sin(time * 1.8);
    head.rotation.y = moving || inAir ? 0.035 * cos(phase) : 0.13 * sin(time * 0.62);
    scarf.rotation.x = -0.14 - 0.21 * spread + 0.12 * sin(time * (flight ? 13 : 5));
    for (const { side, hip, knee } of legs) {
      const swing = side * sin(phase);
      const front = flight
        ? -0.59 + side * 0.1
        : inAir
          ? side * 0.32
          : moving
            ? swing * (running ? 0.84 : 0.52)
            : 0;
      const bend = flight
        ? -0.32
        : inAir
          ? -0.61
          : moving
            ? -0.12 - Math.max(0, -swing) * (running ? 0.9 : 0.53)
            : -0.06;
      hip.rotation.x += (front - hip.rotation.x) * blend;
      knee.rotation.x += (bend - knee.rotation.x) * blend;
    }
    for (const { side, shoulder, elbow } of arms) {
      const swing = -side * sin(phase);
      const out = flight ? 0.94 : inAir ? 0.47 : 0.085;
      shoulder.rotation.z += (side * out - shoulder.rotation.z) * blend;
      const fore = flight
        ? -0.18
        : inAir
          ? 0.22
          : moving
            ? swing * (running ? 0.77 : 0.38)
            : 0.055 * sin(time * 1.4);
      shoulder.rotation.x += (fore - shoulder.rotation.x) * blend;
      elbow.rotation.x += ((running ? 0.99 : flight ? 0.22 : 0.33) - elbow.rotation.x) * blend;
    }
    for (const { side, wing } of wings) {
      wing.scale.setScalar(0.25 + spread * 0.75);
      wing.rotation.y = -side * 1.18 * (1 - spread);
      wing.rotation.z = side * (-1.15 * (1 - spread) + spread * 0.065 * sin(time * 3.6));
    }
    if (lastArchive !== archive) {
      sails[0].color.set(archive ? '#e7a2d6' : '#49cbbc');
      sails[0].emissive.set(archive ? '#8e4c75' : '#0b6259');
      sails[1].color.set(archive ? '#ffe298' : '#b2f4d9');
      rigging.color.set(archive ? '#ffd378' : '#89e9d2');
      rigging.emissive.set(archive ? '#a05b25' : '#13685c');
      lastArchive = archive;
    }
  }
  animate(0);
  return { group, animate };
}

function angleTowards(angle, target, rate, dt) {
  return angle + Math.atan2(sin(target - angle), cos(target - angle)) * (1 - Math.exp(-rate * dt));
}

function safeCheckpoint(x, y, z) {
  return Math.abs(x) < 104.7 && z > -107.7 && z < 94.7 && y >= -21 && y < 150;
}

export class Explorer {
  constructor(physics, start = SPAWN) {
    this.physics = physics;
    const avatar = createExplorerModel();
    this.model = avatar.group;
    this.animate = avatar.animate;
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.maxEnergy = 100;
    this.energy = 100;
    this.state = 'idle';
    this.safe = [...SPAWN];
    this.speed = 0;
    this.inThermal = false;
    this.respawned = false;
    this.setPosition(safeCheckpoint(...start) ? start : SPAWN);
  }

  setPosition([x, y, z]) {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.flying = false;
    this.launchTime = 0;
    this.grounded = Math.abs(y - this.physics.support(x, y, z)) < 0.0001;
    this.jumps = this.grounded ? 0 : 1;
    if (this.grounded && safeCheckpoint(x, y, z)) this.safe = [x, y, z];
    this.model.position.copy(this.position);
  }

  update(dt, input = {}, progress = {}) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const duration = Math.min(dt, 0.2),
      count = Math.ceil(duration / (1 / 40)),
      h = duration / count;
    const max = progress.mirrorSolved ? 140 : 100;
    this.energy = Math.min(max, this.energy + Math.max(0, max - this.maxEnergy));
    this.maxEnergy = max;
    this.respawned = false;
    const doubleJump = (progress.grains?.length || 0) >= 3;
    for (let i = 0; i < count; i++) this.step(h, input, doubleJump, i === 0);
    const p = this.position;
    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.state = this.flying
      ? 'fly'
      : !this.grounded
        ? 'jump'
        : this.speed > 6.2
          ? 'run'
          : this.speed > 0.23
            ? 'walk'
            : 'idle';
    this.model.position.copy(p);
    this.animate(duration, {
      state: this.state,
      speed: this.speed,
      yaw: this.yaw,
      archive: !!progress.archive,
    });
  }

  step(dt, input, doubleJump, actions) {
    const p = this.position,
      v = this.velocity;
    const yaw = input.cameraYaw || 0,
      forward = input.forward || 0,
      right = input.right || 0;
    const mag = Math.hypot(forward, right),
      strength = Math.min(1, mag);
    const heading = yaw + Math.atan2(right, forward);
    this.inThermal = THERMALS.some(
      ([x, y, z]) => p.y > y - 1.6 && p.y < y + 26 && (p.x - x) ** 2 + (p.z - z) ** 2 < 4.4 ** 2
    );
    if (actions && input.wing) {
      if (this.flying) {
        this.flying = false;
        this.launchTime = 0;
      } else if (this.energy >= 8) {
        this.flying = true;
        this.launchTime = this.grounded ? 0.53 : 0;
        if (this.grounded) v.y = 8.2;
        this.grounded = false;
        this.jumps = Math.max(1, this.jumps);
        this.energy -= 3;
      }
    }
    if (!this.flying && actions && input.jump && (this.grounded || (doubleJump && this.jumps < 2))) {
      v.y = this.grounded ? 8.9 : 8.5;
      this.jumps = this.grounded ? 1 : 2;
      this.grounded = false;
    }
    if (this.flying) {
      if (strength > 0.06) this.yaw = angleTowards(this.yaw, heading, 5.3, dt);
      const dive = !!input.dive,
        lift = !!input.lift;
      const speed = dive ? 16.2 : lift ? 9 : 11.7;
      const accel = 1 - Math.exp(-dt * 6);
      v.x += (sin(this.yaw) * speed - v.x) * accel;
      v.z += (-cos(this.yaw) * speed - v.z) * accel;
      this.launchTime = Math.max(0, this.launchTime - dt);
      const climb = this.launchTime > 0 ? 7.4 : dive ? -7.7 : lift ? 6.5 : -0.8;
      const vertical = this.inThermal && !dive ? Math.max(6.2, climb) : climb;
      v.y += (vertical - v.y) * (1 - Math.exp(-dt * 4.5));
      this.energy = THREE.MathUtils.clamp(
        this.energy + dt * (this.inThermal ? 18 : lift ? -6 : dive ? -2 : -3),
        0,
        this.maxEnergy
      );
      if (!this.energy) {
        this.flying = false;
        this.launchTime = 0;
      }
    } else {
      const speed = (input.sprint ? 9.2 : 5.2) * strength;
      if (strength > 0.04) this.yaw = angleTowards(this.yaw, heading, 13, dt);
      const accel = 1 - Math.exp(-dt * (this.grounded ? 20 : 6.5));
      v.x += (sin(heading) * speed - v.x) * accel;
      v.z += (-cos(heading) * speed - v.z) * accel;
      if (this.inThermal && !this.grounded) v.y += (4.7 - v.y) * (1 - Math.exp(-dt * 2.5));
      else v.y = Math.max(-32, v.y - 20 * dt);
      if (this.grounded || this.inThermal)
        this.energy = Math.min(this.maxEnergy, this.energy + dt * (this.inThermal ? 20 : 10));
    }
    const hit = this.physics.move(p, v.x * dt, v.y * dt, v.z * dt);
    if (hit.ceiling) {
      v.y = Math.min(0, v.y);
      this.launchTime = 0;
    }
    if (hit.grounded && v.y <= 0) {
      v.y = 0;
      this.flying = false;
      this.jumps = 0;
      this.grounded = true;
      if (safeCheckpoint(p.x, p.y, p.z)) this.safe = [p.x, p.y, p.z];
    } else {
      this.grounded = false;
      this.jumps = Math.max(this.jumps, 1);
    }
    if (p.y < -22 || Math.abs(p.x) > 105 || p.z < -108 || p.z > 95) {
      this.setPosition(this.safe);
      this.energy = this.maxEnergy;
      this.respawned = true;
    }
  }
}
