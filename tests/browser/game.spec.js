import { test, expect } from '@playwright/test';
import { SAVE_KEY, freshProgress } from '../../src/expedition.js';
import { SITES, GRAINS, RINGS } from '../../src/atlas.js';
import { PhysicsWorld } from '../../src/physics.js';
import { createWorld } from '../../src/world.js';
import { Landmarks } from '../../src/landmarks.js';
import { Scene } from 'three';

const scene = new Scene(),
  phys = new PhysicsWorld(createWorld(scene).solids);
new Landmarks(scene, phys).sync(freshProgress());
const cells = new Map();
function clearCell(x, z) {
  const key = [x, z].join();
  if (!cells.has(key))
    cells.set(
      key,
      [
        [0, 0],
        [0.18, 0],
        [-0.18, 0],
        [0, 0.18],
        [0, -0.18],
      ].every(([a, b]) => {
        const body = { x: x + a, y: 0, z: z + b };
        return (
          Math.abs(phys.support(body.x, 0, body.z)) < 0.005 &&
          !phys.horizontalResult(body, 0, 0, true).block
        );
      })
    );
  return cells.get(key);
}
// Find a walkable route on the real bridge/plateau geometry. The browser only receives keyboard input.
function walkingRoute(start, end, range) {
  const first = [Math.round(start[0] * 2) / 2, Math.round(start[2] * 2) / 2],
    goal = [end[0], end[2]];
  const wait = [first],
    pre = new Map([[first.join(), null]]);
  let found;
  for (let i = 0; i < wait.length; i++) {
    const [x, z] = wait[i];
    if (Math.hypot(x - goal[0], z - goal[1]) <= range) {
      found = [x, z];
      break;
    }
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const a = x + dx * 0.5,
        b = z + dz * 0.5,
        key = [a, b].join();
      if (a < -57 || a > 57 || b < -65 || b > 53 || pre.has(key) || !clearCell(a, b)) continue;
      pre.set(key, [x, z]);
      wait.push([a, b]);
    }
  }
  if (!found) throw new Error('No walkable route to ' + goal);
  const route = [];
  while (found) {
    route.unshift(found);
    found = pre.get(found.join());
  }
  return route.filter(
    (p, i) =>
      i === route.length - 1 ||
      (i > 0 &&
        (p[0] - route[i - 1][0] !== route[i + 1][0] - p[0] ||
          p[1] - route[i - 1][1] !== route[i + 1][1] - p[1]))
  );
}
async function walk(page, goal, range = 0.51) {
  const pos = await page.evaluate(() => window.expeditionSnapshot().pos);
  const points = walkingRoute(pos, goal, range);
  await page.evaluate(async (route) => {
    const held = new Set();
    function keys(next) {
      for (const k of held)
        if (!next.includes(k)) {
          document.body.dispatchEvent(new KeyboardEvent('keyup', { code: k, bubbles: true }));
          held.delete(k);
        }
      for (const k of next)
        if (!held.has(k)) {
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', { code: k, bubbles: true, cancelable: true })
          );
          held.add(k);
        }
    }
    try {
      for (const [x, z] of route) {
        const first = window.expeditionSnapshot().pos,
          deadline = performance.now() + 5500 + Math.hypot(x - first[0], z - first[2]) * 350;
        while (true) {
          const [px, , pz] = window.expeditionSnapshot().pos,
            dx = x - px,
            dz = z - pz;
          if (Math.abs(dx) < 0.33 && Math.abs(dz) < 0.33) break;
          if (performance.now() > deadline)
            throw new Error('walk stalled ' + [px, pz] + ' approaching ' + [x, z]);
          const next = [];
          if (Math.abs(dx) > 0.22) next.push(dx > 0 ? 'KeyD' : 'KeyA');
          if (Math.abs(dz) > 0.22) next.push(dz < 0 ? 'KeyW' : 'KeyS');
          if (Math.hypot(dx, dz) > 2) next.push('ShiftLeft');
          keys(next);
          await new Promise(requestAnimationFrame);
        }
      }
    } finally {
      keys([]);
    }
  }, points);
}
async function openGame(page) {
  await page.goto('/?inspect');
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('#start').click();
  await expect(page.locator('#app')).toHaveClass('is-game');
}
async function state(page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
}
const action = (page, id) => page.locator('#panel [data-action="' + id + '"]').click();
async function useNearby(page) {
  await page.keyboard.press('KeyE');
  await expect(page.locator('#panel')).toBeVisible();
}

test('blocked browser storage stays visible on the title screen and exploration still starts', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Unavailable', 'QuotaExceededError');
    };
  });
  await page.goto('/');
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#save-status')).toHaveText('存档不可用');
  await expect(page.locator('#toast')).toContainText('仅保留到关闭页面');
  await page.locator('#start').click();
  await expect(page.locator('#app')).toHaveClass('is-game');
});

