import './style.css';
import * as THREE from 'three';
import { createWorld } from './world.js';
import { PhysicsWorld } from './physics.js';
import { Explorer, createExplorerModel } from './explorer.js';
import { SITES, SPAWN, GRAINS, MEMORIES, MIRRORS, MAIN_KEYS, RINGS } from './atlas.js';
import {
  Race,
  collectGrain,
  readEcho,
  turnMirror,
  nextMain,
  loadProgress,
  saveProgress,
} from './expedition.js';
import { Landmarks } from './landmarks.js';
import { Controls } from './controls.js';
import {
  MapView,
  Compass,
  updateWaypoint,
  trackedKey,
  targetInfo,
  distance,
  bearing,
} from './navigation.js';
import { Panels } from './panels.js';
import { icon } from './icons.js';
import { Soundscape } from './audio.js';

const $ = (s) => document.querySelector(s),
  canvas = $('#viewport'),
  app = $('#app');
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
$('#full').innerHTML = icon('expand');
$('#pause').innerHTML = icon('menu');
$('#panel-close').innerHTML = icon('close');

function launch() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(54, 1, 0.1, 320);
  const world = createWorld(scene),
    phys = new PhysicsWorld(world.solids),
    progress = loadProgress(),
    race = new Race(progress);
  const compactQuery = matchMedia('(pointer:coarse),(max-width:680px)'),
    reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const compact = () => compactQuery.matches;
  scene.traverse((m) => {
    if (m.isMesh && m.name.startsWith('Canyon ')) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const sun = scene.children.find((m) => m.isDirectionalLight);
  if (sun) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -82, right: 82, top: 83, bottom: -83, near: 1, far: 205 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.065;
    sun.shadow.intensity = 0.82;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  const landmarks = new Landmarks(scene, phys);
  landmarks.sync(progress);
  const player = new Explorer(phys, progress.safe);
  scene.add(player.model);
  const homeActor = createExplorerModel();
  scene.add(homeActor.group);
  const blobCanvas = document.createElement('canvas');
  blobCanvas.width = blobCanvas.height = 64;
  const ctx = blobCanvas.getContext('2d'),
    grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(28,34,30,.54)');
  grad.addColorStop(0.5, 'rgba(37,38,31,.29)');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.75),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(blobCanvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  let game = false,
    started = false,
    camYaw = 0,
    camPitch = 0.24,
    camRadius = 6,
    scanTime = 0,
    scanIndex = -1,
    elapsed = 0,
    last = performance.now(),
    saveClock = 0,
    hudClock = 0;
  let toastTimer,
    lastSavedSnapshot,
    saveProblem = false,
    quality = 1,
    slow = 0,
    endingView = 0;
  const actionQueue = { jump: false, wing: false };
  const anchor = new THREE.Vector3(),
    direction = new THREE.Vector3(),
    aim = new THREE.Vector3();
  const map = new MapView($('#minimap svg'), world.mapLand, true),
    compass = new Compass($('#compass'));
  const audio = new Soundscape();
  const fields = Object.fromEntries(
    [
      'mission-kind',
      'mission-name',
      'mission-distance',
      'energy-value',
      'sand-count',
      'race-hud',
      'scan-hud',
      'interact-prompt',
      'waypoint',
      'scenic-marker',
    ].map((id) => [id, document.getElementById(id)])
  );
  const energyFill = $('.energy-track i'),
    promptText = fields['interact-prompt'].querySelector('span'),
    touchJump = $('[data-action="jump"] small'),
    touchRun = $('[data-action="sprint"] small');
  const revealed = new Set(progress.echoes);
  function notify(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }
  function persist() {
    progress.safe = [...player.safe];
    if (JSON.stringify(progress) === lastSavedSnapshot) return;
    if (saveProgress(progress)) {
      lastSavedSnapshot = JSON.stringify(progress);
      if (saveProblem) $('#save-status').textContent = '本机自动存档';
      saveProblem = false;
    } else if (!saveProblem) {
      saveProblem = true;
      $('#save-status').textContent = '存档不可用';
      notify('浏览器存储不可用，本次进度仅保留到关闭页面。');
    }
  }
  function changed(key) {
    // Manual tracking follows the next main stage after completing the tracked station.
    if (
      (MAIN_KEYS.includes(key) && progress.tracked === key) ||
      (key === 'ending' && progress.tracked === 'dome')
    )
      progress.tracked = null;
    if (MAIN_KEYS.includes(key) || key === 'ending' || key === 'archive') audio.chime('finish');
    if (key === 'ending') endingView = 4;
    persist();
    landmarks.sync(progress);
    homeStats();
    hudClock = 1;
  }
  function homeStats() {
    $('#home-grains').textContent = progress.grains.length + ' / 12';
    $('#home-stations').textContent = progress.stations.length + ' / 3';
    const saved =
      started ||
      progress.stations.length ||
      progress.echoes.length ||
      progress.grains.length ||
      progress.best ||
      progress.safe.some((x, i) => Math.abs(x - SPAWN[i]) > 0.1);
    $('#start b').textContent = saved ? '继续探索' : '启程探索';
    $('#audio').innerHTML = icon(progress.sound ? 'sound' : 'mute');
    $('#audio').setAttribute('aria-label', progress.sound ? '关闭声音' : '开启声音');
  }
  function toggleSound() {
    progress.sound = !progress.sound;
    audio.set(progress.sound);
    changed('sound');
  }
  function clearInput() {
    controls.clear();
    actionQueue.jump = false;
    actionQueue.wing = false;
  }
  const controls = new Controls({
    active: () => game && !panels.dialog.open,
    onAction: action,
    onLook: (dx, dy) => {
      camYaw += dx * 0.005;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0043, -0.48, 1.05);
    },
  });
  const panels = new Panels({
    progress,
    race,
    player,
    lands: world.mapLand,
    clearInput,
    changed,
    notify,
    startRace,
    toggleSound,
    goHome,
  });
  function enter() {
    if (game) return;
    game = true;
    started = true;
    app.className = 'is-game';
    homeActor.group.visible = false;
    player.model.visible = true;
    camPitch = 0.24;
    camRadius = 5.8;
    camera.fov = compact() ? 61 : 56;
    camera.updateProjectionMatrix();
    audio.set(progress.sound);
    hudClock = 1;
    follow(1);
    updateHUD();
    $('#start').blur();
  }
  function goHome() {
    $('#toast').classList.remove('show');
    persist();
    race.reset();
    scanTime = 0;
    endingView = 0;
    clearInput();
    game = false;
    app.className = 'is-home';
    homeActor.group.visible = true;
    player.model.visible = false;
    homeStats();
    cinematic(0);
  }
  function startRace() {
    const start = SITES.race.pos;
    player.setPosition(start);
    camYaw = Math.atan2(RINGS[0][0] - start[0], -(RINGS[0][2] - start[2]));
    player.yaw = camYaw;
    player.energy = player.maxEnergy;
    camPitch = 0.13;
    race.start(player.position);
    hudClock = 1;
    updateHUD();
    audio.chime();
  }
  function scan() {
    landmarks.scanFrom(player.position);
    audio.chime('scan');
    scanTime = 10;
    const remaining = MEMORIES.map((m, i) => ({ i, d: distance(player.position, m.pos) }))
      .filter((x) => !progress.echoes.includes(x.i))
      .sort((a, b) => a.d - b.d);
    scanIndex = remaining[0]?.i ?? -1;
    for (const { i, d } of remaining)
      if (d <= 25 && !revealed.has(i)) {
        revealed.add(i);
        notify('已发现' + MEMORIES[i].name + '，靠近后可读取');
      }
    if (scanIndex < 0) notify('三段记忆均已记录在探险手记中');
    hudClock = 1;
  }
  function nearby() {
    const p = player.position,
      candidates = [];
    function add(id, pos, label, radius = 3.25) {
      const d = Math.hypot(p.x - pos[0], p.y - pos[1], p.z - pos[2]);
      if (d <= radius) candidates.push({ id, label, d });
    }
    for (const k of [...MAIN_KEYS, 'dome', 'archive', 'race'])
      add(
        k,
        SITES[k].pos,
        k === 'race' ? '挑战风翼竞速' : k === 'archive' ? '读取营地档案' : SITES[k].name
      );
    MIRRORS.forEach(([x, , z], i) =>
      add(
        'mirror' + i,
        [x, 0, z],
        progress.mirrorSolved ? '查看折光庭院' : '旋转 ' + (i + 1) + ' 号铜镜'
      )
    );
    MEMORIES.forEach((m, i) => {
      if (revealed.has(i)) add(m.key, m.pos, '读取' + m.name, 3.3);
    });
    return candidates.sort((a, b) => a.d - b.d)[0] || null;
  }
  function interact() {
    if (race.status === 'running' || race.status === 'countdown') return;
    const nearest = nearby();
    if (!nearest) {
      notify('走近观测台、仪器或扫描到的信号，再进行交互。');
      return;
    }
    const id = nearest.id;
    if (id.startsWith('mirror')) {
      const i = Number(id.slice(6));
      if (progress.mirrorSolved) {
        panels.open('mirrors');
        return;
      }
      const [x, , z] = MIRRORS[i];
      if (Math.hypot(player.position.x - x, player.position.z - z) < 1.2) {
        notify('退后一步，给铜镜留出旋转空间。');
        return;
      }
      if (turnMirror(progress, i)) {
        changed('mirror');
        audio.chime(progress.mirrorSolved ? 'finish' : 'note');
        notify(
          progress.mirrorSolved
            ? '折光核心已点亮 · 风翼能量上限 140'
            : '铜镜旋转 45° · 光路依次向北、东、南、东'
        );
      }
    } else if (id.startsWith('echo')) {
      const i = Number(id.slice(4));
      if (readEcho(progress, i)) {
        audio.chime();
        changed('echo');
      }
      panels.open(id);
    } else panels.open(id);
  }
  function action(name) {
    if (panels.dialog.open) {
      if (name === 'menu') {
        panels.close();
        return;
      }
      return;
    }
    if (!game) {
      if (name === 'enter') enter();
      return;
    }
    if (name === 'menu' || name === 'map' || name === 'journal' || name === 'records') {
      panels.open(name);
      return;
    }
    if (name === 'scan') {
      scan();
      return;
    }
    if (name === 'interact') {
      interact();
      return;
    }
    if (name === 'jump' || name === 'wing') {
      actionQueue[name] = true;
      endingView = 0;
    }
  }
  function follow(dt) {
    if (endingView > 0) {
      camera.position.set(3, 5, 18);
      camera.lookAt(5.5, 14, -11.1);
      return;
    }
    const c = Math.cos(camPitch),
      p = player.position;
    anchor.set(p.x, p.y + 1.38, p.z);
    direction.set(-Math.sin(camYaw) * c, Math.sin(camPitch), Math.cos(camYaw) * c);
    const desired = player.flying ? 7.8 : 5.8,
      safe = phys.cameraDistance(anchor, direction, desired);
    camRadius = safe < camRadius ? safe : THREE.MathUtils.lerp(camRadius, safe, 1 - Math.exp(-8 * dt));
    camera.position.copy(anchor).addScaledVector(direction, Math.max(0.025, camRadius));
    aim.copy(anchor).addScaledVector(direction, -2);
    aim.y += 0.5;
    camera.lookAt(aim);
    player.model.visible = camRadius > 0.49;
  }
  const labelAnchor = new THREE.Vector3(5.5, 14.5, -11.1);
  function cinematic(dt) {
    const portrait = innerWidth < innerHeight * 0.88,
      drift = reducedMotion.matches ? 0 : Math.sin(elapsed * 0.07) * 0.34;
    if (portrait) {
      camera.fov = 57;
      camera.position.set(5.2 + drift, 3.9, 29.3);
      camera.lookAt(3.5, 3.45, -7);
      homeActor.group.position.set(5.35, 0, 22.9);
    } else {
      camera.fov = 46;
      camera.position.set(8.0 + drift, 2.6, 40.8);
      camera.lookAt(-8.7, 4.25, -10);
      homeActor.group.position.set(8.0, 0, 32.6);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    homeActor.animate(dt, { state: 'idle', yaw: -0.4, archive: progress.archive });
    hudClock += dt;
    if (hudClock > 0.16) {
      hudClock = 0;
      vProject.copy(labelAnchor).project(camera);
      const marker = fields['scenic-marker'];
      marker.style.display = !portrait && vProject.x > 0 && vProject.x < 0.7 ? 'flex' : 'none';
      marker.style.left = 50 + 50 * vProject.x + '%';
      marker.style.top = 50 - 50 * vProject.y + '%';
    }
  }
  const vProject = new THREE.Vector3();
  function updateHUD() {
    const id = trackedKey(progress, race),
      target = targetInfo(id),
      p = player.position,
      racing = race.status === 'countdown' || race.status === 'running';
    fields['mission-kind'].textContent = racing
      ? '穿环竞速'
      : id === nextMain(progress)
        ? '主线追踪'
        : id
          ? '地点追踪'
          : '探险手记';
    fields['mission-name'].textContent = target?.name || '自由探索';
    fields['mission-distance'].textContent = target
      ? '直线 ' + distance(p, target.pos) + ' 米'
      : '白穹天文台已点亮';
    fields['energy-value'].textContent = Math.round(player.energy) + ' / ' + player.maxEnergy;
    energyFill.style.transform = 'scaleX(' + player.energy / player.maxEnergy + ')';
    fields['sand-count'].textContent = progress.grains.length + ' / 12';
    map.update(p, player.yaw, progress, target);
    compass.update(camYaw);
    fields['race-hud'].hidden = !racing;
    if (racing)
      fields['race-hud'].textContent =
        race.status === 'countdown'
          ? '起飞倒数　' + Math.max(1, Math.ceil(race.remaining))
          : '风环 ' + Math.min(8, race.index + 1) + '/8　' + race.time.toFixed(1) + ' / 75 s';
    fields['scan-hud'].hidden = scanTime <= 0 || scanIndex < 0;
    if (scanTime > 0 && scanIndex >= 0) {
      const s = MEMORIES[scanIndex];
      fields['scan-hud'].textContent =
        '回声 · ' + bearing(s.pos[0] - p.x, s.pos[2] - p.z) + '　直线 ' + distance(p, s.pos) + ' m';
    }
    const nearest = nearby();
    fields['interact-prompt'].hidden = !nearest || racing;
    if (nearest) promptText.textContent = nearest.label;
    touchJump.textContent = player.flying ? '抬升' : '跳跃';
    touchRun.textContent = player.flying ? '俯冲' : '疾跑';
  }
  function step(dt, realDt) {
    const input = controls.sample();
    if (race.status === 'countdown') {
      input.forward = 0;
      input.right = 0;
      actionQueue.wing = false;
      actionQueue.jump = false;
    }
    player.update(dt, { ...input, ...actionQueue, cameraYaw: camYaw, cameraPitch: camPitch }, progress);
    actionQueue.jump = false;
    actionQueue.wing = false;
    const event =
      player.respawned && race.status === 'running'
        ? race.fail('已离开峡谷航线。')
        : race.update(realDt, player.position, player);
    if (player.respawned) notify('已回到最近的安全落脚点');
    if (event?.type === 'go') {
      audio.chime();
      notify('起飞 · 展开风翼，穿过第一个金色光环');
    }
    if (event?.type === 'ring') audio.chime();
    if (event?.type === 'success' || event?.type === 'fail') {
      if (event.type === 'success') {
        changed('race');
        audio.chime('finish');
      }
      panels.open('race');
    }
    const p = player.position;
    GRAINS.forEach(([x, y, z], i) => {
      if (progress.grains.includes(i) || Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z) > 1.48) return;
      if (collectGrain(progress, i)) {
        changed('grain');
        audio.chime();
        notify(
          progress.grains.length === 3
            ? '已解锁二段跳 · 在空中再次按跳跃'
            : '收集星砂　' + progress.grains.length + ' / 12'
        );
      }
    });
    scanTime = Math.max(0, scanTime - dt);
    endingView = Math.max(0, endingView - dt);
    saveClock += dt;
    if (saveClock > 2) {
      saveClock = 0;
      if (progress.safe.some((v, i) => Math.abs(v - player.safe[i]) > 0.06)) persist();
    }
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact() ? 1.4 : 1.75) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    hudClock = 1;
  }
  function frame(now) {
    const realDt = (now - last) / 1000;
    last = now;
    const dt = Math.max(0, Math.min(realDt, 0.12));
    elapsed += dt;
    if (game) {
      if (!panels.dialog.open) step(dt, realDt);
      follow(dt);
      camera.updateMatrixWorld();
      hudClock += dt;
      if (hudClock > 0.09) {
        hudClock = 0;
        updateHUD();
      }
      updateWaypoint(
        fields.waypoint,
        camera,
        player.position,
        targetInfo(trackedKey(progress, race)),
        compact()
      );
    } else cinematic(dt);
    const body = game ? player.position : homeActor.group.position;
    const floor = phys.support(body.x, body.y + 0.03, body.z),
      gap = body.y - floor;
    shadow.visible = Number.isFinite(floor) && gap < 9;
    if (shadow.visible) {
      shadow.position.set(body.x, floor + 0.025, body.z);
      shadow.material.opacity = Math.max(0.12, 1 - gap * 0.11);
      shadow.scale.setScalar(1 + Math.max(0, gap) * 0.08);
    }
    world.update(dt, elapsed, { progress });
    landmarks.update(panels.dialog.open ? 0 : dt, elapsed, progress, race);
    renderer.render(scene, camera);
    if (realDt > 0.042 && realDt < 0.25) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 55 && quality > 0.66) {
      quality -= 0.14;
      slow = 0;
      resize();
    }
    requestAnimationFrame(frame);
  }
  $('#start').onclick = enter;
  $('#help').onclick = () => panels.open('guide');
  $('#minimap').onclick = () => panels.open('map');
  $('#pause').onclick = () => panels.open('menu');
  $('.brand').onclick = (e) => {
    e.preventDefault();
    if (game) panels.open('menu');
  };
  $('#audio').onclick = toggleSound;
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (app.requestFullscreen) await app.requestFullscreen();
      else notify('此浏览器已使用可用的最大显示区域');
    } catch {
      notify('当前浏览器未允许切换全屏');
    }
  };
  for (const el of document.querySelectorAll('[data-panel]'))
    el.onclick = () => panels.open(el.dataset.panel);
  fields['interact-prompt'].onclick = interact;
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      persist();
      if (game && !panels.dialog.open) panels.open('menu');
    } else last = performance.now();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    persist();
    $('#loading').hidden = false;
    $('#loading').textContent = '三维画面已暂停。进度已保存，请刷新继续。';
  });
  // Development-only readout for browser tests driving the same movement and interaction controls as players.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('inspect')) {
    window.expeditionSnapshot = () => ({
      pos: player.position.toArray(),
      yaw: player.yaw,
      camYaw,
      camPitch,
      state: player.state,
      energy: player.energy,
      scan: scanTime,
      race: race.status,
      ring: race.index,
      inputs: controls.sample(),
      flying: player.flying,
      stats: renderer.info.render,
    });
  }
  resize();
  homeStats();
  goHome();
  $('#loading').hidden = true;
  requestAnimationFrame(frame);
}
try {
  launch();
} catch (err) {
  console.error(err);
  $('#loading').textContent = '未能启动三维场景。请使用支持 WebGL 2 的浏览器并开启图形加速。';
}
