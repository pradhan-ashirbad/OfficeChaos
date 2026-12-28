import { test } from "node:test";
import assert from "node:assert/strict";
import { combat, equipment, roundTime } from "../src/combat.ts";

function setup(level = 1) {
  const events = [];
  const game = combat(
    level,
    () => {},
    (event, data) => events.push({ event, ...data }),
  );
  function frames(n, x = 0, z = 0) {
    for (let i = 0; i < n && !game.state().over; i++) game.step(1 / 60, x, z);
  }
  return { ...game, frames, events };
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
    Object.assign(first, { x: item.x, z: 0, vx: 0, vz: 0, stun: 1, next: 10 });
    Object.assign(second, {
      x: item.x - Math.sign(item.x) * (kind === "printer" ? 3 : 6),
      z: 0,
      vx: 0,
      vz: 0,
      stun: 1,
      next: 10,
    });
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