test('walk from camp, collect twelve grains, decode three memories, align every station and reopen the ending save', async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openGame(page);
  for (const i of [0, 1, 2]) await walk(page, GRAINS[i]);
  await expect(page.locator('#toast')).toContainText('二段跳');
  for (const i of [3, 4, 6, 7]) await walk(page, GRAINS[i]);
  await walk(page, [-49, 0, 7], 2.15);
  await page.keyboard.press('KeyQ');
  await expect(page.locator('#scan-hud')).toContainText('直线');
  await useNearby(page);
  await page.keyboard.press('Escape');
  await walk(page, SITES.wind.pos);
  await useNearby(page);
  await action(page, 'align');
  await expect(page.locator('.puz-error')).toBeVisible();
  for (let i = 0; i < 3; i++) await action(page, 'wind-left');
  await action(page, 'align');
  await action(page, 'close');
  await expect(page.locator('#mission-name')).toHaveText('水钟观测台');
  for (const i of [5, 8, 9]) await walk(page, GRAINS[i]);
  await walk(page, [48, 0, 5], 2.15);
  await page.keyboard.press('KeyQ');
  await useNearby(page);
  await page.keyboard.press('Escape');
  await walk(page, SITES.water.pos);
  await useNearby(page);
  await action(page, 'water-fill');
  await action(page, 'water-fill');
  await action(page, 'water-drain');
  await action(page, 'align');
  await action(page, 'close');
  for (const i of [10, 11]) await walk(page, GRAINS[i]);
  await walk(page, [-7, 0, -50], 2.15);
  await page.keyboard.press('KeyQ');
  await useNearby(page);
  await page.keyboard.press('Escape');
  await walk(page, SITES.stars.pos);
  await useNearby(page);
  for (const i of [0, 2, 4, 3]) await page.locator('[data-star="' + i + '"]').click();
  await action(page, 'align');
  await action(page, 'close');
  await walk(page, SITES.dome.pos);
  await useNearby(page);
  await action(page, 'dome');
  await action(page, 'close');
  await page.keyboard.press('KeyJ');
  await expect(page.locator('#panel-content')).toContainText('白穹已经苏醒');
  await page.keyboard.press('Escape');
  await walk(page, SITES.archive.pos);
  await useNearby(page);
  await page.locator('#puz-code-input').fill('472');
  await page.getByRole('button', { name: '解封档案' }).click();
  await action(page, 'close');
  expect((await state(page)).grains).toHaveLength(12);
  expect((await state(page)).echoes).toHaveLength(3);
  expect((await state(page)).archive).toBe(true);
  await page.reload();
  await expect(page.locator('#start')).toContainText('继续探索');
  await page.locator('#start').click();
  await page.keyboard.press('KeyR');
  await expect(page.locator('#panel-content')).toContainText('流金风翼');
  expect((await state(page)).ending).toBe(true);
  expect(errors).toEqual([]);
});

