/**
 * The fall of the two logs of the wordmark: a small physics run, done one time
 * when the module loads. Two discs drop into the slot between the R and the t,
 * hit the ground, each other and the letters, and come to rest side by side.
 * The page plays the recorded positions back on one linear clock.
 *
 * The two logs don't start alike: each has its own height, speed, drift and
 * spin, and the second one is the livelier. A fall where both do the same
 * thing looks made, not dropped.
 *
 * The run also records what the hits do: where a log kicks up dust, and how
 * the ground and the two letters shake. Each shake is a spring in the same run.
 *
 * The unit is the radius of a log. Only `+ - * /` and `Math.sqrt` are in the
 * run, so the server and each browser get the same numbers and the static
 * export hydrates.
 */

/** One log at each sample: the offset from its place in the word, and its turn. */
export interface LogTrack {
  /** To the right of its place, in radii. */
  x: number[]
  /** Below its place, in radii. A log in the air is negative. */
  y: number[]
  /** Clockwise, in degrees. */
  rotate: number[]
  /**
   * The share of the lead-in that is left: 1 at the start, 0 from the first
   * hit of the log. The page adds a fixed distance times this share, so a log
   * of each size starts above the top of the page. The share falls in a
   * straight line: that adds a constant speed, and the log still gets faster
   * on its way down, as a thing that falls does.
   */
  lead: number[]
}

/** A hit of a log on the ground that is hard enough for dust. */
export interface Impact {
  /** The position on the clock, from 0 to 1. */
  at: number
  /** Where the log is, in radii to the right of the place of the left log. */
  x: number
  /** The speed of the hit as a share of the hardest one, from 0 to 1. */
  strength: number
}

/**
 * How the hits move the wordmark, at each sample. Each track has its largest
 * value at 1 or -1, starts at 0, and is 0 from `calm` to the end, so the page
 * can play a track late for a letter that is far from the logs.
 */
export interface Shake {
  /** The ground after a log lands on it: up and down. */
  ground: number[]
  /** The R, then the t, after a log hits its side: positive leans to the right. */
  letters: [number[], number[]]
  /** The position on the clock from which each track is 0. */
  calm: number
}

export interface LogDrop {
  /** The length of the run, in milliseconds. */
  duration: number
  /** When the first log hits the ground, in milliseconds. */
  firstImpact: number
  /** The position of each sample on the clock, from 0 to 1. */
  input: number[]
  /** The left log, then the right log. */
  logs: [LogTrack, LogTrack]
  impacts: Impact[]
  shake: Shake
}

interface Body {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  spin: number
  /** How lively this log is: a factor on each bounce. */
  bounce: number
  /** The log hit the ground, a letter or the other log. */
  hit: boolean
}

/** A letter beside the logs, as a box on the ground. A log can hit its side or its top. */
interface Letter {
  left: number
  right: number
  top: number
}

/** A part that a hit moves and that comes back to its place. */
interface Spring {
  place: number
  speed: number
}

/** What the hits of one step do to the ground and to the two letters. */
interface Jolt {
  /** Each log that landed in this step: where, and how fast. */
  ground: { x: number; speed: number }[]
  /** The push on the side of the R and of the t, positive to the right. */
  letters: [number, number]
}

const GRAVITY = 70
const STEPS_PER_SECOND = 240
const STEPS_PER_SAMPLE = 3
const MAX_SECONDS = 5
/**
 * The page plays the run at this share of its speed. The path stays the same;
 * a lower number gives more time to see it.
 */
const PLAYBACK_RATE = 0.7

/** How much speed a hit keeps. Wood on soil is dull; wood on wood is livelier. */
const BOUNCE = { ground: 0.3, letter: 0.3, log: 0.4 }
/** Below this speed a hit doesn't bounce, so a log can come to rest. */
const REST_SPEED = 1.2
/** The share of its rolling speed a log on the ground loses each second. */
const ROLL_DRAG = 2.2
/** How fast the ground makes a sliding log roll, each second. */
const GRIP = 30
/** How much of the sliding speed between two logs turns them. */
const LOG_GRIP = 0.25
const LOG_FRICTION = 0.6

/** The room the two logs have between the letters, more than their own width. */
const SLACK = 0.05
/** The places of the two logs in the word. They touch, so the slot is four radii wide. */
const HOME = [0, 2] as const
/** The R at the left, as high as a capital, and the t at the right, a little lower. */
const LETTERS: Letter[] = [
  { left: -8, right: HOME[0] - 1 - SLACK, top: 2.5 },
  { left: HOME[1] + 1 + SLACK, right: 10, top: 2.3 },
]

/** The height the logs start at: above the top of the page on a phone and on a tablet. */
const START_HEIGHT = 27

/** The run ends on the exact places. The last part of it moves the logs there. */
const SETTLE_SECONDS = 0.25

