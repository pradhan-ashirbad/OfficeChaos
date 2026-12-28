import {
  type Point,
  limitX,
  limitZ,
  halfWidth,
  halfDepth,
  move,
  clearMelee,
  direct,
  throwFraction,
  chargeEnd,
  waypoint,
} from "./floorplan.ts";
// Arena simulation uses metres on the XZ plane. Times are in seconds.
export const roundTime = 75;
export const equipment = {
  keyboard: { damage: 29, speed: 29, color: 0x1df5ff },
  laptop: { damage: 38, speed: 23, color: 0x97ff44 },
  mouse: { damage: 21, speed: 39, color: 0xff70fb },
  printer: { damage: 52, speed: 18, color: 0xffc124 },
};
export type Gear = keyof typeof equipment;
type Item = Gear | "file";

export type Fighter = Point & {
  id: number;
  name: string;
  hp: number;
  max: number;
  angle: number;
  speed: number;
  stun: number;
  swing: number;
  flash: number;
  next: number;
  warning: number;
  rush: number;
  aim: Point;
  vx: number;
  vz: number;
  mx: number;
  mz: number;
};
export type Missile = Point & {
  kind: Item;
  from: Point;
  to: Point;
  age: number;
  flight: number;
  hit: Set<number>;
  bounced: boolean;
};
export type Impact = Point & {
  text: string;
  color: number;
  power: number;
  fileDrop?: boolean;
  hit?: { target: number; weapon: Item | "charge" | "punch"; ko: boolean };
};
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const position = ({ x, z }: Point) => ({ x, z });
const clamp = (x: number, bound: number) =>
  Math.max(-bound, Math.min(bound, x));
function direction(a: Point, b: Point) {
  const d = distance(a, b) || 1;
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
}
function actor(
  id: number,
  name: string,
  x: number,
  z: number,
  max: number,
): Fighter {
  return {
    id,
    name,
    x,
    z,
    max,
    hp: max,
    angle: id ? 0 : Math.PI,
    stun: 0,
    speed: 0,
    swing: 0,
    flash: 0,
    warning: 0,
    rush: 0,
    next: id === 1 ? 2.3 : 1.1,
    vx: 0,
    vz: 0,
    mx: 0,
    mz: 0,
    aim: { x: 0, z: 0 },
  };
}
const supply = (kind: Gear, x: number, z: number) => ({ kind, x, z, ready: 0 });

