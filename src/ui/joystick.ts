import { STICK_DEADZONE } from '../config';

/**
 * The on-screen stick in the AR overlay. `x` is right (+) / left (-) and `y` is up (+) / down (-), as a point in the
 * unit circle; both are 0 while nothing touches it or the knob sits inside the dead zone. It is a fixed stick: the
 * knob follows the finger, and springs back to the middle on release.
 */
export class Joystick {
  x = 0;
  y = 0;
  private pointer: number | null = null;
  private cx = 0;
  private cy = 0;
  private travel = 1;
  private readonly knob: HTMLElement;

  constructor(private readonly el: HTMLElement) {
    this.knob = el.querySelector<HTMLElement>('.knob')!;
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
  }

  /** A finger is on the stick. */
  get held() { return this.pointer !== null; }

  /** Let go of the stick, e.g. when it is hidden. */
  reset() {
    if (this.pointer !== null && this.el.hasPointerCapture(this.pointer)) this.el.releasePointerCapture(this.pointer);
    this.pointer = null;
    this.x = this.y = 0;
    this.knob.style.transform = '';
    this.el.classList.remove('held');
  }

  private down = (e: PointerEvent) => {
    if (this.pointer !== null) return;       // one finger at a time
    e.preventDefault();
    this.pointer = e.pointerId;
    this.el.setPointerCapture(e.pointerId);
    const r = this.el.getBoundingClientRect();
    this.cx = r.left + r.width / 2;
    this.cy = r.top + r.height / 2;
    this.travel = (r.width - this.knob.offsetWidth) / 2;   // the knob's centre can go this far from the middle
    this.el.classList.add('held');
    this.move(e);
  };

  private move = (e: PointerEvent) => {
    if (e.pointerId !== this.pointer) return;
    let dx = (e.clientX - this.cx) / this.travel;
    let dy = (e.clientY - this.cy) / this.travel;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.knob.style.transform = `translate(${dx * this.travel}px, ${dy * this.travel}px)`;
    const m = Math.min(len, 1);
    if (m < STICK_DEADZONE) { this.x = this.y = 0; return; }
    const k = (m - STICK_DEADZONE) / (1 - STICK_DEADZONE) / m;   // rescale so the output still spans 0..1 outside the dead zone
    this.x = dx * k;
    this.y = -dy * k;                                              // screen y grows downward; the stick's y grows upward
  };

  private up = (e: PointerEvent) => {
    if (e.pointerId !== this.pointer) return;
    this.reset();
  };
}
