import { test } from "node:test";
import assert from "node:assert/strict";
import { direct, move, walkable, waypoint } from "../src/floorplan.ts";
import { combat, equipment, roundTime } from "../src/combat.ts";

function setup(level = 1) {
  const events = [],
    impacts = [];
  const game = combat(
    level,
    (impact) => impacts.push(impact),
    (event, data) => events.push({ event, ...data }),
  );
  function frames(n, x = 0, z = 0) {
    for (let i = 0; i < n && !game.state().over; i++) game.step(1 / 60, x, z);
  }
  return { ...game, frames, events, impacts };
}

test("a new fight starts armed, with both opponents active", () => {
  const g = setup();
  assert.equal(g.state().gear, "keyboard");
  assert.equal(g.actors.length, 3);
  assert.equal(g.state().score, 0);
  g.select(1);
  g.attack();
  assert.equal(g.state().gear, null);
  assert.equal(g.missiles.length, 1);
  assert.equal(g.state().hits, 0);
  g.frames(27);
  assert.equal(g.events.find((e) => e.event === "hit").target, "HR Manager");
});

test("keyboard passes through both rivals along its flight path", () => {
  const g = setup();
  const [, hr, colleague] = g.actors;
  Object.assign(hr, { x: 0, z: -3 });
  Object.assign(colleague, { x: 0, z: 0.7 });
  g.select(2);
  g.attack();
  g.frames(20);
  assert.equal(g.state().hits, 2);
  for (const o of [hr, colleague])
    assert.equal(o.max - o.hp, equipment.keyboard.damage);
});

for (const kind of ["mouse", "printer", "laptop"]) {
  test(kind + " can be picked up, used and replenished", () => {
    const g = setup();
    g.attack();
    g.frames(35);
    const item = g.supplies.find((s) => s.kind === kind);
    Object.assign(g.player, { x: item.x, z: item.z });
    g.frames(2);
    assert.equal(g.state().gear, kind);
    const [, first, second] = g.actors;
    // Line both targets up along the open aisle beside the pickup.
    const towardCenter = -Math.sign(item.x);
    Object.assign(first, {
      x: item.x + towardCenter * 3,
      z: item.z,
      vx: 0,
      vz: 0,
      stun: 1,
      next: 10,
    });
    Object.assign(second, {
      x: first.x + towardCenter * (kind === "printer" ? 2.1 : 4),
      z: item.z,
      vx: 0,
      vz: 0,
      stun: 1,
      next: 10,
    });
    assert.ok(g.actors.every(walkable));
    g.select(1);
    g.attack();
    g.frames(36);
    const hits = g.events.filter((e) => e.weapon === kind);
    assert.equal(hits.length, kind === "laptop" ? 1 : 2);
    if (kind === "laptop") assert.ok(first.stun > 0.68);
    assert.equal(g.state().gear, null);
    assert.ok(item.ready > g.state().time);
    first.next = second.next = 15;
    g.frames(380);
    assert.equal(g.state().gear, kind);
  });
}
test("adjacent targets take melee damage and distant ones do not", () => {
  const g = setup();
  g.attack();
  g.frames(40);
  const target = g.actors[1];
  Object.assign(target, { x: g.player.x + 2, z: g.player.z });
  g.actors[2].x = 9;
  g.attack();
  assert.equal(g.events.filter((e) => e.weapon === "punch").length, 1);
});
test("dodging a charging coworker protects the player and has a cooldown", () => {
  const g = setup();
  g.frames(101);
  assert.ok(g.actors[2].warning > 0);
  g.dodge(-1, 0);
  g.frames(9);
  const remaining = g.state().dodge;
  g.dodge(1, 0);
  assert.equal(g.state().dodge, remaining);
  g.frames(38);
  assert.equal(g.player.hp, 100);
  assert.ok(g.player.x < -3);
});
test("both attacks damage an idle player and the round ends", () => {
  const g = setup();
  g.frames(4500);
  assert.equal(g.state().over, true);
  assert.equal(g.state().won, false);
  assert.equal(g.player.hp, 0);
  for (const weapon of ["file", "charge"])
    assert.ok(g.events.some((e) => e.weapon === weapon));
});
test("the timer ends a round with rivals still standing", () => {
  const g = setup();
  g.actors[1].next = g.actors[2].next = 100;
  g.frames(roundTime * 60 + 1);
  assert.equal(g.state().over, true);
  assert.equal(g.state().won, false);
  assert.equal(g.player.hp, 100);
});
test("a moving player can win on each difficulty by collecting and throwing gear", () => {
  for (let level = 0; level <= 2; level++) {
    const g = setup(level);
    for (let i = 0; i < 4501 && !g.state().over; i++) {
      const distance = (o) => Math.hypot(o.x - g.player.x, o.z - g.player.z);
      const item = g.supplies
        .filter((o) => o.ready <= g.state().time)
        .sort((a, b) => distance(a) - distance(b))[0];
      if (i % 29 === 0) g.attack();
      g.frames(
        1,
        item ? item.x - g.player.x : 0,
        item ? item.z - g.player.z : 0,
      );
    }
    assert.equal(g.state().won, true);
    assert.equal(g.events.filter((e) => e.ko).length, 2);
    assert.ok(g.state().score > 0);
  }
});