/**
 * The spring of each shake: about seven swings a second on the page, and most
 * of a swing is gone before the next one.
 */
const SPRING = { pull: 4000, drag: 40 }
/** A landing slower than this share of the hardest one makes no dust. */
const DUST_SHARE = 0.25
const DEGREES = 180 / 3.141592653589793

function start(): [Body, Body] {
  return [
    { x: 0.8, y: START_HEIGHT, vx: -1.5, vy: -22, angle: 0, spin: 2, bounce: 1, hit: false },
    {
      x: 0.7,
      y: START_HEIGHT + 14,
      vx: -0.5,
      vy: -19,
      angle: 0,
      spin: -6,
      bounce: 1.25,
      hit: false,
    },
  ]
}

/** A log that moves right on a surface below it rolls clockwise. */
function roll(body: Body, dt: number) {
  body.spin += (body.vx - body.spin) * Math.min(1, GRIP * dt)
  body.vx -= body.vx * ROLL_DRAG * dt
}

function hitGround(body: Body, dt: number, jolt: Jolt) {
  if (body.y > 1) {
    return
  }
  body.hit = true
  body.y = 1
  if (body.vy < 0) {
    // A log that lies on the ground gets a little speed from gravity in each
    // step. That is not a landing.
    if (-body.vy > REST_SPEED) {
      jolt.ground.push({ x: body.x, speed: -body.vy })
    }
    body.vy = -body.vy * BOUNCE.ground * body.bounce
    if (body.vy < REST_SPEED) {
      body.vy = 0
    }
  }
  roll(body, dt)
}

function hitLetter(body: Body, index: 0 | 1, dt: number, jolt: Jolt) {
  const { left, right, top } = LETTERS[index] as Letter
  const dx = body.x - Math.min(Math.max(body.x, left), right)
  const dy = body.y - Math.min(Math.max(body.y, 0), top)
  const square = dx * dx + dy * dy
  if (square >= 1) {
    return
  }
  body.hit = true
  if (square === 0) {
    // The centre is in the letter: the top is the way out.
    body.y = top + 1
    body.vy = Math.max(body.vy, 0)
    return
  }
  const distance = Math.sqrt(square)
  const nx = dx / distance
  const ny = dy / distance
  body.x += nx * (1 - distance)
  body.y += ny * (1 - distance)
  const closing = body.vx * nx + body.vy * ny
  if (closing < 0) {
    if (-closing > REST_SPEED) {
      // The normal points from the letter to the log, so the push is against it.
      jolt.letters[index] += nx * closing
    }
    const keep = -closing * BOUNCE.letter * body.bounce
    const push = (keep < REST_SPEED ? 0 : keep) - closing
    body.vx += nx * push
    body.vy += ny * push
  }
  if (ny > 0.7) {
    roll(body, dt)
  }
}

function hitEachOther(a: Body, b: Body) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  if (distance >= 2 || distance === 0) {
    return
  }
  const nx = dx / distance
  const ny = dy / distance
  const overlap = (2 - distance) / 2
  a.x -= nx * overlap
  a.y -= ny * overlap
  b.x += nx * overlap
  b.y += ny * overlap

  a.hit = true
  b.hit = true

  const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  if (closing >= 0) {
    return
  }
  const push = (-(1 + (BOUNCE.log * (a.bounce + b.bounce)) / 2) * closing) / 2
  a.vx -= nx * push
  a.vy -= ny * push
  b.vx += nx * push
  b.vy += ny * push

  // The y axis points up here and the turn is clockwise, so the sign flips.
  const sliding = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx
  // Friction is never more than a share of the push, so two logs that rest
  // on each other don't spin each other up.
  const limit = push * LOG_FRICTION
  const turn = Math.max(-limit, Math.min(limit, sliding * LOG_GRIP))
  a.spin -= turn
  b.spin -= turn
}

function atRest(bodies: [Body, Body]) {
  return bodies.every(
    ({ y, vx, vy, spin }) => y < 1.001 && vx * vx + vy * vy < 0.01 && spin * spin < 0.01,
  )
}

function round(value: number) {
  return Math.round(value * 1000) / 1000
}

function swing(spring: Spring, kick: number, dt: number) {
  spring.speed += kick
  spring.speed -= (SPRING.pull * spring.place + SPRING.drag * spring.speed) * dt
  spring.place += spring.speed * dt
}

/** A track with its largest value at 1 or -1. A track with no motion stays at 0. */
function normalise(track: number[], peak: number) {
  return track.map((value) => (peak === 0 ? 0 : round(value / peak)))
}

function peakOf(track: number[]) {
  return track.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0)
}

