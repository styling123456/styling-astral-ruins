// A convex footprint and two height planes describe both the visible stonework and its solid.
import * as THREE from 'three';

export const heightAt = (height, x, z) =>
  typeof height === 'number' ? height : height[0] * x + height[1] * z + height[2];
export const directions = (angle) => [Math.cos(angle), Math.sin(angle)];
export function rect(x, z, w, d, angle = 0) {
  const [c, s] = directions(angle);
  return [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ].map(([a, b]) => [x + c * a - s * b, z + s * a + c * b]);
}
export function ellipse(x, z, rx, rz, n = 10, angle = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = angle + (Math.PI * 2 * i) / n;
    return [x + rx * Math.cos(a), z + rz * Math.sin(a)];
  });
}
export function alongPlane(x, z, dx, dz, base, slope) {
  return [slope * dx, slope * dz, base - slope * (dx * x + dz * z)];
}
export function plane3(a, b, c) {
  const ux = b[0] - a[0],
    uz = b[2] - a[2],
    vx = c[0] - a[0],
    vz = c[2] - a[2],
    d = ux * vz - vx * uz;
  if (Math.abs(d) < 1e-7) return a[1];
  const sx = ((b[1] - a[1]) * vz - (c[1] - a[1]) * uz) / d;
  const sz = (ux * (c[1] - a[1]) - vx * (b[1] - a[1])) / d;
  return [sx, sz, a[1] - sx * a[0] - sz * a[2]];
}
function oriented(poly) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    area += a[0] * b[1] - a[1] * b[0];
  }
  return area > 0 ? poly : poly.slice().reverse();
}
const canyonColors = new Set([
  '#a65343',
  '#c06a51',
  '#cb7958',
  '#ac5a4b',
  '#db8562',
  '#df9269',
  '#bc6c52',
  '#e8a577',
  '#efb888',
  '#a85d48',
  '#c57654',
  '#b86750',
  '#c98160',
  '#aa614d',
  '#d99772',
  '#c18062',
  '#e2a980',
  '#e4ad80',
  '#d99569',
  '#b86e52',
  '#e0a07b',
  '#be7959',
  '#e6ad80',
  '#dfac7d',
  '#dc9d71',
  '#deac7d',
  '#b66950',
  '#c67b58',
  '#b46c52',
  '#ce8966',
  '#db9b73',
  '#deaa7b',
]);

