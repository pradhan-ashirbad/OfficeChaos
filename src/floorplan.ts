// The rendered furniture, movement, attack traces and AI share these footprints.
export type Point = { x: number; z: number };
export const halfWidth = 16,
  halfDepth = 10.5;
const clearance = 0.79;
export const limitX = halfWidth - clearance,
  limitZ = halfDepth - clearance;
export const fixtures = [
  { kind: "boardTable", x: -12.76, z: -7.78, w: 5.25, d: 3.25 },
  { kind: "glass", x: -13.55, z: -3.85, w: 4.9, d: 0.15 },
  { kind: "glass", x: -6.72, z: -8.36, w: 0.15, d: 4.28 },
  { kind: "counter", x: 11.75, z: -9.17, w: 8.5, d: 2.66 },
  { kind: "bar", x: 10.97, z: -4.65, w: 5.05, d: 1.69 },
  { kind: "desks", x: -8.6, z: 0.83, w: 6.25, d: 3.48 },
  { kind: "desks", x: 8.6, z: 0.83, w: 6.25, d: 3.48 },
  { kind: "files", x: -14.92, z: 1.2, w: 2.16, d: 3.6 },
  { kind: "copier", x: -10.78, z: 7.86, w: 5.84, d: 2.51 },
  { kind: "reception", x: -0.68, z: 8.86, w: 6.56, d: 2.06 },
  { kind: "sofa", x: 11.33, z: 9.24, w: 6.84, d: 2.52 },
  { kind: "coffee", x: 11.33, z: 6.67, w: 3.33, d: 1.28 },
] as const;

function bounds({ x, z, w, d }: (typeof fixtures)[number], margin: number) {
  return {
    left: x - w / 2 - margin,
    right: x + w / 2 + margin,
    back: z - d / 2 - margin,
    front: z + d / 2 + margin,
  };
}
type Rect = ReturnType<typeof bounds>;
const solid = fixtures.map((f) => bounds(f, 0));
const barriers = fixtures
  .filter((f) => f.kind === "glass")
  .map((f) => bounds(f, 0.12));
const walls = fixtures.map((f) => bounds(f, clearance));
export const walkable = ({ x, z }: Point) =>
  Math.abs(x) <= limitX &&
  Math.abs(z) <= limitZ &&
  !walls.some((w) => x > w.left && x < w.right && z > w.back && z < w.front);

// Resolve one axis at a time so diagonal movement slides along a desk edge.
export function move(o: Point, dx: number, dz: number) {
  let x = Math.max(-limitX, Math.min(limitX, o.x + dx));
  let z = Math.max(-limitZ, Math.min(limitZ, o.z + dz));
  for (const w of walls) {
    if (o.z <= w.back || o.z >= w.front) continue;
    if (o.x <= w.left) x = Math.min(x, w.left);
    if (o.x >= w.right) x = Math.max(x, w.right);
  }
  for (const w of walls) {
    if (x <= w.left || x >= w.right) continue;
    if (o.z <= w.back) z = Math.min(z, w.back);
    if (o.z >= w.front) z = Math.max(z, w.front);
  }
  o.x = x;
  o.z = z;
}

// Clip a segment to its earliest obstacle. Tangents at a corner stay traversable.
function trace(a: Point, b: Point, rects: Rect[]) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  let end = 1;
  for (const r of rects) {
    let enter = 0,
      exit = end;
    if (dx === 0) {
      if (a.x <= r.left || a.x >= r.right) continue;
    } else {
      const t1 = (r.left - a.x) / dx,
        t2 = (r.right - a.x) / dx;
      enter = Math.max(enter, Math.min(t1, t2));
      exit = Math.min(exit, Math.max(t1, t2));
    }
    if (dz === 0) {
      if (a.z <= r.back || a.z >= r.front) continue;
    } else {
      const t1 = (r.back - a.z) / dz,
        t2 = (r.front - a.z) / dz;
      enter = Math.max(enter, Math.min(t1, t2));
      exit = Math.min(exit, Math.max(t1, t2));
    }
    if (enter < exit) end = enter;
  }
  return end;
}
export const clearMelee = (a: Point, b: Point) => trace(a, b, solid) === 1;
export const throwFraction = (a: Point, b: Point) => trace(a, b, barriers);
export const direct = (a: Point, b: Point) => trace(a, b, walls) === 1;
export function chargeEnd(a: Point, b: Point) {
  const t = trace(a, b, walls);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}

// Precompute routes between exposed corners. Only the two moving endpoints
// need new visibility checks when a rival loses a direct path.
const corners = fixtures
  .flatMap((f) => {
    const w = bounds(f, clearance + 0.08);
    return [w.left, w.right].flatMap((x) =>
      [w.back, w.front].map((z) => ({ x, z })),
    );
  })
  .filter(walkable);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const paths = corners.map((a) =>
  corners.map((b) => (direct(a, b) ? distance(a, b) : Infinity)),
);
for (const k of paths.keys())
  for (const row of paths)
    for (const j of paths.keys())
      row[j] = Math.min(row[j], row[k] + paths[k][j]);
export function waypoint(from: Point, to: Point) {
  if (direct(from, to)) return to;
  const last = corners.map((p) => (direct(p, to) ? distance(p, to) : Infinity));
  let best = Infinity,
    next = to;
  for (const [i, p] of corners.entries()) {
    if (!direct(from, p)) continue;
    const start = distance(from, p);
    for (const [j, tail] of last.entries()) {
      const total = start + paths[i][j] + tail;
      // Prefer the furthest visible corner on an equally short path.
      if (
        total < best - 1e-6 ||
        (Math.abs(total - best) < 1e-6 && start > distance(from, next))
      ) {
        next = p;
        best = total;
      }
    }
  }
  return next;
}
