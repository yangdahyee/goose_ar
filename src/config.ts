// Tunables. Model units come from Blender (the duck is ~2.9 units tall with the hat).
// How tall the duck is in AR, in metres. It was a fixed 0.3 (a toy), which felt small from 1.5 m away on the floor;
// the size button in AR cycles through these, and the choice is remembered.
export const DUCK_HEIGHT_M = 0.45;   // duck height in AR (was 0.3 until the size experiment)
export const DEFAULT_LOOK: 'glass' | 'plain' = 'glass'; // used when nothing is stored; ?look=plain|glass overrides

// Walking. WALK_UNITS_PER_SEC is the ground speed at which the Walk clip's feet do not slide
// (model units per second at timeScale 1; see README). In AR it is multiplied by the duck's scale.
export const WALK_UNITS_PER_SEC = 2.1;
export const WALK_SPEED_MULT = 1.8;   // plays Walk faster; ground speed scales with it so feet still match
export const STOP_DISTANCE_M = 0.5;   // stops this far from the player
export const TURN_RATE = 5;           // rad/s when turning toward the player

// After arriving the duck looks around before it turns to the player: first to one side, then to the other.
export const LOOK_TURN_RATE = 1.8;    // rad/s: slower than walking turns, so it reads as curious, not startled
export const LOOK_ANGLE_RAD = 0.85;   // how far to each side of the arrival heading (about 49 degrees)
export const LOOK_FIRST_S = 1.1;      // seconds spent on the first side (turn + pause)
export const LOOK_SECOND_S = 2.0;     // seconds on the second side; then it faces the player
// Turning on the spot: the duck steps (plays Walk) while it is more than STEP_START_RAD off its aim, and goes back to
// Idle once within STEP_STOP_RAD. Two thresholds so it does not flicker between the clips near the boundary.
export const STEP_START_RAD = 0.3;    // about 17 degrees
export const STEP_STOP_RAD = 0.06;    // about 3 degrees

// Tap to move
export const GO_STOP_DISTANCE_M = 0.03; // how close to the tapped spot the duck stops
export const MAX_TAP_DISTANCE_M = 6;    // ignore taps whose floor hit is farther than this from the camera

// Looking for the floor: after this many seconds without one, the card shows a second tip, then offers "그냥 놓기".
export const SCAN_SECOND_TIP_S = 4;
export const PLACE_ANYWAY_S = 8;

// Joystick driving (the stick on the left of the AR screen)
export const DRIVE_TURN_RATE = 7;       // rad/s: snappier than the walk-to-a-spot turn, so the stick feels direct
export const STICK_DEADZONE = 0.15;     // fraction of the stick's travel that is ignored
// Pulling the stick (almost) all the way out makes the duck walk faster. The Walk clip plays faster by the same factor,
// so the feet still do not slide.
export const DRIVE_FAST_AT = 0.9;       // stick pull (0..1, after the dead zone) from which it walks fast
export const DRIVE_FAST_MULT = 1.6;     // fast walk = this times the normal drive speed
export const DRIVE_BOOST_RATE = 3;      // per second: how quickly the speed eases between normal and fast (no jerk)
