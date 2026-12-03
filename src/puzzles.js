import './puzzles.css';
import { SITES, MEMORIES, MAIN_KEYS } from './atlas.js';
import {
  STARS,
  WATER_TARGET,
  STAR_ROUTE,
  completeStation,
  lightDome,
  unlockArchive,
  alignedInstrument,
  rotateWind,
  changeWater,
  chooseStar,
} from './expedition.js';

const TITLES = {
  wind: '校准风向铜针',
  water: '调平古水钟',
  stars: '描出风帆座',
  archive: '开启失落档案',
  dome: '点亮白穹',
};
const CLUES = {
  wind: '铜环上刻着「自落日之西，顺时针再走一刻」。每一刻是 45°，将铜针转到铭文所指的方向。',
  water: '水钟的共鸣线刻在第 5 格。入水阀每次加 3 格，排水阀每次减 2 格，水槽可容纳 8 格。',
  stars: '航海歌这样记下星路「港灯引路，桅顶乘光，南风送舟，白帆归航」。依次点亮歌中的四颗星。',
  archive: '档案锁依照铜片的原始次序排列。使用回声扫描寻找三段记忆，再把三位数字依次输入。',
  dome: '风、水与星的观测信号将在穹顶汇合。三座观测台都已苏醒时，就能重新启动这座古老天文台。',
};
const SUCCESS = {
  wind: '铜针已锁定。风之观测台向白穹发出了第一缕风信。',
  water: '水钟恢复了滴答声，新的观测信号正沿峡谷传向白穹。',
  stars: '风帆座已复原，北境的星光再次映上白穹。',
  archive: '三段记忆在此重逢。流金风翼已装配，下一次展翼便能看见翼面的金色纹饰。',
  dome: '沉寂的星图重新运转，峡谷中的三道回声终于有了回答。你已唤醒古老天文台，可以继续在遗城探险。',
};
const HEADINGS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const MARK = {
  wind: '<path d="M4 14h11a3 3 0 1 0-3-3m-9 7h13a2.8 2.8 0 1 1-2.5 4M5 10h3a3 3 0 1 0-2.5-4"/>',
  water:
    '<path d="M13 3c-2 4-7 9-7 13a7 7 0 0 0 14 0c0-4-5-9-7-13Z"/><path d="M9 17c.3 2 1.5 3.2 3.5 3.4"/>',
  stars:
    '<path d="m4 18 6-12 9 3 3 10-11-3-7 2Z"/><g fill="currentColor"><circle cx="4" cy="18" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="19" cy="9" r="2"/><circle cx="22" cy="19" r="2"/></g>',
  archive: '<path d="M4 8.5 13 5l9 3.5-9 4-9-4Zm0 0v10l9 4 9-4v-10M13 12.5v10"/><path d="m8 7 9.5 4"/>',
  dome: '<path d="M3 18h20M5 17.5a8 8 0 0 1 16 0M8 18v4m10-4v4M2 22h22M13 4v3m-2-1 2-3 2 3"/>',
};
function icon(key) {
  return (
    '<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">' +
    MARK[key] +
    '</svg>'
  );
}
function action(name, label, primary = false) {
  return (
    '<button type="button" class="puz-btn' +
    (primary ? ' puz-primary' : '') +
    '" data-action="' +
    name +
    '">' +
    label +
    '</button>'
  );
}
const artStart = (label) =>
  '<svg class="puz-art" role="img" aria-label="' + label + '" viewBox="0 0 300 150" fill="none">';