export function combat(
  level: number,
  impact: (e: Impact) => void,
  log: (name: string, data: object) => void,
) {
  const factor = [0.72, 1, 1.3][level];
  const player = actor(0, "You", 0, 4.1, 100);
  const boss = actor(1, "HR Manager", -5.2, -3.3, [138, 210, 262][level]);
  const bully = actor(2, "Bad Colleague", 5.2, -3.3, [119, 180, 228][level]);
  const rivals = [boss, bully],
    actors = [player, ...rivals];
  const supplies = [
    supply("printer", -13.65, 4.57),
    supply("keyboard", 8.9, -2.44),
    supply("laptop", 13.65, 4.45),
    supply("mouse", -4.52, -7.95),
    supply("keyboard", -4, 0.65),
    supply("mouse", 4, 0.65),
    supply("printer", 0, -7.6),
    supply("laptop", -8.53, -6.22),
  ];
  const missiles: Missile[] = [];
  let time = 0,
    gear: Gear | null = "keyboard",
    invincible = 0,
    dash = 0,
    dodgeReady = 0,
    attackReady = 0,
    hits = 0,
    throws = 0,
    score = 0;
  let manual: Fighter | undefined;
  const nearest = () =>
    rivals
      .filter((o) => o.hp > 0)
      .sort((a, b) => distance(a, player) - distance(b, player))[0];
  function target() {
    return manual?.hp ? manual : nearest();
  }
  function select(id: number) {
    manual = rivals.find((o) => o.id === id && o.hp > 0);
  }
  function launch(kind: Item, from: Point, to: Point) {
    if (kind === "keyboard") {
      // Continue past the selected target to the first office wall.
      const v = direction(from, to);
      const edgeX = v.x
        ? (Math.sign(v.x) * halfWidth - from.x) / v.x
        : Infinity;
      const edgeZ = v.z
        ? (Math.sign(v.z) * halfDepth - from.z) / v.z
        : Infinity;
      const length = Math.min(edgeX, edgeZ);
      if (Number.isFinite(length))
        to = { x: from.x + length * v.x, z: from.z + length * v.z };
    }
    const flight =
      kind === "file"
        ? 0.74
        : Math.max(0.16, distance(from, to) / equipment[kind].speed);
    missiles.push({
      ...position(from),
      kind,
      age: 0,
      from: position(from),
      to: position(to),
      flight,
      hit: new Set(),
      bounced: false,
    });
  }
  function hit(
    o: Fighter,
    source: Point,
    damage: number,
    weapon: Item | "charge" | "punch",
    stun: number,
  ) {
    if (!o.hp || (!o.id && time < invincible)) return;
    const dealt = Math.min(o.hp, damage);
    o.hp -= dealt;
    const push = direction(source, o);
    o.vx = push.x * 13;
    o.vz = push.z * 13;
    o.flash = 0.21;
    // A light punch cannot keep a rival permanently stunned. Heavy gear can interrupt an attack.
    const interrupt = weapon !== "punch" || !o.hp;
    o.stun = Math.max(o.stun, stun);
    if (interrupt) {
      o.warning = 0;
      o.rush = 0;
      o.next = Math.max(o.next, time + stun + 0.4);
    }
    if (!o.id) invincible = time + 0.82;
    else {
      hits++;
      score += dealt * 10 + (o.hp ? 0 : 500);
      if (!o.hp) manual = undefined;
    }
    impact({
      ...position(o),
      text: !o.hp ? "K.O.!" : "−" + dealt,
      hit: { target: o.id, weapon, ko: !o.hp },
      color: o.id ? 0xffde34 : 0xff4366,
      power: o.hp ? 0.62 : 1,
    });
    log("hit", { target: o.name, weapon, damage: dealt, ko: o.hp === 0 });
  }
  function attack() {
    const enemy = target();
    if (
      !enemy ||
      !player.hp ||
      time < attackReady ||
      dash > 0 ||
      player.stun > 0
    )
      return;
    player.angle = Math.atan2(enemy.x - player.x, enemy.z - player.z);
    player.swing = 0.36;
    if (gear) {
      attackReady = time + 0.45;
      // Aim towards the rival's current stride without following them after release.
      const lead = Math.min(
        0.5,
        distance(player, enemy) / equipment[gear].speed,
      );
      launch(gear, player, {
        x: clamp(enemy.x + lead * enemy.mx, limitX),
        z: clamp(enemy.z + lead * enemy.mz, limitZ),
      });
      throws++;
      log("throw", { gear, target: enemy.name });
      gear = null;
    } else {
      attackReady = time + 0.39;
      const v = direction(player, enemy);
      player.vx = v.x * 5;
      player.vz = v.z * 5;
      for (const other of rivals)
        if (distance(player, other) < 3.3 && clearMelee(player, other))
          hit(other, player, 11, "punch", 0);
    }
  }
  function dodge(x: number, z: number) {
    if (time < dodgeReady || player.stun > 0 || !player.hp) return;
    if (!x && !z) {
      x = player.x > 0 ? -1 : 1;
    }
    const d = Math.hypot(x, z);
    player.vx = (x * 23) / d;
    player.vz = (z * 23) / d;
    dash = 0.18;
    invincible = Math.max(invincible, time + 0.38);
    dodgeReady = time + 1.65;
    log("dodge", {});
  }
  function advance(o: Fighter, x: number, z: number, dt: number) {
    const forced = o === player && dash > 0;
    if (!o.hp || o.stun > 0 || forced) x = z = 0;
    o.mx = x;
    o.mz = z;
    move(o, (x + o.vx) * dt, (z + o.vz) * dt);
    if (!forced) {
      o.vx *= 0.85;
      o.vz *= 0.85;
    }
    o.speed = forced ? 1 : Math.min(1, Math.hypot(x, z) / 5);
    if (o.swing < 0.12 && (x || z) && !o.id) o.angle = Math.atan2(x, z);
  }
  function ai(o: Fighter, dt: number) {
    if (!o.hp || o.stun > 0) {
      advance(o, 0, 0, dt);
      return;
    }
    const v = direction(o, player),
      d = distance(o, player),
      hr = o === boss;
    if (o.warning > 0) {
      o.warning = Math.max(0, o.warning - dt);
      if (!o.warning) {
        if (hr) {
          launch("file", o, o.aim);
          o.swing = 0.37;
        } else o.rush = 0.39;
        o.next = time + (hr ? 3.3 : 2.47) / factor;
      }
      advance(o, 0, 0, dt);
      return;
    }
    if (o.rush > 0) {
      const step = direction(o, o.aim),
        speed = Math.min(distance(o, o.aim) / dt, 26);
      o.rush = Math.max(0, o.rush - dt);
      advance(o, step.x * speed, step.z * speed, dt);
      if (distance(o, player) < 1.96 && clearMelee(o, player)) {
        hit(player, o, Math.round(18 * factor), "charge", 0.22);
        o.rush = 0;
      }
      return;
    }
    o.angle = Math.atan2(v.x, v.z);
    if (time >= o.next && (hr || (d < 8.4 && direct(o, player)))) {
      o.warning = (hr ? 0.59 : 0.78) / Math.sqrt(factor);
      o.aim = hr
        ? {
            x: clamp(player.x + player.mx * 0.47, limitX),
            z: clamp(player.z + player.mz * 0.47, limitZ),
          }
        : chargeEnd(o, {
            x: clamp(player.x + v.x * 1.22, limitX),
            z: clamp(player.z + v.z * 1.22, limitZ),
          });
      advance(o, 0, 0, dt);
      return;
    }
    if (!direct(o, player)) {
      const next = waypoint(o, player);
      const steer = direction(o, next);
      const pace = Math.min(distance(o, next) / dt, (hr ? 2.75 : 4.5) * factor);
      o.angle = Math.atan2(steer.x, steer.z);
      advance(o, steer.x * pace, steer.z * pace, dt);
      return;
    }
    const forward = hr ? clamp(d - 6.5, 2.75) : clamp((d - 2.3) * 1.7, 4.5);
    const side = hr ? Math.sin(time * 1.42) * 2 : Math.sin(time * 2) * 0.89;
    advance(
      o,
      (v.x * forward - v.z * side) * factor,
      (v.z * forward + v.x * side) * factor,
      dt,
    );
  }
  function projectiles(dt: number) {
    for (let i = missiles.length - 1; i >= 0; i--) {
      const shot = missiles[i];
      shot.age += dt;
      const progress = Math.min(1, shot.age / shot.flight);
      const before = position(shot);
      shot.x = shot.from.x + (shot.to.x - shot.from.x) * progress;
      shot.z = shot.from.z + (shot.to.z - shot.from.z) * progress;
      const kind = shot.kind;
      const stop = kind === "file" ? 1 : throwFraction(before, shot);
      if (stop < 1) {
        impact({
          x: before.x + (shot.x - before.x) * stop,
          z: before.z + (shot.z - before.z) * stop,
          text: "BLOCKED",
          color: 0x86eeff,
          power: 0.35,
        });
        missiles.splice(i, 1);
        continue;
      }
      if (kind === "file") {
        if (progress < 1) continue;
        if (distance(player, shot) < 2.32)
          hit(player, boss, Math.round(15 * factor), "file", 0.15);
        impact({
          ...position(shot),
          color: 0xf93760,
          text: "",
          power: 0.46,
          fileDrop: true,
        });
      } else {
        // The mouse ricochets once, the keyboard cuts through the line, the printer splashes.
        const victim = rivals.find(
          (r) =>
            r.hp &&
            !shot.hit.has(r.id) &&
            distance(r, shot) < 1.49 &&
            throwFraction(shot, r) === 1,
        );
        if (!victim && progress < 1) continue;
        const size = kind === "printer" ? 3.95 : 1.96;
        for (const r of rivals)
          if (
            !shot.hit.has(r.id) &&
            distance(r, shot) <= size &&
            throwFraction(shot, r) === 1
          ) {
            shot.hit.add(r.id);
            hit(
              r,
              shot.from,
              equipment[kind].damage,
              kind,
              kind === "laptop" ? 1.35 : 0.52,
            );
          }
        if (kind === "mouse" && !shot.bounced && shot.hit.size === 1) {
          const other = rivals.find((r) => r.hp && !shot.hit.has(r.id));
          if (other) {
            shot.bounced = true;
            shot.from = position(shot);
            shot.to = position(other);
            shot.age = 0;
            shot.flight = Math.max(0.19, distance(shot, other) / 29);
            continue;
          }
        }
        if (kind === "keyboard" && progress < 1) continue;
        impact({
          ...position(shot),
          text: "",
          power: kind === "printer" ? 1 : 0.4,
          color: equipment[kind].color,
        });
      }
      missiles.splice(i, 1);
    }
  }
  function step(dt: number, x: number, z: number) {
    time += dt;
    for (const o of actors) {
      o.stun = Math.max(0, o.stun - dt);
      o.swing = Math.max(0, o.swing - dt);
      o.flash = Math.max(0, o.flash - dt);
    }
    const speed = 8.65 / Math.max(1, Math.hypot(x, z));
    advance(player, x * speed, z * speed, dt);
    if (dash > 0) {
      dash -= dt;
      if (dash <= 0) player.vx = player.vz = 0;
    }
    for (const o of rivals) ai(o, dt);
    for (let i = 0; i < actors.length; i++)
      for (const other of actors.slice(i + 1)) {
        const o = actors[i],
          d = distance(o, other);
        if (!o.hp || !other.hp || d >= 1.84 || o.rush || other.rush || dash > 0)
          continue;
        const v = d ? direction(o, other) : { x: 1, z: 0 };
        for (const [actor, k] of [
          [o, -1],
          [other, 1],
        ] as const) {
          move(actor, v.x * k * (1.84 - d) * 0.5, v.z * k * (1.84 - d) * 0.5);
        }
      }
    projectiles(dt);
    if (!gear && player.hp)
      for (const item of supplies)
        if (
          time >= item.ready &&
          distance(player, item) < 1.66 &&
          clearMelee(player, item)
        ) {
          gear = item.kind;
          item.ready = time + 6.5;
          log("pickup", { gear });
          impact({
            ...position(player),
            color: equipment[gear].color,
            text: gear.toUpperCase(),
            power: 0.17,
          });
          break;
        }
  }
  function state() {
    const won = !!player.hp && !boss.hp && !bully.hp;
    return {
      time,
      gear,
      dash,
      dodge: Math.max(0, dodgeReady - time),
      iframes: time < invincible,
      won,
      over: !player.hp || won || time >= roundTime,
      score:
        score +
        (won
          ? Math.ceil(Math.max(0, roundTime - time)) * 15 + player.hp * 5
          : 0),
      hits,
      throws,
    };
  }
  return {
    actors,
    player,
    supplies,
    missiles,
    attack,
    dodge,
    step,
    state,
    target,
    select,
  };
}
