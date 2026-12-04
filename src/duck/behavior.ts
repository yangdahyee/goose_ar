import * as THREE from 'three';
import {
  DRIVE_BOOST_RATE, DRIVE_FAST_AT, DRIVE_FAST_MULT, DRIVE_TURN_RATE, GO_STOP_DISTANCE_M, LOOK_ANGLE_RAD, LOOK_FIRST_S, LOOK_SECOND_S, LOOK_TURN_RATE, STEP_START_RAD, STEP_STOP_RAD, STOP_DISTANCE_M, TURN_RATE,
  WALK_SPEED_MULT, WALK_UNITS_PER_SEC,
} from '../config';
import type { Duck } from './duck';
import { driveStep, lookAroundYaw, stepToward, turnToward, wrapPi } from './motion';

/** walk = coming to the player, go = walking to a tapped spot, drive = steered with the joystick. All three use the Walk clip. */
export type DuckState = 'idle' | 'walk' | 'go' | 'dance' | 'drive';
const CLIP: Record<DuckState, string> = { idle: 'Idle', walk: 'Walk', go: 'Walk', dance: 'Dance', drive: 'Walk' };
const WATCH_TURN_RATE = 2; // rad/s: slowly keeps facing the player while idle or dancing

/** Idle -> come -> Walk -> Idle;  Idle -> tap -> Go -> Idle;  Idle -> dance -> Dance -> Idle. After a walk it looks around, then faces the player. */
export class DuckBehavior {
  state: DuckState = 'idle';
  private goal = new THREE.Vector2(); // x, z of the tapped spot
  /** Set on arrival: the heading it arrived with, which side it looks at first, and how long it has been looking. */
  private look: { base: number; side: 1 | -1; t: number } | null = null;
  /** Idle but turning on the spot: the feet step (Walk clip) so it does not slide round like a turntable. */
  private stepping = false;
  /** Joystick direction on the floor (x, z), set every frame by `drive`. */
  private input = new THREE.Vector2();
  /** False after joystick driving: the duck stays facing the way it went instead of turning back to the player. */
  private watching = true;
  /** Speed factor while driving: eases from 1 (normal) up to DRIVE_FAST_MULT when the stick is pulled all the way out. */
  private boost = 1;

  constructor(private duck: Duck, private onState: (s: DuckState, prev: DuckState) => void) {
    duck.setTimeScale(CLIP.walk, WALK_SPEED_MULT);
    duck.onFinished((clip) => {
      if (clip === CLIP.dance && this.state === 'dance') this.setState('idle');
    });
  }

  setState(next: DuckState) {
    const prev = this.state;
    this.state = next;
    this.stepping = false;
    this.setBoost(1);
    this.watching = !(next === 'idle' && prev === 'drive');
    // Arriving (not just being placed, not after a dance) starts a look around; any other change cancels it.
    this.look = next === 'idle' && (prev === 'walk' || prev === 'go')
      ? { base: this.duck.root.rotation.y, side: Math.random() < 0.5 ? 1 : -1, t: 0 }
      : null;
    this.duck.play(CLIP[next]);
    this.onState(next, prev);
  }

  /** Speed up (or slow down) the Walk clip together with the ground speed, so the feet match at any boost. */
  private setBoost(b: number) {
    if (b === this.boost) return;
    this.boost = b;
    this.duck.setTimeScale(CLIP.walk, WALK_SPEED_MULT * b);
  }

  callToMe() { this.setState('walk'); }
  goTo(point: THREE.Vector3) {
    this.goal.set(point.x, point.z);
    this.setState('go');
  }
  dance() { if (this.state !== 'dance') this.setState('dance'); }
  /** Steer with the joystick: (`dx`, `dz`) is the world direction on the floor, as long as the stick is pushed (0..1). Call every frame while held. */
  drive(dx: number, dz: number) {
    this.input.set(dx, dz);
    if (this.state !== 'drive') this.setState('drive');
  }
  /** The stick was released (or sits in its dead zone). Only ends joystick driving, never a walk the duck was sent on. */
  stopDrive() { if (this.state === 'drive') this.setState('idle'); }

  /** `player` is the camera position in world space. */
  update(dt: number, player: THREE.Vector3) {
    const root = this.duck.root;
    if (this.state === 'drive') {
      const target = Math.hypot(this.input.x, this.input.y) >= DRIVE_FAST_AT ? DRIVE_FAST_MULT : 1;
      const step = DRIVE_BOOST_RATE * dt;
      this.setBoost(this.boost + Math.min(step, Math.max(-step, target - this.boost)));
      const speed = WALK_UNITS_PER_SEC * WALK_SPEED_MULT * this.boost * root.scale.x;
      const s = driveStep(root.position.x, root.position.z, root.rotation.y, this.input.x, this.input.y, dt, speed, DRIVE_TURN_RATE);
      root.position.x = s.x;
      root.position.z = s.z;
      root.rotation.y = s.yaw;
    } else if (this.state === 'idle' && !this.watching) {
      // stopped by the joystick: stay as it is
    } else if (this.state === 'walk' || this.state === 'go') {
      const speed = WALK_UNITS_PER_SEC * WALK_SPEED_MULT * root.scale.x;
      const toPlayer = this.state === 'walk';
      const tx = toPlayer ? player.x : this.goal.x;
      const tz = toPlayer ? player.z : this.goal.y;
      const stop = toPlayer ? STOP_DISTANCE_M : GO_STOP_DISTANCE_M;
      const s = stepToward(root.position.x, root.position.z, root.rotation.y, tx, tz, dt, speed, TURN_RATE, stop);
      root.position.x = s.x;
      root.position.z = s.z;
      root.rotation.y = s.yaw;
      if (s.arrived) this.setState('idle');
    } else {
      const toPlayer = Math.atan2(player.x - root.position.x, player.z - root.position.z);
      let aim = toPlayer, rate = WATCH_TURN_RATE;
      if (this.look && this.state === 'idle') {
        this.look.t += dt;
        const around = lookAroundYaw(this.look.base, this.look.t, this.look.side, LOOK_ANGLE_RAD, LOOK_FIRST_S, LOOK_SECOND_S);
        if (around === null) this.look = null;
        else { aim = around; rate = LOOK_TURN_RATE; }
      }
      if (this.state === 'idle') {
        const off = Math.abs(wrapPi(aim - root.rotation.y));
        if (!this.stepping && off > STEP_START_RAD) this.stepping = true;
        else if (this.stepping && off < STEP_STOP_RAD) this.stepping = false;
        this.duck.play(this.stepping ? CLIP.walk : CLIP.idle);
      }
      root.rotation.y = turnToward(root.rotation.y, aim, rate, dt);
    }
  }
}