const compassPoint = (r, degrees) => {
  const a = (degrees * Math.PI) / 180;
  return [150 + r * Math.sin(a), 74 - r * Math.cos(a)];
};
function compass(progress) {
  const heading = progress.instruments.wind,
    degrees = heading * 45;
  let marks = '';
  for (let i = 0; i < 64; i++) {
    const bright = i % 8 === 0,
      mid = i % 4 === 0;
    const p = compassPoint(51, (i * 360) / 64),
      q = compassPoint(bright ? 43 : mid ? 45.5 : 48, (i * 360) / 64);
    marks +=
      '<path d="M' +
      p.join(' ') +
      ' L' +
      q.join(' ') +
      '" stroke="' +
      (bright ? '#e6b679' : '#618281') +
      '" stroke-width="' +
      (bright ? 1.7 : 1) +
      '"/>';
  }
  const art =
    artStart('机械罗盘，铜针指向' + HEADINGS[heading] + degrees + '度') +
    '<g stroke="#355657"><path d="M17 74h55m156 0h55M150 2v8m0 127v11"/><path d="m28 70 6 4-6 4m244-8-6 4 6 4"/></g>' +
    '<circle cx="150" cy="74" r="55.5" fill="#143436" stroke="#a98458"/><circle cx="150" cy="74" r="52.5" stroke="#436363"/>' +
    '<circle cx="150" cy="74" r="39" stroke="#496866" stroke-dasharray="2 4"/>' +
    marks +
    '<path d="m150 29 5 40 40 5-40 5-5 40-5-40-40-5 40-5Z" fill="#24494a"/>' +
    '<g fill="#a6bdb2" font-size="10" text-anchor="middle" font-family="monospace"><text x="150" y="12">N</text><text x="215" y="78">E</text><text x="150" y="142">S</text><text x="85" y="78">W</text></g>' +
    '<g transform="rotate(' +
    degrees +
    ' 150 74)"><path d="m150 33-7 40 7 7 7-7Z" fill="#efbd7f"/><path d="m150 33 7 40-7 7Z" fill="#be7951"/><path d="m150 112-5-36 5-5 5 5Z" fill="#719c99"/></g>' +
    '<circle cx="150" cy="74" r="5.4" fill="#233b39" stroke="#d0a46c"/><circle cx="150" cy="74" r="2" fill="#e9bb80"/></svg>';
  return (
    '<div class="puz-board">' +
    art +
    '</div><div class="puz-readout"><span>铜针指向</span><strong>' +
    HEADINGS[heading] +
    ' <em>' +
    String(degrees).padStart(3, '0') +
    '°</em></strong></div>'
  );
}

function waterClock(progress) {
  const level = progress.instruments.water,
    surface = 125 - level * 10.65,
    target = 125 - WATER_TARGET * 10.65;
  let graduation = '';
  for (let i = 0; i <= 8; i++) {
    const y = 125 - i * 10.65;
    graduation +=
      '<path d="M176 ' +
      y +
      'h' +
      (i % 2 === 0 ? '9' : '5') +
      '" stroke="' +
      (i === WATER_TARGET ? '#f2bb79' : '#89aaa2') +
      '"/>';
  }
  const art =
    artStart('水钟液位 ' + level + ' 格，目标 5 格') +
    '<defs><linearGradient id="puz-water-fill" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#64c6b5"/><stop offset="1" stop-color="#356b69"/></linearGradient></defs>' +
    '<g stroke="#52706d"><path d="M24 130h250M40 134h212M31 27h47m145 0h46"/></g>' +
    '<path d="M49 43h44q9 0 9 9v9h8M193 102h11q8 0 8 8v2q0 7 7 7h35" stroke="#554a3e" stroke-width="9"/>' +
    '<path d="M49 43h44q9 0 9 9v9h8M193 102h11q8 0 8 8v2q0 7 7 7h35" stroke="#b58b60" stroke-width="4"/>' +
    '<g fill="#b99265"><rect x="62" y="38" width="4" height="10" rx="1"/><rect x="248" y="114" width="4" height="10" rx="1"/></g>' +
    '<rect x="108" y="26" width="83" height="101" rx="3" fill="#173c40" stroke="#b18e65" stroke-width="2"/>' +
    (level
      ? '<path d="M110 ' +
        surface +
        'q9-2.3 19 0t20 0t20 0t20 0V124h-79Z" fill="url(#puz-water-fill)"/><path d="M110 ' +
        surface +
        'q9-2.3 19 0t20 0t20 0t20 0" stroke="#b0edce"/>'
      : '') +
    '<path d="M113 31v87" stroke="#90b3a7" opacity=".38"/>' +
    graduation +
    '<g fill="#bc956a"><path d="M101 26h97l-3 5h-92Z"/><path d="M103 125h93l3 5h-98Z"/></g>' +
    '<path d="M99 ' +
    target +
    'h100" stroke="#e7ac70" stroke-dasharray="3 4"/>' +
    '<path d="m202 ' +
    target +
    ' 5-3v6Z" fill="#e5ac70"/><text x="211" y="' +
    (target + 3) +
    '" fill="#e9b575" font-size="9">共鸣线 5</text>' +
    '<g fill="#a2bbb2" text-anchor="middle" font-size="9"><text x="61" y="59">入水 +3</text><text x="245" y="105">排水 −2</text></g></svg>';
  return (
    '<div class="puz-board">' +
    art +
    '</div><div class="puz-readout"><span>当前水位</span><strong>' +
    level +
    ' <em>/ 8 格</em></strong></div>'
  );
}