export class Stonework {
  constructor(scene) {
    this.scene = scene;
    this.solids = [];
    this.parts = new Map();
    this.colors = new Map();
    this.paletteSeed = 19517;
  }
  random() {
    this.paletteSeed = (Math.imul(1664525, this.paletteSeed) + 1013904223) >>> 0;
    return this.paletteSeed / 4294967296;
  }
  color(key) {
    if (!this.colors.has(key)) this.colors.set(key, new THREE.Color(key));
    return this.colors.get(key);
  }
  // Spatial batches retain view culling on phones while keeping draw calls low.
  triangle(a, b, c, color, variation = 1) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-8) return;
    const tile = Math.floor((a[0] + b[0] + c[0]) / 144) + ',' + Math.floor((a[2] + b[2] + c[2]) / 144);
    if (!this.parts.has(tile)) this.parts.set(tile, { pos: [], color: [], normal: [], rock: [] });
    const p = this.parts.get(tile),
      col = this.color(color);
    for (const v of [a, b, c]) {
      p.rock.push(canyonColors.has(color) ? 1 : 0);
      p.pos.push(...v);
      p.normal.push(nx / len, ny / len, nz / len);
      p.color.push(col.r * variation, col.g * variation, col.b * variation);
    }
  }
  solid(poly, bottom, top, tag) {
    if (tag) this.solids.push({ poly, bottom, top, tag });
  }
  prism(foot, lo, hi, color, tag, cap = color) {
    const poly = oriented(foot);
    const a = poly.map(([x, z]) => [x, heightAt(lo, x, z), z]),
      b = poly.map(([x, z]) => [x, heightAt(hi, x, z), z]);
    for (let i = 1; i < poly.length - 1; i++) {
      this.triangle(a[0], a[i], a[i + 1], color);
      this.triangle(b[0], b[i + 1], b[i], cap);
    }
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      this.triangle(a[i], b[i], b[j], color);
      this.triangle(a[i], b[j], a[j], color);
    }
    this.solid(poly, lo, hi, tag);
  }
  box(x, z, w, d, lo, hi, color, tag, angle = 0, cap = color) {
    this.prism(rect(x, z, w, d, angle), lo, hi, color, tag, cap);
  }
  // Loft two homothetic rings. The sloping envelope is decomposed into its
  // central prism and exact trapezoidal side wedges for collision.
  loft(base, cx, cz, low, high, scaleA, scaleB, color, tag, cap = color, shade = 0) {
    if (Math.abs(scaleA - scaleB) < 0.00001) {
      const p = base.map(([x, z]) => [cx + (x - cx) * scaleA, cz + (z - cz) * scaleA]);
      this.prism(p, low, high, color, tag, cap);
      return;
    }
    const a = oriented(base).map(([x, z]) => [cx + (x - cx) * scaleA, low, cz + (z - cz) * scaleA]);
    const b = oriented(base).map(([x, z]) => [cx + (x - cx) * scaleB, high, cz + (z - cz) * scaleB]);
    const core = scaleA <= scaleB ? a : b;
    this.solid(
      core.map((p) => [p[0], p[2]]),
      low,
      high,
      tag
    );
    for (let i = 1; i < a.length - 1; i++) {
      this.triangle(a[0], a[i], a[i + 1], color);
      this.triangle(b[0], b[i + 1], b[i], cap);
    }
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const side = [a[i], b[i], b[j], a[j]];
      const k = 1 + (this.random() - 0.5) * shade;
      this.triangle(...side.slice(0, 3), color, k);
      this.triangle(side[0], side[2], side[3], color, k);
      if (tag) {
        const plane = plane3(side[0], side[1], side[2]),
          foot = side.map((p) => [p[0], p[2]]);
        this.solid(foot, scaleA > scaleB ? low : plane, scaleA > scaleB ? plane : high, tag);
      }
    }
  }
  cylinder(x, z, r, lo, hi, color, tag, n = 10, rz = r, angle = 0, cap = color) {
    this.prism(ellipse(x, z, r, rz, n, angle), lo, hi, color, tag, cap);
  }
  cone(x, z, ra, rb, lo, hi, color, tag, n = 10, cap = color, angle = 0) {
    this.loft(
      ellipse(x, z, 1, 1, n, angle),
      x,
      z,
      lo,
      hi,
      Math.max(0.008, ra),
      Math.max(0.008, rb),
      color,
      tag,
      cap,
      0.045
    );
  }
  flat(foot, height, color) {
    const poly = oriented(foot).map(([x, z]) => [x, heightAt(height, x, z), z]);
    for (let i = 1; i < poly.length - 1; i++) this.triangle(poly[0], poly[i + 1], poly[i], color);
  }
  rod(a, b, r, color, tag, n = 7) {
    const va = new THREE.Vector3(...a),
      vb = new THREE.Vector3(...b),
      dir = vb.clone().sub(va);
    if (dir.lengthSq() < 1e-8) return;
    dir.normalize();
    const u = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.y) > 0.92) u.set(1, 0, 0);
    u.cross(dir).normalize().multiplyScalar(r);
    const v = dir.clone().cross(u);
    const ring = (center) =>
      Array.from({ length: n }, (_, i) => {
        const th = (2 * Math.PI * i) / n;
        return center
          .clone()
          .addScaledVector(u, Math.cos(th))
          .addScaledVector(v, Math.sin(th))
          .toArray();
      });
    const pa = ring(va),
      pb = ring(vb);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.triangle(pa[i], pa[j], pb[j], color);
      this.triangle(pa[i], pb[j], pb[i], color);
      if (i > 0 && i < n - 1) {
        this.triangle(pa[0], pa[j], pa[i], color);
        this.triangle(pb[0], pb[i], pb[j], color);
      }
    }
    if (tag) {
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        len = Math.hypot(dx, dz);
      if (len < 0.02)
        this.solid(ellipse(a[0], a[2], r, r, n), Math.min(a[1], b[1]), Math.max(a[1], b[1]), tag);
      else {
        const slope = (b[1] - a[1]) / len;
        const x = (a[0] + b[0]) / 2,
          z = (a[2] + b[2]) / 2;
        const halfY = r * Math.sqrt(1 + slope * slope);
        this.solid(
          rect(x, z, len, 2 * r, Math.atan2(dz, dx)),
          alongPlane(x, z, dx / len, dz / len, (a[1] + b[1]) / 2 - halfY, slope),
          alongPlane(x, z, dx / len, dz / len, (a[1] + b[1]) / 2 + halfY, slope),
          tag
        );
      }
    }
  }
  hoop(center, u, v, r, t, color, tag, n = 28) {
    const p = (i) =>
      center.map(
        (a, k) =>
          a + r * (u[k] * Math.cos((2 * Math.PI * i) / n) + v[k] * Math.sin((2 * Math.PI * i) / n))
      );
    for (let i = 0; i < n; i++) this.rod(p(i), p(i + 1), t, color, tag, 5);
  }
  finish() {
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.015,
      side: THREE.DoubleSide,
    });
    // Wind-carved laminations continue across the polygon boundaries. The
    // pattern is evaluated in metres on the rock so no texture download is needed.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
      attribute float canyonSurface;
      varying float vCanyonSurface;
      varying vec3 vCanyonPosition;
      varying float vFaceUp;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
      vCanyonSurface=canyonSurface; vCanyonPosition=position; vFaceUp=normal.y;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
      varying float vCanyonSurface;
      varying vec3 vCanyonPosition;
      varying float vFaceUp;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      if(vCanyonSurface>.5){
        vec3 p=vCanyonPosition;
        float fold=.37*sin(p.x*.18+p.z*.11)+.13*sin(p.z*.47-p.x*.25);
        float ribbon=abs(fract((p.y+fold)*1.18)-.5);
        float seam=(1.-smoothstep(.014,.063+fwidth(ribbon),ribbon))*(.52+.48*sin(p.x*.14+p.z*.28+p.y));
        float soft=sin((p.y+fold)*3.10);
        float face=1.-smoothstep(.38,.87,vFaceUp);
        float weather=sin(p.x*.73+p.z*.48+sin(p.z*.27))*sin(p.z*.55-p.y*.36);
        diffuseColor.rgb *= 1.+face*(.048*soft-.165*seam)+weather*.026;
        float drift=fract(p.z*.69+p.x*.21+sin(p.x*.18)*.78+sin(p.z*.11)*.64);
        float ripple=(1.-smoothstep(.013,.096+fwidth(drift),abs(drift-.5)))*smoothstep(.36,.89,weather);
        diffuseColor.rgb*=1.-ripple*.145*smoothstep(.72,.96,vFaceUp);
      }`
        );
    };
    for (const [id, part] of this.parts) {
      const geo = new THREE.BufferGeometry();
      for (const [attr, values] of Object.entries({
        position: part.pos,
        normal: part.normal,
        color: part.color,
      })) {
        geo.setAttribute(attr, new THREE.Float32BufferAttribute(values, 3));
      }
      geo.setAttribute('canyonSurface', new THREE.Float32BufferAttribute(part.rock, 1));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = 'Canyon ' + id;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    this.parts.clear();
  }
}