test("every spawn and gear station is reachable on foot from reception", () => {
  const game = setup();
  assert.ok(game.actors.every(walkable));
  for (const target of [...game.actors.slice(1), ...game.supplies]) {
    assert.ok(walkable(target));
    const walker = { x: game.player.x, z: game.player.z };
    const remaining = () =>
      Math.hypot(target.x - walker.x, target.z - walker.z);
    for (let frame = 0; frame < 360 && remaining() > 0.01; frame++) {
      const next = waypoint(walker, target);
      assert.ok(direct(walker, next));
      const dx = next.x - walker.x,
        dz = next.z - walker.z;
      const scale = Math.min(1, 0.14 / Math.hypot(dx, dz));
      move(walker, dx * scale, dz * scale);
      assert.ok(walkable(walker));
    }
    assert.ok(
      remaining() <= 0.01,
      "Could not reach " + (target.kind || target.name),
    );
  }
});

test("dashing into a workstation stops at its edge and allows sliding along it", () => {
  const g = setup();
  Object.assign(g.player, { x: -8.6, z: 4.5 });
  g.dodge(0, -1);
  g.frames(15, 0, -1);
  const edge = g.player.z;
  assert.ok(edge > 2.57 && edge < 4.5);
  g.frames(16, 1, -1);
  assert.equal(g.player.z, edge);
  assert.ok(g.player.x > -7.5);
  assert.ok(walkable(g.player));
});

test("meeting room glass blocks punches and gear but HR can lob a file over it", () => {
  const g = setup();
  const [player, hr, colleague] = g.actors;
  colleague.hp = 0;
  Object.assign(player, { x: -13.55, z: -2.8 });
  Object.assign(hr, { x: -13.55, z: -4.89, stun: 1, next: 0 });
  assert.ok(walkable(hr) && walkable(player));
  g.attack();
  g.frames(34);
  assert.ok(g.impacts.some((i) => i.text === "BLOCKED"));
  assert.equal(g.missiles.length, 0);
  g.attack();
  assert.equal(hr.hp, hr.max);
  assert.equal(g.state().hits, 0);
  g.frames(125);
  assert.ok(g.events.some((e) => e.weapon === "file"));
});

test("gear flies across workstations while a charge needs a clear aisle", () => {
  const g = setup();
  const [player, hr, colleague] = g.actors;
  hr.hp = 0;
  Object.assign(player, { x: 8.6, z: 4.2 });
  Object.assign(colleague, { x: 8.6, z: -2.4, next: 0 });
  assert.ok(!direct(colleague, player));
  g.frames(1);
  assert.equal(colleague.warning, 0);
  g.attack();
  g.frames(24);
  assert.equal(colleague.max - colleague.hp, equipment.keyboard.damage);
  assert.ok(walkable(colleague));
});

test("the colleague can pursue the player into the meeting room and charge", () => {
  const g = setup();
  const [player, hr, colleague] = g.actors;
  hr.hp = 0;
  Object.assign(player, { x: -13.55, z: -4.89 });
  assert.ok(!direct(colleague, player));
  for (let i = 0; i < 600 && player.hp === 100; i++) {
    g.frames(1);
    assert.ok(walkable(colleague));
    if (colleague.warning) assert.ok(direct(colleague, player));
  }
  assert.ok(g.events.some((e) => e.weapon === "charge"));
});

test("comic hits identify the weapon, target and knockout on a shared throw", () => {
  const g = setup();
  const [, hr, colleague] = g.actors;
  Object.assign(hr, { x: 0, z: -3, hp: 1 });
  Object.assign(colleague, { x: 0, z: 0.7 });
  g.select(2);
  g.attack();
  g.frames(20);
  assert.deepEqual(
    g.impacts.filter((i) => i.hit).map((i) => i.hit),
    [
      { target: colleague.id, weapon: "keyboard", ko: false },
      { target: hr.id, weapon: "keyboard", ko: true },
    ],
  );
});
