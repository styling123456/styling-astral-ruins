import { SITES, MAIN_KEYS, MEMORIES, SPAWN } from './atlas.js';
import { icon, siteIcon } from './icons.js';
import { nextMain } from './expedition.js';
import { MapView, completed, distance, targetInfo } from './navigation.js';
import { renderPuzzle } from './puzzles.js';
const names = {
  guide: ['探险手册', 'FIELD GUIDE'],
  map: ['遗城地图', 'CANYON ATLAS'],
  journal: ['主线日志', 'MISSION JOURNAL'],
  records: ['探险记录', 'FIELD RECORDS'],
  menu: ['暂停探险', 'EXPEDITION MENU'],
  race: ['风翼穿环', 'RING CIRCUIT'],
};
const detail = {
  wind: '找到西侧铜针，依照观测台铭文校准风向。',
  water: '沿东桥到水钟，调节蓄水槽的刻度。',
  stars: '在北侧星台辨认星名，按碑文次序连成星座。',
  dome: '返回中央遗城，在白穹前的仪座汇合三道星光。',
  race: '在南境营地西北角的起点进入八环航线。',
  archive: '读取西、东、北三段回声，再回营地拼合密码。',
  mirrors: '在南境营地以东的折光庭院，让西侧光源依次经过四面镜子。',
};
const btn = (text, action, cls = '') =>
  '<button class="panel-button ' + cls + '" data-choice="' + action + '">' + text + '</button>';