test('map tracking, rotating all four real mirrors, reloading, racing and racing again', async ({
  page,
}) => {
  await openGame(page);
  await page.keyboard.press('KeyM');
  await page.locator('[data-choice="track-mirrors"]').click();
  await page.locator('[data-choice="close"]').click();
  await expect(page.locator('#mission-name')).toHaveText('折光庭院');
  const targets = [
    [25, 0, 40],
    [25, 0, 33],
    [34, 0, 29],
    [34, 0, 39],
  ];
  for (let i = 0; i < 4; i++) {
    await walk(page, targets[i]);
    for (let j = 0; j < [1, 3, 3, 1][i]; j++) await page.keyboard.press('KeyE');
  }
  await expect(page.locator('#energy-value')).toContainText('140');
  expect((await state(page)).mirrorSolved).toBe(true);
  await walk(page, SITES.race.pos);
  await useNearby(page);
  await page.locator('[data-choice="race-start"]').click();
  await expect(page.locator('#race-hud')).toContainText('倒数');
  await page.waitForFunction(() => window.expeditionSnapshot().race === 'running');
  await page.mouse.move(210, 210);
  await page.mouse.down();
  await page.keyboard.press('KeyF');
  await page.keyboard.down('KeyW');
  // Drag the actual camera towards the next gate and hold the real lift/dive keys.
  await page.evaluate(async (rings) => {
    const viewport = document.querySelector('#viewport');
    let lastX = 210;
    const held = new Set();
    function key(k, on) {
      if (on === held.has(k)) return;
      document.body.dispatchEvent(
        new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, bubbles: true, cancelable: true })
      );
      if (on) held.add(k);
      else held.delete(k);
    }
    const start = performance.now();
    let lastY = window.expeditionSnapshot().pos[1],
      lastTime = performance.now();
    // Capture is bound by a genuine mouse down before steering. Synthetic moves only change the observed drag.
    const pointer = 1;
    while (window.expeditionSnapshot().race === 'running' && performance.now() - start < 45000) {
      const s = window.expeditionSnapshot(),
        [x, y, z] = s.pos,
        [gx, gy, gz] = rings[s.ring];
      const time = performance.now(),
        dy = (y - lastY) / Math.max(0.005, (time - lastTime) / 1000);
      lastY = y;
      lastTime = time;
      const goal = Math.atan2(gx - x, -(gz - z));
      const change = Math.atan2(Math.sin(goal - s.camYaw), Math.cos(goal - s.camYaw));
      lastX += change / 0.005;
      viewport.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: pointer,
          clientX: lastX,
          clientY: 210,
          bubbles: true,
        })
      );
      const difference = gy - (y + 0.9) - dy * 0.22;
      key('Space', difference > 0.45);
      key('ShiftLeft', difference < -0.9);
      await new Promise(requestAnimationFrame);
    }
    key('Space', false);
    key('ShiftLeft', false);
  }, RINGS);
  await page.keyboard.up('KeyW');
  await page.mouse.up();
  await expect(page.locator('#panel')).toContainText('个人最佳已保存');
  expect((await state(page)).best.route.length).toBeGreaterThan(20);
  await page.locator('[data-choice="race-start"]').click();
  await expect(page.locator('#race-hud')).toContainText('倒数');
  await expect(page.locator('#panel')).toContainText('起飞时间已过', { timeout: 20000 });
  await page.locator('[data-choice="race-continue"]').click();
  await page.reload();
  await page.locator('#start').click();
  await page.keyboard.press('KeyR');
  await expect(page.locator('#panel-content')).toContainText('140');
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
]) {
  test(
    'three simultaneous touch contacts and safe controls at ' + width + '×' + height,
    async ({ browser, baseURL }) => {
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        baseURL,
      });
      const page = await context.newPage();
      await openGame(page);
      const client = await context.newCDPSession(page);
      const boxes = await page.locator('#joystick,#touch-actions button').evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height };
        })
      );
      for (const [i, a] of boxes.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeGreaterThanOrEqual(0);
        expect(a.x + a.w).toBeLessThanOrEqual(width);
        expect(a.y + a.h).toBeLessThanOrEqual(height);
        for (const b of boxes.slice(i + 1))
          expect(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y).toBe(false);
      }
      const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }),
        stick = { id: 1, ...center(boxes[0]) },
        look = { id: 2, x: width * 0.58, y: height * 0.51 },
        wing = { id: 3, ...center(boxes[3]) };
      const touch = (type, points) =>
        client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      await touch('touchStart', [stick]);
      await touch('touchMove', [{ ...stick, y: stick.y - 27 }]);
      const forward = { ...stick, y: stick.y - 27 };
      await touch('touchStart', [forward, look]);
      const dragged = { ...look, x: look.x + 48 };
      await touch('touchMove', [forward, dragged]);
      await touch('touchStart', [forward, dragged, wing]);
      await expect.poll(() => page.evaluate(() => window.expeditionSnapshot().flying)).toBe(true);
      const snapshot = await page.evaluate(() => window.expeditionSnapshot());
      expect(snapshot.inputs.forward).toBeGreaterThan(0.4);
      expect(Math.abs(snapshot.camYaw)).toBeGreaterThan(0.1);
      await touch('touchEnd', []);
      await expect.poll(() => page.evaluate(() => window.expeditionSnapshot().inputs.forward)).toBe(0);
      await page.locator('#minimap').tap();
      await expect(page.locator('#panel-title')).toHaveText('遗城地图');
      await context.close();
    }
  );
}

test('releasing mobile interaction keeps the race panel open, and the map includes the canyon rim', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    baseURL,
  });
  const page = await context.newPage();
  await page.addInitScript(({ key, p }) => localStorage.setItem(key, JSON.stringify(p)), {
    key: SAVE_KEY,
    p: { ...freshProgress(), safe: SITES.race.pos },
  });
  await openGame(page);
  await page.locator('[data-action="interact"]').tap();
  await expect(page.locator('[data-choice="race-start"]')).toBeVisible();
  await page.locator('#panel-close').tap();
  await page.locator('#minimap').tap();
  const bounds = await page.locator('.map-paper svg').evaluate((svg) => {
    const { x, y, width, height } = svg.viewBox.baseVal;
    return { west: x, east: x + width, north: y, south: y + height };
  });
  expect(bounds.west).toBeLessThan(-105);
  expect(bounds.east).toBeGreaterThan(105);
  expect(bounds.north).toBeLessThan(-108);
  expect(bounds.south).toBeGreaterThan(95);
  await context.close();
});
