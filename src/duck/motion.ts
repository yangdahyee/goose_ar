export interface Step { x: number; z: number; yaw: number; arrived: boolean }

const TAU = Math.PI * 2;
/** Metres. Without it the duck can stop at exactly `stopDist` yet never count as arrived (floating-point error). */
const ARRIVE_EPS = 1e-3;
export const wrapPi = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Rotate toward `desired` (rad) at most `rate * dt`. */
export function turnToward(yaw: number, desired: number, rate: number, dt: number): number {
  return yaw + clamp(wrapPi(desired - yaw), -rate * dt, rate * dt);
}

/**
 * One walking step on the floor plane. The duck faces +Z at yaw 0 (forward = (sin yaw, cos yaw)).
 * It turns toward the target first and slows down for sharp turns; it never goes closer than `stopDist`.
 */
export function stepToward(
  x: number, z: number, yaw: number,
  tx: number, tz: number,
  dt: number, speed: number, turnRate: number, stopDist: number,
): Step {
  const dx = tx - x, dz = tz - z;
  const dist = Math.hypot(dx, dz);
  if (dist <= stopDist + ARRIVE_EPS) return { x, z, yaw, arrived: true };

  const desired = Math.atan2(dx, dz);
  const newYaw = turnToward(yaw, desired, turnRate, dt);
  const misalign = wrapPi(desired - newYaw);
  const move = Math.min(Math.max(0, Math.cos(misalign)) * speed * dt, dist - stopDist);
  return { x: x + Math.sin(newYaw) * move, z: z + Math.cos(newYaw) * move, yaw: newYaw, arrived: false };
}

/**
 * The heading to aim for while looking around: first `angle` to one side of `base`, then the same angle to the other
 * side (`side` is +1 or -1 for which side comes first). `null` once `elapsed` passes both phases: the look is over.
 */
export function lookAroundYaw(base: number, elapsed: number, side: 1 | -1, angle: number, firstS: number, secondS: number): number | null {
  if (elapsed < firstS) return base + side * angle;
  if (elapsed < firstS + secondS) return base - side * angle;
  return null;
}

/**
 * Joystick to world direction. `sx` is stick right (+) / left (-), `sy` is stick up (+) / down (-). (`hx`, `hz`) is the
 * unit direction the player is facing on the floor, so "up" on the stick walks away from the player, whichever way
 * they turn. Returns a vector as long as the stick is pushed (0..1).
 */
export function stickToWorld(sx: number, sy: number, hx: number, hz: number): { x: number; z: number } {
  // right of heading (hx, hz) on the floor, seen from above with Y up, is (-hz, hx)
  return { x: hx * sy - hz * sx, z: hz * sy + hx * sx };
}

/** One step of joystick driving: turn toward the pushed direction (`dx`, `dz`) and walk at `speed`, slower while still turning. */
export function driveStep(
  x: number, z: number, yaw: number,
  dx: number, dz: number,
  dt: number, speed: number, turnRate: number,
): Step {
  if (Math.hypot(dx, dz) < 1e-6) return { x, z, yaw, arrived: true };
  const desired = Math.atan2(dx, dz);
  const newYaw = turnToward(yaw, desired, turnRate, dt);
  const move = Math.max(0, Math.cos(wrapPi(desired - newYaw))) * speed * dt;
  return { x: x + Math.sin(newYaw) * move, z: z + Math.cos(newYaw) * move, yaw: newYaw, arrived: false };
}
