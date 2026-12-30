import { groundAt } from '@/engine/aquarium/substrate';
import { extentsOf } from '@/engine/objects/objects';
import type { Aquarium, DesignDocument, SceneObject, Vec3 } from '@/types/design';

/** Where the camera is at one end of a move. Lengths in centimetres, angles in degrees. */
export type Pose = {
  /** What the camera points at. */
  look: Vec3;
  /** Width and height around that point that must fit in the picture. */
  frame: [across: number, up: number];
  /** Direction the camera is in, seen from there: round to the right, and up. */
  round: number;
  above: number;
  /** Gap between the camera and the front glass. */
  gap: number;
  /** What is sharp, if not the point the camera looks at. */
  focus?: Vec3;
};

export type Shot = {
  name: string;
  seconds: number;
  from: Pose;
  to: Pose;
  /** Width of the lens opening. A wider one blurs more of what is nearer and further. */
  opening: number;
};

export type CameraPlace = {
  eye: Vec3;
  look: Vec3;
  frame: [number, number];
  /** Distance to what is sharp, measured straight ahead. */
  focus: number;
};

const RAD = Math.PI / 180;
/** Width of the widest picture shown, for each unit of height. */
const WIDEST = 21 / 9;
/** Seconds taken to fade in from black, and out again. */
const FADE = 0.5;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixVec = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => mix(v, b[i], t)) as Vec3;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

type Subject = { object: SceneObject; middle: Vec3; size: Vec3; min: Vec3; max: Vec3 };

function subjectOf(object: SceneObject): Subject {
  const { min, max } = extentsOf(object);
  const at = (v: number, i: number) => v + object.position[i];
  const [low, high] = [min.map(at) as Vec3, max.map(at) as Vec3];
  return {
    object,
    min: low,
    max: high,
    middle: mixVec(low, high, 0.5),
    size: high.map((v, i) => v - low[i]) as Vec3,
  };
}

/** Share of a subject, from 0 to 1, that no single piece in front of it covers. */
function inView(s: Subject, others: Subject[]) {
  const overlap = (o: Subject, axis: number) =>
    Math.max(0, Math.min(s.max[axis], o.max[axis]) - Math.max(s.min[axis], o.min[axis]));
  const covered = others
    .filter((o) => o !== s && o.middle[2] > s.middle[2])
    .map((o) => (overlap(o, 0) * overlap(o, 1)) / (s.size[0] * s.size[1]));
  return 1 - Math.max(0, ...covered);
}

/** Up to `count` subjects that are easy to see, each a different kind if there are enough. */
function pickDetails(subjects: Subject[], all: Subject[], count: number) {
  const ranked = subjects
    .map((s) => ({ s, score: inView(s, all) * Math.sqrt(s.size[0] * s.size[1]) }))
    .sort((a, b) => b.score - a.score)
    .map(({ s }) => s);
  const kinds = new Set<string>();
  const isNew = ({ object }: Subject) =>
    !kinds.has(object.assetId) && kinds.add(object.assetId) !== undefined;
  return ranked.filter(isNew).slice(0, count);
}

/**
 * Plans a short film of a design, as aquascapers shoot once a tank is finished: a slow approach,
 * a low slide along the front, close-ups of the best pieces, and a last look at the whole.
 * The camera always stays in front of the glass. Empty if there is nothing to film.
 */