function simulate(): LogDrop {
  const dt = 1 / STEPS_PER_SECOND
  const bodies = start()
  const samples: [Body, Body][] = []
  const springs = {
    ground: { place: 0, speed: 0 },
    r: { place: 0, speed: 0 },
    t: { place: 0, speed: 0 },
  }
  const shakes: [number, number, number][] = []
  const landings: { step: number; x: number; speed: number }[] = []
  let firstImpact = 0
  let restSteps = 0

  for (let step = 0; step < MAX_SECONDS * STEPS_PER_SECOND; step++) {
    if (step % STEPS_PER_SAMPLE === 0) {
      samples.push([{ ...bodies[0] }, { ...bodies[1] }])
      shakes.push([springs.ground.place, springs.r.place, springs.t.place])
    }
    const jolt: Jolt = { ground: [], letters: [0, 0] }
    for (const body of bodies) {
      body.vy -= GRAVITY * dt
      body.x += body.vx * dt
      body.y += body.vy * dt
      body.angle += body.spin * dt
    }
    for (let pass = 0; pass < 4; pass++) {
      hitEachOther(bodies[0], bodies[1])
      for (const body of bodies) {
        hitLetter(body, 0, dt / 4, jolt)
        hitLetter(body, 1, dt / 4, jolt)
        hitGround(body, dt / 4, jolt)
      }
    }
    for (const landing of jolt.ground) {
      landings.push({ step, ...landing })
    }
    swing(
      springs.ground,
      jolt.ground.reduce((sum, { speed }) => sum + speed, 0),
      dt,
    )
    swing(springs.r, jolt.letters[0], dt)
    swing(springs.t, jolt.letters[1], dt)
    if (firstImpact === 0 && bodies.some(({ hit }) => hit)) {
      firstImpact = (step * 1000) / STEPS_PER_SECOND / PLAYBACK_RATE
    }
    restSteps = atRest(bodies) ? restSteps + 1 : 0
    if (restSteps > STEPS_PER_SECOND / 10) {
      break
    }
  }
  samples.push([{ ...bodies[0] }, { ...bodies[1] }])
  shakes.push([springs.ground.place, springs.r.place, springs.t.place])

  const last = samples.length - 1
  const settleSamples = Math.round((SETTLE_SECONDS * STEPS_PER_SECOND) / STEPS_PER_SAMPLE)
  const end = samples[last] as [Body, Body]
  // The log that ends on the left is the left o, whichever one fell first.
  const order = end[0].x <= end[1].x ? [0, 1] : [1, 0]

  const logs = order.map((bodyIndex, place) => {
    const home = HOME[place] as number
    const final = end[bodyIndex] as Body
    const track: LogTrack = { x: [], y: [], rotate: [], lead: [] }
    const firstHit = samples.findIndex((sample) => (sample[bodyIndex] as Body).hit)
    samples.forEach((sample, index) => {
      const body = sample[bodyIndex] as Body
      // 0 until the settle starts, then a smooth step to 1 at the end.
      const t = Math.max(0, (index - (last - settleSamples)) / settleSamples)
      const settle = t * t * (3 - 2 * t)
      track.x.push(round(body.x - home - (final.x - home) * settle))
      track.y.push(round(-(body.y - 1) + (final.y - 1) * settle))
      // The turn stays as the fall made it: each log rests at an angle of its
      // own. Two logs that end as they are drawn look placed, not dropped.
      track.rotate.push(round(body.angle * DEGREES))
      track.lead.push(round(Math.max(0, 1 - index / firstHit)))
    })
    return track
  }) as [LogTrack, LogTrack]

  // Each shake is gone one settle time before the end, also when a spring
  // still swings: 1 until two settle times before the end, then a smooth step to 0.
  const calmFrom = last - settleSamples
  const shakeTrack = (part: 0 | 1 | 2) =>
    shakes.map((shake, index) => {
      const t = Math.min(1, Math.max(0, (calmFrom - index) / settleSamples))
      return (shake[part] as number) * t * t * (3 - 2 * t)
    })
  const [groundShake, rShake, tShake] = [shakeTrack(0), shakeTrack(1), shakeTrack(2)]
  // One scale for the two letters, so a soft hit stays soft beside a hard one.
  const letterPeak = Math.max(peakOf(rShake), peakOf(tShake))

  const hardest = landings.reduce((peak, { speed }) => Math.max(peak, speed), 0)
  const impacts = landings
    .filter(({ speed }) => speed >= hardest * DUST_SHARE)
    .map(({ step, x, speed }) => ({
      at: round(step / STEPS_PER_SAMPLE / last),
      x: round(x),
      strength: round(speed / hardest),
    }))

  return {
    duration: Math.round((last * STEPS_PER_SAMPLE * 1000) / STEPS_PER_SECOND / PLAYBACK_RATE),
    firstImpact: Math.round(firstImpact),
    input: samples.map((_, index) => index / last),
    logs,
    impacts,
    shake: {
      ground: normalise(groundShake, peakOf(groundShake)),
      letters: [normalise(rShake, letterPeak), normalise(tShake, letterPeak)],
      calm: calmFrom / last,
    },
  }
}

export const LOG_DROP = simulate()