function starChart(progress) {
  const selected = progress.instruments.stars,
    solved = progress.stations.includes('stars');
  const points = selected.map((i) => STARS[i].x + ',' + STARS[i].y).join(' ');
  let field = '';
  for (let i = 0; i < 35; i++) {
    const x = ((17 + i * 61) % 278) + 3,
      y = ((9 + i * i * 7 + i * 3) % 138) + 3;
    field +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (i % 4 === 0 ? 1.2 : 0.65) +
      '" fill="#b7cbaf" opacity="' +
      (i % 4 === 0 ? 0.5 : 0.36) +
      '"/>';
  }
  const sky =
    '<svg viewBox="0 0 280 145" preserveAspectRatio="none" aria-hidden="true">' +
    field +
    '<g fill="none" stroke="#446668" stroke-width=".6" opacity=".6"><path d="M10 132Q107 41 273 72M12 106Q162 -9 276 49" stroke-dasharray="2 4"/></g>' +
    '<polyline points="' +
    points +
    '" fill="none" stroke="#daae76" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const nodes = STARS.map(({ name, x, y }, i) => {
    const order = selected.indexOf(i);
    return (
      '<button type="button" data-star="' +
      i +
      '" style="left:' +
      (100 * x) / 280 +
      '%;top:' +
      (100 * y) / 145 +
      '%" class="puz-star' +
      (order >= 0 ? ' lit' : '') +
      '" aria-pressed="' +
      (order >= 0) +
      '" aria-label="' +
      name +
      '"' +
      (solved ? ' disabled' : '') +
      '><i></i><span>' +
      name +
      '</span></button>'
    );
  }).join('');
  const sequence = selected.length ? selected.map((i) => STARS[i].name).join(' · ') : '等待第一颗星';
  return (
    '<div class="puz-board puz-star-board"><div class="puz-star-chart">' +
    sky +
    nodes +
    '</div></div><div class="puz-readout"><span>连接顺序</span><strong class="puz-sequence">' +
    sequence +
    '</strong></div>'
  );
}

function archiveBoard(p) {
  const disks = MEMORIES.map((memory, i) => {
    const read = p.echoes.includes(i);
    return (
      '<div class="puz-seal' +
      (read ? ' read' : '') +
      '"><span class="puz-seal-face"><b>' +
      (read ? memory.digit : '·') +
      '</b></span><span>' +
      ['第一枚', '第二枚', '第三枚'][i] +
      ' · ' +
      memory.area +
      '</span></div>'
    );
  }).join('');
  return '<div class="puz-board puz-seals" aria-label="铜片密码线索">' + disks + '</div>';
}

