import * as THREE from 'three';
import { GRAINS, MEMORIES, MIRRORS, EMITTER, RECEIVER, RINGS, THERMALS } from './atlas.js';
import {
  traceMirrors,
  mirrorTangent,
  MIRROR_HALF_WIDTH,
  RING_RADIUS,
  ringNormal,
} from './expedition.js';
import { createExplorerModel } from './explorer.js';

const v = new THREE.Vector3(),
  up = new THREE.Vector3(0, 1, 0);
const unlit = (color, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
    side: THREE.DoubleSide,
  });
const painted = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, flatShading: true });
const warm = painted(0x98714b),
  pale = painted(0xdac198),
  dark = painted(0x485750);
const glow = unlit(0xffde88),
  aqua = unlit(0xb8ffdd),
  lavender = unlit(0xd0bef2);
function mesh(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function beam(parent, a, b, width, mat) {
  const d = new THREE.Vector3(...b).sub(v.set(...a)),
    m = mesh(parent, new THREE.CylinderGeometry(width, width, d.length(), 6), mat, 0, 0, 0);
  m.position.set(...a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(up, d.normalize());
  return m;
}
function circlePoly(x, z, r, n = 10) {
  return Array.from({ length: n }, (_, i) => [
    x + r * Math.sin((i * 2 * Math.PI) / n),
    z + r * Math.cos((i * 2 * Math.PI) / n),
  ]);
}
function drum(parent, physics, x, z, y, h, r, mat, tag, n = 10) {
  const m = mesh(parent, new THREE.CylinderGeometry(r, r, h, n), mat, x, y + h / 2, z);
  physics.addSolid({ poly: circlePoly(x, z, r, n), bottom: y, top: y + h, tag });
  return m;
}
function ringPlane(parent, r, tube, mat, pos, normal) {
  const m = mesh(parent, new THREE.TorusGeometry(r, tube, 6, 56), mat, ...pos);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal));
  return m;
}
export class Landmarks {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.dust = GRAINS.map(([x, y, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      this.root.add(g);
      const shell = mesh(g, new THREE.OctahedronGeometry(0.31), glow, 0, 0, 0);
      shell.scale.set(0.78, 1.75, 0.78);
      const hoop = ringPlane(g, 0.4, 0.015, unlit(0xffdc85, 0.82), [0, 0, 0], [0.32, 0.78, 0.51]);
      hoop.rotation.z = i * 0.32;
      for (let j = 0; j < 3; j++)
        mesh(
          g,
          new THREE.OctahedronGeometry(0.052),
          glow,
          Math.sin(j * 2) * 0.4,
          0.15 * j - 0.25,
          Math.cos(j * 2) * 0.4
        );
      return g;
    });
    this.echoes = MEMORIES.map(({ pos: [x, , z] }) => {
      drum(this.root, physics, x, z, 0, 0.35, 0.6, dark, '记忆碑底座', 6);
      drum(this.root, physics, x, z, 0.35, 0.75, 0.27, warm, '记忆碑铜柱', 6);
      const gem = mesh(this.root, new THREE.OctahedronGeometry(0.29), lavender, x, 1.44, z);
      gem.scale.y = 1.65;
      return ringPlane(this.root, 0.49, 0.027, unlit(0xcbb6f8, 0.78), [x, 1.44, z], [0, 0.18, 1]);
    });
    this.rings = RINGS.map((pos, i) => {
      const material = unlit(0xf5d899, 0.58);
      const group = new THREE.Group();
      this.root.add(group);
      const rim = ringPlane(group, RING_RADIUS, 0.092, material, pos, ringNormal(i));
      const ticks = new THREE.Group();
      rim.add(ticks);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          diamond = mesh(
            ticks,
            new THREE.OctahedronGeometry(0.15),
            material,
            Math.sin(a) * RING_RADIUS,
            Math.cos(a) * RING_RADIUS,
            0
          );
        diamond.scale.set(0.86, 1.65, 0.65);
        diamond.rotation.z = -a;
      }
      return { group, material, ticks };
    });
    this.currents = THERMALS.map(([x, y, z]) => {
      const ground = physics.support(x, 1, z),
        start = Number.isFinite(ground) ? Math.max(y, ground + 0.06) : y;
      const g = new THREE.Group();
      g.position.set(x, start, z);
      this.root.add(g);
      for (let j = 0; j < 3; j++) {
        const points = [];
        for (let k = 0; k <= 32; k++) {
          const t = k / 32,
            a = t * 6.8 + j * 2.09;
          points.push(
            new THREE.Vector3(Math.cos(a) * (2 + t * 0.8), t * 10, Math.sin(a) * (2 + t * 0.8))
          );
        }
        g.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(points),
            new THREE.LineBasicMaterial({ color: 0xb6eee1, transparent: true, opacity: 0.5 })
          )
        );
      }
      return g;
    });
    this.mirrorGroups = [];
    this.handles = [];
    this.mirrorSignature = '';
    for (const [x, y, z] of MIRRORS) {
      drum(this.root, physics, x, z, 0, 0.3, 1.02, pale, '反射镜石台');
      drum(this.root, physics, x, z, 0.3, 0.17, 0.79, warm, '反射镜铜圈');
      drum(this.root, physics, x, z, 0.47, 0.68, 0.2, dark, '反射镜支柱');
      const g = new THREE.Group();
      g.position.set(x, y, z);
      this.root.add(g);
      mesh(g, new THREE.BoxGeometry(MIRROR_HALF_WIDTH * 2, 1.2, 0.15), warm, 0, 0, 0);
      const face = painted(0x83bdba);
      face.metalness = 0.35;
      face.roughness = 0.22;
      mesh(g, new THREE.BoxGeometry(1.54, 1, 0.16), face, 0, 0, 0);
      for (const side of [-1, 1])
        beam(g, [-0.62, -0.26, 0.085 * side], [0.32, 0.35, 0.085 * side], 0.012, aqua);
      this.mirrorGroups.push(g);
    }
    for (const [pos, receiver] of [
      [EMITTER, false],
      [RECEIVER, true],
    ]) {
      const [x, y, z] = pos;
      drum(this.root, physics, x, z, 0, 0.45, 0.87, pale, '折光机关基座');
      drum(this.root, physics, x, z, 0.45, 0.64, 0.48, warm, '折光机关');
      const core = mesh(
        this.root,
        new THREE.IcosahedronGeometry(0.59, 0),
        receiver ? aqua : glow,
        x,
        y,
        z
      );
      physics.addSolid({
        poly: circlePoly(x, z, 0.54, 8),
        bottom: y - 0.54,
        top: y + 0.54,
        tag: '折光晶核',
      });
      if (receiver) this.core = core;
    }
    this.beams = new THREE.Group();
    this.root.add(this.beams);
    this.scan = ringPlane(scene, 1, 0.009, unlit(0xa5ffe8, 0.9), [0, 0, 0], [0, 1, 0]);
    this.scan.visible = false;
    this.scanAge = 10;
    this.scanSphere = mesh(
      scene,
      new THREE.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      unlit(0x8dfae7, 0.065),
      0,
      0,
      0
    );
    this.scanSphere.visible = false;
    this.beacon = new THREE.Group();
    this.beacon.position.set(5, 15, -11);
    scene.add(this.beacon);
    mesh(this.beacon, new THREE.CylinderGeometry(0.22, 0.36, 78, 10), unlit(0xffe8a2, 0.8), 0, 39, 0);
    mesh(this.beacon, new THREE.CylinderGeometry(0.7, 1.1, 78, 16), unlit(0xffedba, 0.17), 0, 39, 0);
    const stars = [];
    for (let i = 0; i < 100; i++) {
      const a = i * 2.4,
        r = 0.7 + (i % 13) / 3;
      stars.push(Math.cos(a) * r, 1 + (i % 31) * 0.57, Math.sin(a) * r);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    this.sparks = new THREE.Points(
      geom,
      new THREE.PointsMaterial({ color: 0xffe39a, size: 0.16, transparent: true, opacity: 0.92 })
    );
    this.beacon.add(this.sparks);
    this.ghost = createExplorerModel({ ghost: true });
    scene.add(this.ghost.group);
    this.ghost.group.visible = false;
  }
  sync(progress) {
    this.dust.forEach((g, i) => (g.visible = !progress.grains.includes(i)));
    const signature = progress.mirrors.join('');
    if (signature !== this.mirrorSignature) {
      this.mirrorSignature = signature;
      this.mirrorGroups.forEach((g, i) => {
        if (this.handles[i]) this.physics.removeSolid(this.handles[i]);
        const [tx, tz] = mirrorTangent(progress.mirrors[i]),
          [x, y, z] = MIRRORS[i],
          half = MIRROR_HALF_WIDTH;
        g.rotation.y = -Math.atan2(tz, tx);
        const poly = [
          [-half, -0.08],
          [half, -0.08],
          [half, 0.08],
          [-half, 0.08],
        ].map(([u, w]) => [x + u * tx - w * tz, z + u * tz + w * tx]);
        this.handles[i] = this.physics.addSolid({
          poly,
          bottom: y - 0.6,
          top: y + 0.6,
          tag: '反射镜镜面',
        });
      });
      for (const b of [...this.beams.children]) {
        this.beams.remove(b);
        b.geometry.dispose();
      }
      const path = traceMirrors(progress.mirrors).points;
      for (let i = 1; i < path.length; i++) {
        beam(this.beams, path[i - 1], path[i], 0.036, progress.mirrorSolved ? aqua : glow);
      }
    }
    this.beacon.visible = progress.stations.length === 3;
    this.beacon.scale.setScalar(progress.ending ? 1 : 0.48);
  }
  scanFrom(pos) {
    this.scanAge = 0;
    this.scan.position.copy(pos);
    this.scan.position.y += 0.18;
    this.scanSphere.position.copy(this.scan.position);
  }
  update(dt, time, progress, race) {
    this.dust.forEach((g, i) => {
      if (g.visible) {
        g.rotation.y = time * 0.95 + i;
        g.position.y = GRAINS[i][1] + Math.sin(time * 2.3 + i) * 0.16;
      }
    });
    this.echoes.forEach((m, i) => {
      m.rotation.z = Math.sin(time + i) * 0.22;
      m.material.opacity = progress.echoes.includes(i) ? 0.3 : 0.75;
    });
    const racing = race.status === 'running' || race.status === 'countdown';
    this.rings.forEach(({ material, group, ticks }, i) => {
      group.visible = !racing || i >= race.index;
      const active = racing && i === race.index;
      material.color.setHex(active ? 0xffe699 : 0xa2dbc7);
      material.opacity = active ? 0.99 : racing ? 0.23 : 0.5;
      ticks.rotation.z = time * (active ? 0.68 : 0.15);
    });
    this.currents.forEach((g, i) => {
      g.rotation.y = time * 0.36 + i;
    });
    this.scanAge += dt;
    const scanOn = this.scanAge < 1.85;
    this.scan.visible = scanOn;
    this.scanSphere.visible = scanOn;
    if (scanOn) {
      const r = 0.7 + this.scanAge * 34;
      this.scan.scale.setScalar(r);
      this.scanSphere.scale.set(r, r * 0.32, r);
      this.scan.material.opacity = 0.9 * (1 - this.scanAge / 1.85);
      this.scanSphere.material.opacity = 0.09 * (1 - this.scanAge / 1.85);
    }
    this.beacon.rotation.y = time * 0.14;
    this.sparks.position.y = Math.sin(time) * 0.55;
    const pose = racing ? race.ghostAt() : null;
    this.ghost.group.visible = !!pose;
    if (pose) {
      this.ghost.group.position.set(pose[0], pose[1], pose[2]);
      this.ghost.animate(dt, { state: 'fly', speed: 10, yaw: pose[3], archive: progress.archive });
    }
  }
}
