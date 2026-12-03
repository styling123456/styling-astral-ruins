import * as THREE from 'three';
import { BRIDGES, SITES, MEMORIES, RINGS, MAP_BOUNDS } from './atlas.js';
import { nextMain } from './expedition.js';
const NS = 'http://www.w3.org/2000/svg';
const vec = new THREE.Vector3(),
  relative = new THREE.Vector3();
export function targetInfo(id) {
  if (SITES[id]) return { key: id, ...SITES[id] };
  if (id?.startsWith('ring')) {
    const i = Number(id.slice(4));
    if (RINGS[i])
      return { key: id, name: '竞速光环 ' + (i + 1) + '/8', pos: RINGS[i], color: '#f1bd7f' };
  }
  return MEMORIES.find((x) => x.key === id);
}
export function trackedKey(p, race) {
  if (race.status === 'running' || race.status === 'countdown') return 'ring' + race.index;
  return p.tracked || nextMain(p);
}
export function completed(id, p) {
  if (id === 'dome') return p.ending;
  if (id === 'archive') return p.archive;
  if (id === 'mirrors') return p.mirrorSolved;
  if (id === 'race') return Boolean(p.best);
  if (id.startsWith('echo')) return p.echoes.includes(Number(id.slice(4)));
  return p.stations.includes(id);
}
export function distance(pos, point) {
  return Math.round(Math.hypot(pos.x - point[0], pos.y - point[1], pos.z - point[2]));
}
export function bearing(dx, dz) {
  return ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][
    (Math.round((Math.atan2(dx, -dz) * 4) / Math.PI) + 8) % 8
  ];
}
export class MapView {
  constructor(svg, lands, mini = false, onChoose = null) {
    this.svg = svg;
    this.mini = mini;
    const { xMin, xMax, zMin, zMax } = MAP_BOUNDS;
    const el = (tag, attrs, parent = svg) => {
      const child = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) child.setAttribute(k, v);
      parent.append(child);
      return child;
    };
    svg.replaceChildren();
    svg.setAttribute('viewBox', [xMin, zMin, xMax - xMin, zMax - zMin].join(' '));
    el('rect', { x: -200, y: -200, width: 400, height: 400, fill: '#203b3b' });
    const grid = el('g', { stroke: '#a1b99a', 'stroke-opacity': '.16', 'stroke-width': '.15' });
    for (let i = -160; i <= 160; i += 10) {
      el('path', { d: 'M' + i + ' -160v320 M-160 ' + i + 'h320' }, grid);
    }
    for (const land of lands) {
      el('polygon', {
        points: land.poly.map((q) => q.join(',')).join(' '),
        fill: land.color || '#716c4e',
        'fill-opacity': '.75',
        stroke: '#c6ad7c',
        'stroke-width': '.48',
        'stroke-opacity': '.8',
      });
    }
    for (const b of BRIDGES) {
      const d = 'M' + b.from.join(' ') + 'L' + b.to.join(' ');
      el('path', { d, stroke: '#3d4a3e', 'stroke-width': b.width + 1 });
      el('path', { d, stroke: '#c7b489', 'stroke-width': b.width * 0.67 });
      el('path', { d, stroke: '#655f4a', 'stroke-width': '.5', 'stroke-dasharray': '1 1' });
    }
    this.nodes = {};
    for (const [id, s] of Object.entries(SITES)) {
      const [x, , z] = s.pos,
        g = el('g', { transform: 'translate(' + x + ' ' + z + ')', class: 'map-site' });
      if (!mini) {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', '追踪' + s.name);
        g.addEventListener('click', () => onChoose?.(id));
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onChoose?.(id);
          }
        });
        el('circle', { r: '4.7', fill: 'transparent' }, g);
      }
      const circle = el(
        'circle',
        { r: mini ? '1.9' : '2.3', fill: '#253c37', stroke: s.color, 'stroke-width': '.84' },
        g
      );
      const check = el(
        'path',
        { d: 'm-1 0 .74 .8 1.5-1.7', fill: 'none', stroke: '#c0ffe1', 'stroke-width': '.68' },
        g
      );
      this.nodes[id] = { circle, check };
      if (!mini) {
        const crowd = ['camp', 'race', 'archive', 'mirrors'].includes(id);
        const label = el(
          'text',
          {
            x: id === 'race' ? -3 : id === 'camp' ? -2.5 : 2.7,
            y: id === 'archive' ? -2.7 : id === 'camp' ? 4 : crowd ? -2 : 0,
            'text-anchor': id === 'race' || id === 'camp' ? 'end' : 'start',
            class: 'map-label',
          },
          g
        );
        label.textContent = s.name;
      }
    }
    this.target = el('circle', {
      r: 3.8,
      fill: 'none',
      stroke: '#ffc878',
      'stroke-width': '.6',
      'stroke-dasharray': '1 .6',
    });
    this.player = el('path', {
      d: 'm0-3 2.1 5.4L0 1.3l-2.1 1.1z',
      fill: '#f8d398',
      stroke: '#293d38',
      'stroke-width': '.55',
    });
  }
  update(pos, yaw, p, target) {
    if (this.mini) this.svg.setAttribute('viewBox', [pos.x - 34, pos.z - 34, 68, 68].join(' '));
    this.player.setAttribute(
      'transform',
      'translate(' + pos.x + ' ' + pos.z + ') rotate(' + (yaw * 180) / Math.PI + ')'
    );
    for (const [id, n] of Object.entries(this.nodes)) {
      n.check.style.display = completed(id, p) ? '' : 'none';
      n.circle.setAttribute('fill', completed(id, p) ? '#3b6d58' : '#273d38');
    }
    this.target.style.display = target ? '' : 'none';
    if (target) {
      this.target.setAttribute('cx', target.pos[0]);
      this.target.setAttribute('cy', target.pos[2]);
    }
  }
}
export function updateWaypoint(el, cam, pos, target, compact) {
  if (!target) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'flex';
  const w = innerWidth,
    h = innerHeight,
    p = target.pos,
    ring = target.key.startsWith('ring');
  const worldY = p[1] + (ring ? 0 : 2.65);
  vec.set(p[0], worldY, p[2]).project(cam);
  relative.set(p[0], worldY, p[2]).applyMatrix4(cam.matrixWorldInverse);
  const padx = compact ? Math.min(80, w * 0.2) : 90,
    top = compact ? Math.min(151, h * 0.4) : 130,
    bottom = compact ? Math.min(151, h * 0.39) : 92;
  const cx = w / 2,
    cy = h / 2;
  let x = (vec.x + 1) * cx,
    y = (1 - vec.y) * cy;
  const on =
    relative.z < -0.1 && vec.z <= 1 && x >= padx && x <= w - padx && y >= top && y <= h - bottom;
  if (!on) {
    let dx = relative.x,
      dy = -relative.y;
    if (relative.z >= 0) {
      dy = Math.max(Math.abs(dy), relative.z * 0.8, 0.01);
    }
    if (Math.abs(dx) + Math.abs(dy) < 0.001) dy = -1;
    const ratio = Math.min(
      (cx - padx) / Math.max(Math.abs(dx), 0.001),
      (dy < 0 ? cy - top : h - bottom - cy) / Math.max(Math.abs(dy), 0.001)
    );
    x = cx + dx * ratio;
    y = cy + dy * ratio;
    el.style.setProperty('--angle', Math.atan2(dx, -dy) + 'rad');
  }
  el.classList.toggle('edge', !on);
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  const label = el.lastElementChild;
  const caption = target.name + ' · 直线 ' + distance(pos, p) + ' m';
  if (label.textContent !== caption) label.textContent = caption;
}
export class Compass {
  constructor(el) {
    this.el = el;
    this.marks = [];
    for (let i = 0; i < 24; i++) {
      const mark = document.createElement('i');
      const name = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 3];
      mark.textContent = name || '·';
      el.append(mark);
      this.marks.push(mark);
    }
  }
  update(yaw) {
    const deg = (yaw * 180) / Math.PI;
    this.marks.forEach((m, i) => {
      const delta = ((((i * 15 - deg + 180) % 360) + 360) % 360) - 180;
      m.style.left = 50 + delta * 0.84 + '%';
      m.style.display = Math.abs(delta) < 65 ? '' : 'none';
    });
  }
}