function domeBoard(p) {
  const art =
    artStart('天文台中央穹顶') +
    '<g stroke="#426466"><path d="M32 121h236m-220 5h205M33 75h41m152 0h41"/><circle cx="150" cy="76" r="52" stroke-dasharray="2 5"/></g>' +
    '<g stroke="#92b8ab" opacity=".6"><path d="m47 50 8-10 12 4m166-1 7 9 14-5"/></g>' +
    '<g fill="#d0b786"><circle cx="48" cy="50" r="1.8"/><circle cx="55" cy="40" r="1.7"/><circle cx="67" cy="44" r="1.7"/><circle cx="233" cy="43" r="1.8"/><circle cx="240" cy="52" r="1.5"/><circle cx="254" cy="47" r="1.7"/></g>' +
    (p.ending
      ? '<path d="m143 74 3-61 4-10 4 10 3 61Z" fill="#c7e2bf" opacity=".5"/><path d="M150 72V8" stroke="#e6f5ce"/>'
      : '') +
    '<path d="M94 91h112v5H94z" fill="#b59367"/><path d="M100 90a50 48 0 0 1 100 0Z" fill="#426f6a" stroke="#a4b6a3"/>' +
    '<g stroke="#9bb4a2"><path d="M150 42q-25 15-31 48m31-48q25 15 31 48m-31-48v48M108 66q42 21 84 0"/></g>' +
    '<g fill="#c5a474"><path d="M147 35h6v8h-6zM91 115h118v5H91zM99 96h9v19h-9zm18 0h7v19h-7zm22 0h7v19h-7zm17 0h7v19h-7zm22 0h7v19h-7zm16 0h8v19h-8z"/></g>' +
    '<path d="m150 26 3 6-3 5-3-5Z" fill="#e6be7f"/></svg>';
  return (
    '<div class="puz-board">' +
    art +
    '</div><div class="puz-signals">' +
    MAIN_KEYS.map(
      (k) =>
        '<span class="' + (p.stations.includes(k) ? 'lit' : '') + '"><i></i>' + SITES[k].name + '</span>'
    ).join('') +
    '</div>'
  );
}

