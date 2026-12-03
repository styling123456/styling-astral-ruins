const keyActions = {
  KeyM: 'map',
  KeyJ: 'journal',
  KeyR: 'records',
  Escape: 'menu',
  KeyE: 'interact',
  KeyF: 'wing',
  KeyQ: 'scan',
  Space: 'jump',
  Enter: 'enter',
};
const controlled = new Set([
  ...Object.keys(keyActions),
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
]);
export class Controls {
  constructor({ active, onAction, onLook }) {
    this.active = active;
    this.keys = new Set();
    this.axes = [0, 0];
    this.pressed = new Map();
    this.joystick = null;
    this.look = null;
    const down = (e) => {
      if (e.altKey || e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight'))
        return;
      if (!controlled.has(e.code)) return;
      const typing = e.target.matches?.('input,textarea,select,[contenteditable=true]');
      if (typing && e.code !== 'Escape') return;
      if (!active() && e.code !== 'Escape' && e.code !== 'Enter') return;
      if (e.code === 'Enter' && e.target.closest?.('button,dialog')) return;
      e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        if (keyActions[e.code]) onAction(keyActions[e.code]);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clear();
    });
    const joy = document.querySelector('#joystick');
    this.stick = joy.querySelector('i');
    const moveStick = (e) => {
      if (e.pointerId !== this.joystick) return;
      const b = joy.getBoundingClientRect(),
        r = b.width * 0.37;
      const dx = (e.clientX - b.left - b.width / 2) / r,
        dy = (e.clientY - b.top - b.height / 2) / r,
        length = Math.max(1, Math.hypot(dx, dy));
      this.axes = [dx / length, -dy / length];
      this.stick.style.transform =
        'translate(' + this.axes[0] * r * 0.65 + 'px,' + -this.axes[1] * r * 0.65 + 'px)';
    };
    joy.onpointerdown = (e) => {
      if (!active() || this.joystick !== null) return;
      e.preventDefault();
      this.joystick = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      moveStick(e);
    };
    joy.onpointermove = moveStick;
    joy.onlostpointercapture = (e) => {
      if (this.joystick === e.pointerId) {
        this.joystick = null;
        this.axes = [0, 0];
        this.stick.style.transform = '';
      }
    };
    for (const el of [document.querySelector('#viewport'), document.querySelector('#look-zone')]) {
      el.oncontextmenu = (e) => e.preventDefault();
      el.onpointerdown = (e) => {
        if (!active() || this.look !== null) return;
        e.preventDefault();
        this.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
        el.setPointerCapture(e.pointerId);
      };
      el.onpointermove = (e) => {
        if (this.look?.id !== e.pointerId || !active()) return;
        onLook(e.clientX - this.look.x, e.clientY - this.look.y);
        this.look.x = e.clientX;
        this.look.y = e.clientY;
      };
      el.onlostpointercapture = (e) => {
        if (this.look?.id === e.pointerId) this.look = null;
      };
    }
    for (const el of document.querySelectorAll('[data-action]')) {
      const name = el.dataset.action;
      el.onpointerdown = (e) => {
        if (!active()) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        this.pressed.set(e.pointerId, name);
        el.classList.add('held');
        if (name !== 'sprint') onAction(name);
      };
      el.onlostpointercapture = (e) => {
        this.pressed.delete(e.pointerId);
        el.classList.remove('held');
      };
      el.onclick = (e) => {
        if (e.detail === 0 && active()) onAction(name);
      };
    }
  }
  clear() {
    this.keys.clear();
    this.pressed.clear();
    this.axes = [0, 0];
    this.joystick = null;
    this.look = null;
    if (this.stick) this.stick.style.transform = '';
    document.querySelectorAll('.held').forEach((el) => el.classList.remove('held'));
  }
  sample() {
    const has = (...codes) => codes.some((k) => this.keys.has(k)),
      buttons = [...this.pressed.values()];
    const sprint = has('ShiftLeft', 'ShiftRight') || buttons.includes('sprint');
    return {
      forward: Math.max(
        -1,
        Math.min(1, this.axes[1] + Number(has('KeyW', 'ArrowUp')) - Number(has('KeyS', 'ArrowDown')))
      ),
      right: Math.max(
        -1,
        Math.min(1, this.axes[0] + Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft')))
      ),
      sprint,
      lift: has('Space') || buttons.includes('jump'),
      dive: sprint || has('ControlLeft', 'ControlRight'),
    };
  }
}