export class Panels {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.dialog = document.querySelector('#panel');
    this.content = document.querySelector('#panel-content');
    this.key = null;
    document.querySelector('#panel-close').onclick = () => this.close();
    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    // A touch can open the dialog on pointerdown. Its release then lands on the backdrop.
    this.dialog.addEventListener('pointerdown', (e) => {
      if (e.target === this.dialog) this.close();
    });
    this.content.addEventListener('click', (e) => {
      const a = e.target.closest('[data-choice]');
      if (a) this.choose(a.dataset.choice);
    });
  }
  close() {
    if (this.dialog.open) this.dialog.close();
    this.key = null;
    this.clearInput();
  }
  choose(action) {
    if (action === 'close') {
      this.close();
      return;
    }
    if (action.startsWith('track-')) {
      const id = action.slice(6);
      this.progress.tracked = id === 'auto' ? null : id;
      this.changed('tracking');
      this.open(this.key);
      this.notify(id === 'auto' ? '已恢复主线追踪' : '已追踪' + targetInfo(id).name);
      return;
    }
    if (action === 'race-start') {
      this.close();
      this.startRace();
      return;
    }
    if (action === 'race-stop') {
      this.race.reset();
      this.close();
      this.notify('已退出竞速');
      return;
    }
    if (action === 'race-continue') {
      this.race.reset();
      this.close();
      return;
    }
    if (action === 'home') {
      this.close();
      this.goHome();
      return;
    }
    if (action === 'rescue') {
      this.close();
      this.race.reset();
      this.player.setPosition([...SPAWN]);
      this.changed('camp');
      this.notify('已返回南境营地');
      return;
    }
    if (action === 'audio') {
      this.toggleSound();
      this.open('menu');
      return;
    }
    this.open(action);
  }
  open(key) {
    this.clearInput();
    this.key = key;
    this.content.scrollTop = 0;
    const puzzle = [...MAIN_KEYS, 'dome', 'archive'].includes(key),
      echo = key.startsWith('echo');
    const titles =
      names[key] ||
      (echo ? [targetInfo(key).name, 'MEMORY SIGNAL'] : [SITES[key]?.name || '遗城手记', 'OBSERVATORY']);
    document.querySelector('#panel-title').textContent = titles[0];
    document.querySelector('#panel-en').textContent = titles[1];
    if (!this.dialog.open) this.dialog.showModal();
    if (puzzle) {
      renderPuzzle(this.content, key, this.progress, {
        changed: (k) => this.changed(k),
        notify: (t) => this.notify(t),
        close: () => this.close(),
      });
      return;
    }
    if (echo) {
      const m = MEMORIES[Number(key.slice(4))];
      this.content.innerHTML =
        '<p>' +
        m.text +
        '</p><p class="status-line">第 ' +
        (Number(key.slice(4)) + 1) +
        ' 枚铜片的刻字 · ' +
        m.digit +
        '</p>' +
        btn('收入手记', 'close', 'gold');
      return;
    }
    if (key === 'guide') {
      const controls = [
        ['WASD / ↑↓←→', '移动'],
        ['鼠标拖动', '调整视角'],
        ['空格', '跳跃 / 空中再跳'],
        ['Shift', '疾跑'],
        ['E', '与附近物体交互'],
        ['F', '展开 / 收起风翼'],
        ['长按空格 / Shift', '飞行抬升 / 俯冲'],
        ['Q', '扫描回声'],
        ['M / J / R', '地图 / 日志 / 记录'],
        ['Esc', '菜单 / 关闭面板'],
      ];
      this.content.innerHTML =
        '<p>从南境营地出发，沿石桥前往西、东、北三座观测台。校准仪器后回到白穹天文台。</p><h3>电脑操作</h3><div class="guide-grid">' +
        controls.map(([k, v]) => '<div><kbd>' + k + '</kbd><span>' + v + '</span></div>').join('') +
        '</div><h3>手机操作</h3><p>左手推摇杆，右手拖动画面转动视角。点按动作钮，按住疾跑可加速。飞行时按住跳跃抬升，按住疾跑俯冲。可同时移动、转向和操作。</p><h3>峡谷里的线索</h3><p>收集 3 枚星砂解锁二段跳。青色螺旋气流可以抬升并补充风翼能量。按扫描键寻找最近的失落信号。</p>' +
        btn('关闭手册', 'close', 'gold');
      return;
    }
    if (key === 'menu') {
      const isRace = ['countdown', 'running'].includes(this.race.status);
      this.content.innerHTML =
        '<p>当前进度自动保存在这台设备的浏览器中。</p><div class="choices">' +
        btn('继续探索', 'close', 'gold') +
        btn('探险手册', 'guide') +
        btn('声音 ' + (this.progress.sound ? '开启' : '关闭'), 'audio') +
        btn('返回营地', 'rescue') +
        (isRace ? btn('退出竞速', 'race-stop') : '') +
        btn('返回首页', 'home') +
        '</div>';
      return;
    }
    if (key === 'race') {
      const r = this.race,
        p = this.progress,
        result =
          r.status === 'success'
            ? '<h3>' +
              r.result.grade +
              ' · ' +
              r.time.toFixed(2) +
              ' 秒</h3><p>' +
              (r.result.record
                ? '个人最佳已保存，下次挑战可以看见本次飞行的残影。'
                : '航线完成。个人最佳残影已保留。') +
              '</p>'
            : r.status === 'failed'
              ? '<h3>航线中断</h3><p>' + r.result.reason + '</p>'
              : '';
      this.content.innerHTML =
        result +
        '<p>倒数三秒后展开风翼。75 秒内从亮起光环的正面穿过圆心，依次飞越 8 环。起飞后落地或超时将结束挑战。</p><p>飞行中持续推向目标。长按跳跃抬升，长按疾跑俯冲。青色上升气流会补充能量。</p><p class="status-line">个人最佳　' +
        (p.best ? p.best.time.toFixed(2) + ' 秒' : '尚无成绩') +
        '　·　金翼 ≤ 22 秒　银翼 ≤ 38 秒</p><div class="panel-actions">' +
        btn(result ? '重新挑战' : '开始挑战', 'race-start', 'gold') +
        btn('继续探索', 'race-continue') +
        '</div>';
      return;
    }
    if (key === 'mirrors') {
      this.content.innerHTML =
        '<p>光从西边射入。依照铜座次序，让光束依次转向 <b>北、东、南、东</b>，抵达东端的接收晶核。</p><p>走近一面镜子按交互，每次旋转 45°。核心点亮后，风翼能量上限升至 140。</p>' +
        btn('追踪折光庭院', 'track-mirrors') +
        btn('回到峡谷', 'close', 'gold');
      return;
    }
    if (key === 'journal') {
      const p = this.progress,
        tracked = p.tracked || nextMain(p);
      this.content.innerHTML =
        '<p>' +
        (p.ending
          ? '白穹已经苏醒。你仍能寻找星砂、解封档案和挑战风环。'
          : '唤醒三座观测台，将它们的星光汇入中央白穹。') +
        '</p><div class="quest-list">' +
        [...MAIN_KEYS, 'dome'].map((id) => this.entry(id, tracked)).join('') +
        '</div><h3>自由探索</h3><div class="quest-list">' +
        ['race', 'archive', 'mirrors'].map((id) => this.entry(id, tracked)).join('') +
        '</div>' +
        btn('自动追踪主线', 'track-auto') +
        btn('返回探索', 'close', 'gold');
      return;
    }
    if (key === 'records') {
      const p = this.progress;
      this.content.innerHTML =
        '<div class="records-list">' +
        [
          [icon('dome'), '观测台', p.stations.length + ' / 3'],
          [
            icon('star'),
            '星砂',
            p.grains.length +
              ' / 12 · ' +
              (p.grains.length >= 3 ? '二段跳已解锁' : '集齐 3 枚解锁二段跳'),
          ],
          [
            icon('wing'),
            '风翼',
            (p.archive ? '流金风翼' : '青碧风翼') + ' · 能量上限 ' + (p.mirrorSolved ? 140 : 100),
          ],
          [icon('ring'), '穿环个人最佳', p.best ? p.best.time.toFixed(2) + ' 秒' : '尚无成绩'],
        ]
          .map(
            ([i, a, b]) =>
              '<div class="entry">' + i + '<span><b>' + a + '</b><small>' + b + '</small></span></div>'
          )
          .join('') +
        '</div><h3>记忆铜片 · ' +
        p.echoes.length +
        ' / 3</h3>' +
        MEMORIES.map(
          (m, i) =>
            '<p>' +
            (i + 1) +
            ' · ' +
            m.area +
            '　' +
            (p.echoes.includes(i) ? m.text : '尚未读取，使用回声扫描探测信号。') +
            '</p>'
        ).join('') +
        '<h3>镜庭铭文</h3><p>从西边的光源出发，四次折射依次向北、东、南、东。靠近铜镜可旋转 45°。</p>' +
        btn('返回探索', 'close', 'gold');
      return;
    }
    if (key === 'map') {
      const tracked = this.progress.tracked || nextMain(this.progress);
      this.content.innerHTML =
        '<div class="map-paper"><svg aria-label="遗城完整地图，北方朝上"></svg></div><div class="legend"><span>▲ 探险者</span><span>✓ 已完成</span><span>┄ 石桥</span><b>北 ↑</b></div><h3>追踪地点</h3><div class="map-tools">' +
        Object.entries(SITES)
          .map(([id, s]) => btn(s.name, 'track-' + id, tracked === id ? 'active' : ''))
          .join('') +
        btn('自动主线', 'track-auto') +
        '</div><p class="status-line">导航标示目标的直线距离，请沿桥梁或自行选择飞行路线。</p>' +
        btn('返回探索', 'close', 'gold');
      const view = new MapView(this.content.querySelector('svg'), this.lands, false, (id) =>
        this.choose('track-' + id)
      );
      view.update(this.player.position, this.player.yaw, this.progress, targetInfo(tracked));
      return;
    }
  }
  entry(id, tracked) {
    const s = SITES[id],
      done = completed(id, this.progress);
    return (
      '<button data-choice="track-' +
      id +
      '" class="entry ' +
      (id === tracked ? 'selected' : '') +
      '">' +
      icon(siteIcon(id)) +
      '<span><b>' +
      s.name +
      '</b><small>' +
      detail[id] +
      '</small></span><em>' +
      (done
        ? '已完成'
        : tracked === id
          ? '追踪中'
          : '直线 ' + distance(this.player.position, s.pos) + ' m') +
      '</em></button>'
    );
  }
}