export function renderPuzzle(
  element,
  key,
  progress,
  { notify = () => {}, changed = () => {}, close = () => {} } = {}
) {
  if (!Object.hasOwn(TITLES, key)) return;
  const section = document.createElement('section');
  section.className = 'puz puz--' + key;
  element.replaceChildren(section);
  const isDone = () =>
    key === 'archive'
      ? progress.archive
      : key === 'dome'
        ? progress.ending
        : progress.stations.includes(key);
  const inform = (message, error = false) => {
    const slot = section.querySelector('.puz-feedback');
    if (slot) {
      slot.textContent = message;
      slot.classList.toggle('puz-error', error);
    }
  };
  function sync(changeType = key) {
    changed(changeType);
  }
  function draw(message = '', error = false) {
    const focus = document.activeElement;
    const focusAction = section.contains(focus) && (focus.dataset.action || focus.dataset.star);
    const solved = isDone();
    section.classList.toggle('puz-solved', solved);
    const instrument = {
      wind: compass,
      water: waterClock,
      stars: starChart,
      archive: archiveBoard,
      dome: domeBoard,
    }[key](progress);
    let actions = '';
    if (solved) {
      actions = action('close', '继续探索', true);
    } else if (key === 'wind') {
      actions =
        action('wind-left', '逆转 45°') +
        action('wind-right', '顺转 45°') +
        action('align', '锁定铜针', true);
    } else if (key === 'water') {
      actions =
        action('water-fill', '注水 +3') +
        action('water-drain', '排水 −2') +
        action('align', '校验水位', true);
    } else if (key === 'stars') {
      actions = action('undo', '撤回一星') + action('align', '校验星图', true);
    } else if (key === 'archive') {
      actions =
        '<form class="puz-code"><label for="puz-code-input">档案密码</label><input id="puz-code-input" name="code" type="text" inputmode="numeric" maxlength="3" pattern="[0-9]{3}" placeholder="· · ·" autocomplete="off" aria-label="三位档案密码"><button type="submit" class="puz-btn puz-primary">解封档案</button></form>';
    } else {
      actions = action('dome', '点亮白穹', true);
    }
    section.innerHTML =
      '<header class="puz-heading"><span class="puz-symbol">' +
      icon(key) +
      '</span><h2>' +
      TITLES[key] +
      '</h2></header>' +
      '<p class="puz-clue">' +
      (solved ? SUCCESS[key] : CLUES[key]) +
      '</p>' +
      instrument +
      '<div class="puz-actions">' +
      actions +
      '</div><p class="puz-feedback" role="status" aria-live="polite"></p>';
    const follow =
      focusAction &&
      (section.querySelector('[data-action="' + focusAction + '"]') ||
        section.querySelector('[data-star="' + focusAction + '"]'));
    if (follow) follow.focus({ preventScroll: true });
    inform(message, error);
  }
  function complete(type) {
    sync(type);
    notify(
      key === 'archive'
        ? '已装配流金风翼'
        : key === 'dome'
          ? '白穹已点亮，主线完成'
          : SITES[key].name + '已唤醒'
    );
    draw();
    section.querySelector('[data-action="close"]')?.focus({ preventScroll: true });
  }

  section.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !section.contains(button)) return;
    const act = button.dataset.action;
    if (act === 'close') {
      close();
      return;
    }
    if (isDone()) return;
    if (button.dataset.star !== undefined) {
      if (!chooseStar(progress, Number(button.dataset.star))) {
        inform(
          progress.instruments.stars.length === 4
            ? '星图已连接四颗星。可校验星图，或撤回一星。'
            : '这颗星已经连入星路。',
          true
        );
        return;
      }
    } else if (act === 'wind-left' || act === 'wind-right') {
      rotateWind(progress, act === 'wind-left' ? -1 : 1);
    } else if (act === 'water-fill' || act === 'water-drain') {
      if (!changeWater(progress, act === 'water-fill' ? 3 : -2)) {
        inform(
          act === 'water-fill'
            ? '水槽容量为 8 格，本次注水会溢出。'
            : '余水不足 2 格，本次排水阀无法开启。',
          true
        );
        return;
      }
    } else if (act === 'undo') {
      if (!progress.instruments.stars.length) {
        inform('请先选择航海歌中的第一颗星。');
        return;
      }
      progress.instruments.stars.pop();
    } else if (act === 'align') {
      if (!alignedInstrument(progress, key)) {
        const clues = {
          wind: '铜针尚未共鸣。找到正西的 W，再顺时针转一刻。',
          water: '钟音未响。水面需要恰好落在第 5 格。',
          stars: '星路尚未吻合。依次连接港灯、桅顶、南风、白帆。',
        };
        inform(clues[key], true);
        return;
      }
      if (completeStation(progress, key)) complete(key);
      return;
    } else if (act === 'dome') {
      if (lightDome(progress)) complete('ending');
      else
        inform(
          '穹顶仍在等待' +
            MAIN_KEYS.filter((k) => !progress.stations.includes(k))
              .map((k) => SITES[k].name)
              .join('、') +
            '的信号。',
          true
        );
      return;
    } else return;
    sync('instrument');
    draw();
  });
  section.addEventListener('submit', (event) => {
    event.preventDefault();
    if (key !== 'archive' || isDone()) return;
    const input = event.target.elements.code;
    if (progress.echoes.length < MEMORIES.length) {
      inform('铜片尚未齐全，还需读取 ' + (MEMORIES.length - progress.echoes.length) + ' 段回声。', true);
    } else if (unlockArchive(progress, input.value.trim())) {
      complete('archive');
    } else {
      inform('密码未吻合，请按第一、第二、第三枚铜片的顺序重试。', true);
      input.select();
    }
  });
  draw();
}
