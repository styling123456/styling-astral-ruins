import * as THREE from 'three';
import { BRIDGES, MAIN_KEYS } from './atlas.js';
import { Stonework, alongPlane, rect } from './scenery-mesh.js';
import { landscape, sandHeight } from './scenery-land.js';
import { accents, bridge, camp, centralCity, court, districts } from './scenery-city.js';
import { atmosphere } from './scenery-sky.js';

function southernRamp(m) {
  const x = 0.3,
    lower = 74,
    upper = 52,
    base = sandHeight(x, lower) - 0.12,
    angle = -Math.PI / 2;
  const top = alongPlane(x, lower, 0, -1, base, -base / (lower - upper));
  m.prism(
    rect(x, (lower + upper) / 2, lower - upper, 3.8, angle),
    -17,
    top,
    '#bd7f5d',
    'ramp',
    '#dc9d71'
  );
  m.box(x, 50.1, 3.8, 3.84, -13, 0, '#c88760', 'ramp landing', 0, '#deac7d');
  for (let i = 1; i < 12; i++) {
    const z = lower - ((lower - upper) * i) / 12;
    m.flat(rect(x, z, 3.2, 0.08), [top[0], top[1], top[2] + 0.019], '#bd865f');
  }
}

export function createWorld(scene) {
  const sky = atmosphere(scene);
  const masonry = new Stonework(scene);
  const mapLand = landscape(masonry);
  southernRamp(masonry);
  for (const road of BRIDGES) bridge(masonry, road);
  centralCity(masonry);
  districts(masonry);
  camp(masonry);
  court(masonry);
  accents(masonry);
  masonry.finish();

  const beacons = [
    [-47.1, 10.05, -7.65],
    [51.6, 9.56, -9.5],
    [7.95, 10.85, -57.3],
  ].map((pos) => {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3),
      new THREE.MeshBasicMaterial({ color: 0xb6fff0 })
    );
    crystal.position.set(...pos);
    crystal.visible = false;
    scene.add(crystal);
    return crystal;
  });
  return {
    solids: masonry.solids,
    mapLand,
    update(dt, time, state) {
      sky(dt, time);
      const completed = state?.progress?.stations || [];
      beacons.forEach((crystal, i) => {
        crystal.visible = completed.includes(MAIN_KEYS[i]);
        if (crystal.visible) {
          crystal.rotation.y = time * 0.72;
          crystal.position.y = [10.9, 10.7, 11.95][i] + Math.sin(time * 2 + i) * 0.1;
        }
      });
    },
  };
}