export function planShots(design: DesignDocument): Shot[] {
  const tank = design.aquarium;
  const all = design.objects.filter((o) => o.visible).map(subjectOf);
  if (all.length === 0) return [];

  const { length: L, width: W, height: H } = tank;
  const isPlant = (s: Subject) => s.object.category === 'plants';
  const bulk = (s: Subject) => s.size[0] * s.size[1] * inView(s, all);
  const hero = [...all].sort(
    (a, b) => Number(isPlant(a)) - Number(isPlant(b)) || bulk(b) - bulk(a),
  )[0];
  const rest = all.filter((s) => s !== hero);
  const plants = rest.filter(isPlant);
  const details = pickDetails(plants.length ? plants : rest, all, 3);
  const top = Math.max(...all.map((s) => s.max[1]));
  // From the side a piece is on, so that its background is the back of the tank, not the room.
  const sideOf = (s: Subject) => (s.middle[0] < 0 ? -1 : 1);
  /** Keeps the side glass out of a close picture this tall, even if its subject is then off centre. */
  const across = (x: number, up: number) => {
    const most = Math.max(0, L / 2 - up * WIDEST * 0.65);
    return clamp(x, -most, most);
  };

  const whole: Pose = {
    look: [0, H * 0.46, 0],
    frame: [L * 1.12, H * 1.1],
    round: 0,
    above: 3,
    gap: L * 1.1,
  };
  const shots: Shot[] = [
    {
      name: 'The whole tank',
      seconds: 7,
      from: { ...whole, frame: [L * 1.3, H * 1.3], round: -16, above: 7 },
      to: { ...whole, frame: [L * 0.94, H * 0.94], round: -5 },
      opening: 0.5,
    },
  ];

  const lowUp = clamp(top * 0.5, 7, H * 0.5);
  const slide = (x: number): Pose => ({
    look: [x, groundAt(tank, x, W * 0.2) + lowUp * 0.42, W * 0.12],
    frame: [L * 0.36, lowUp],
    round: x > 0 ? 6 : -6,
    above: 4,
    gap: 34,
  });
  shots.push({
    name: 'Low along the front',
    seconds: 7,
    from: slide(-L * 0.2),
    to: slide(L * 0.2),
    opening: 2,
  });

  const heroFrame = (share: number): Pose['frame'] => [
    Math.max(12, hero.size[0] * share),
    Math.max(8, hero.size[1] * share),
  ];
  shots.push({
    name: hero.object.name,
    seconds: 7,
    from: {
      look: hero.middle,
      frame: heroFrame(1.15),
      round: 16 * sideOf(hero),
      above: 9,
      gap: 60,
    },
    to: { look: hero.middle, frame: heroFrame(0.9), round: -4 * sideOf(hero), above: 4, gap: 52 },
    opening: 2,
  });

  details.forEach((s, i) => {
    const up = clamp(s.size[1] * 0.62, 5, 15);
    const at = (share: number): Vec3 => [
      across(s.middle[0], up),
      clamp(mix(s.min[1], s.max[1], share), s.min[1] + up * 0.4, Math.max(s.max[1], up * 0.5)),
      // Sharp on the leaves nearest the camera, where the eye goes.
      s.middle[2] + s.size[2] * 0.32,
    ];
    const side = sideOf(s);
    const near = { frame: [up * 1.6, up] as Pose['frame'], gap: 36 }; // Tall plants are looked up along; low ones are moved past.
    const isTall = s.size[1] > 12;
    shots.push({
      name: s.object.name,
      seconds: 6,
      from: { ...near, look: at(isTall ? 0.3 : 0.55), round: 16 * side, above: i % 2 ? 12 : 5 },
      to: { ...near, look: at(isTall ? 0.8 : 0.6), round: 2 * side, above: 5 },
      opening: 2.8,
    });
  });

  // One piece in front of another: hold still and let the focus travel between them.
  const front = [...details, ...rest].find((s) => s.middle[2] > hero.middle[2] + 3);
  if (front) {
    const middle = mixVec(front.middle, hero.middle, 0.5);
    const look: Vec3 = [across(middle[0], clamp(top * 0.55, 9, 18)), middle[1], middle[2]];
    const pose: Pose = {
      look,
      frame: [
        clamp(Math.abs(front.middle[0] - hero.middle[0]) + 12, 18, L * 0.6),
        clamp(top * 0.55, 9, 18),
      ],
      round: 6 * sideOf(front),
      above: 5,
      gap: 36,
    };
    shots.push({
      name: `${front.object.name} to ${hero.object.name}`,
      seconds: 6,
      from: { ...pose, focus: front.middle },
      to: { ...pose, round: 3 * sideOf(front), focus: hero.middle },
      opening: 3.6,
    });
  }

  shots.push(
    {
      name: 'From above',
      seconds: 6,
      from: {
        ...whole,
        look: [-L * 0.08, top * 0.3, 0],
        frame: [L * 0.7, W],
        round: -12,
        above: 42,
      },
      to: { ...whole, look: [L * 0.08, top * 0.3, 0], frame: [L * 0.7, W], round: 12, above: 34 },
      opening: 0.8,
    },
    {
      name: 'The finished aquascape',
      seconds: 8,
      from: { ...whole, frame: [L * 0.8, H * 0.8], round: 6 },
      to: { ...whole, frame: [L * 1.25, H * 1.25], round: 0 },
      opening: 0.4,
    },
  );
  return shots;
}

/** Starts and stops gently, but never quite stands still. */
const ease = (t: number) => mix(t, t * t * (3 - 2 * t), 0.7);

export function cameraAt(shot: Shot, share: number, tank: Aquarium): CameraPlace {
  const t = ease(clamp(share, 0, 1));
  const { from, to } = shot;
  const look = mixVec(from.look, to.look, t);
  const round = mix(from.round, to.round, t) * RAD;
  const above = mix(from.above, to.above, t) * RAD;
  const away: Vec3 = [
    Math.sin(round) * Math.cos(above),
    Math.sin(above),
    Math.cos(round) * Math.cos(above),
  ];
  const distance = (tank.width / 2 + mix(from.gap, to.gap, t) - look[2]) / away[2];
  const sharp = mixVec(from.focus ?? from.look, to.focus ?? to.look, t);
  return {
    eye: look.map((v, i) => v + away[i] * distance) as Vec3,
    look,
    frame: [mix(from.frame[0], to.frame[0], t), mix(from.frame[1], to.frame[1], t)],
    focus: distance - away.reduce((sum, v, i) => sum + v * (sharp[i] - look[i]), 0),
  };
}

export type Moment = {
  index: number;
  /** How far through the shot, from 0 to 1. */
  share: number;
  /** 0 is black, 1 is fully lit. */
  light: number;
};

/** What the film shows at a time in seconds. It starts again when it reaches the end. */
export function momentAt(shots: Shot[], seconds: number): Moment {
  const total = shots.reduce((sum, s) => sum + s.seconds, 0);
  let left = ((seconds % total) + total) % total;
  let index = 0;
  while (index < shots.length - 1 && left >= shots[index].seconds) left -= shots[index++].seconds;
  const { seconds: length } = shots[index];
  return { index, share: left / length, light: clamp(Math.min(left, length - left) / FADE, 0, 1) };
}

/** When a shot begins, in seconds from the start of the film. */
export const startOf = (shots: Shot[], index: number) =>
  shots.slice(0, index).reduce((sum, s) => sum + s.seconds, 0);
