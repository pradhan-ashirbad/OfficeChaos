import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { office, colors, finish, powers } from "./world";
import { read, save, record } from "./analytics";
const el = (id: string) => document.getElementById(id)!;
const dialog = document.querySelector("dialog")!;
let level: number = read("level", 1),
  shake: boolean = read("shake", true);
const records: number[] = read("records", []);
const keys = new Set<string>();
let running = false,
  time = 0,
  last = 0,
  acc = 0,
  impact = 0,
  noticeUntil = 0,
  score = 0;
let game: ReturnType<typeof office>, renderer: T.WebGLRenderer;
const ready = R.init();
function panel(
  title: string,
  body: string,
  actions: Record<string, () => void>,
) {
  dialog.innerHTML = "<h2>" + title + "</h2>" + body + "<p></p>";
  Object.entries(actions).forEach(([name, action], i) => {
    const b = document.createElement("button");
    b.textContent = name;
    if (!i) b.className = "primary";
    b.onclick = () => {
      dialog.close();
      action();
    };
    dialog.append(b);
  });
  dialog.showModal();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  dialog.querySelector("button")?.click();
};
document.querySelectorAll<HTMLElement>("[data-panel]").forEach(
  (b) =>
    (b.onclick = () => {
      const title = b.dataset.panel!;
      const pages: Record<string, string> = {
        "Game modes":
          "Friday Escape · 380 m<br>Beat three AI coworkers to the parking exit.<p>Chair Wars and Office Mayhem are planned for later versions.</p>",
        Character:
          "You ride the orange chair for Nimbu Tech. Character customization arrives in Phase 2.",
        Leaderboard:
          "Best wins on this device<p>" +
          (records
            .map((t, i) => "#" + (i + 1) + " &nbsp; " + t.toFixed(2) + " s")
            .join("<br>") || "No wins yet") +
          "</p>",
        "How to play":
          "W / ↑ accelerate · S / ↓ brake<br>A D / ← → steer · Shift drift<br>Space hop · E use item · R reset chair<br>Esc pause · On touch, hold Go and steer.<p>Gold boosts speed. Pink slows nearby rivals. Blue lets you pass through obstacles. Avoid red meetings and slippery blue floors.</p>",
        Settings:
          'AI difficulty &nbsp; <select id="level"><option>Easy</option><option>Normal</option><option>Hard</option></select><p><label><input type="checkbox" id="shake"> Camera shake</label></p>',
      };
      panel(title, pages[title], { Back: () => {} });
      if (title === "Settings") {
        const l = el("level") as HTMLSelectElement,
          s = el("shake") as HTMLInputElement;
        l.selectedIndex = level;
        l.onchange = () => save("level", (level = l.selectedIndex));
        s.checked = shake;
        s.onchange = () => save("shake", (shake = s.checked));
      }
    }),
);
function size() {
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  game.camera.aspect = innerWidth / innerHeight;
  game.camera.updateProjectionMatrix();
}
async function start() {
  el("play").textContent = "Loading…";
  await ready;
  if (!game) {
    renderer = new T.WebGLRenderer({ antialias: true });
    document.body.append(renderer.domElement);
    game = office();
    size();
    window.addEventListener("resize", size);
    document.querySelector("aside")!.innerHTML = colors
      .map(
        (c) => '<i style="color:#' + c.toString(16).padStart(6, "0") + '"></i>',
      )
      .join("");
    requestAnimationFrame(frame);
  }
  el("play").innerHTML = "<i>▶</i> PLAY <b>»</b>";
  el("menu").hidden = true;
  el("hud").hidden = false;
  time = -3;
  impact = score = acc = noticeUntil = 0;
  el("notice").textContent = "";
  game.racers.forEach((r) => {
    r.b.setTranslation({ x: r.x, y: 0.85, z: 0 }, true);
    r.b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    r.col.setSensor(false);
    r.item = -1;
    r.ghost = r.slow = r.boost = r.stuck = 0;
  });
  game.props.forEach(({ b, start, kind }, i) => {
    b.setEnabled(kind !== "box");
    b.setTranslation({ ...start, y: kind === "box" ? 6 : 0.8 }, true);
    b.setLinvel({ x: kind === "box" ? 0 : i % 2 ? 3 : -3, y: 0, z: 0 }, true);
    b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  });
  game.pickups.forEach((p) => (p.m.visible = true));
  game.camera.position.set(0, 4.42, 7);
  record("start", { mode: "Friday Escape", level });
  resume();
}
function resume() {
  keys.clear();
  last = performance.now();
  running = true;
}
function menu() {
  el("menu").hidden = false;
  el("hud").hidden = true;
}
function pause() {
  if (!running) return;
  running = false;
  panel("Paused", "Friday Escape", {
    Resume: resume,
    Restart: () => {
      record("abandon");
      start();
    },
    Menu: () => {
      record("abandon");
      menu();
    },
  });
}
el("pause").onclick = pause;
el("play").onclick = start;
window.onblur = () => {
  if (running) pause();
};
function tell(text: string) {
  el("notice").textContent = text;
  noticeUntil = time + 1.6;
}
function use(i: number) {
  const r = game.racers[i];
  if (r.item < 0 || time < 0) return;
  if (!i) {
    record("power", { name: powers[r.item] });
    tell(powers[r.item]);
  }
  if (r.item === 0) r.boost = 2.6;
  if (r.item === 1)
    game.racers.forEach((o) => {
      if (
        o !== r &&
        Math.abs(o.b.translation().z - r.b.translation().z) < 32 &&
        !o.ghost
      )
        o.slow = 2.5;
    });
  if (r.item === 2) r.ghost = 3;
  r.item = -1;
}
el("power").onclick = () => use(0);
function reset(i: number) {
  const r = game.racers[i],
    s = -r.b.translation().z;
  r.b.setTranslation({ x: i ? i * 3 - 6 : 0, y: 0.86, z: -s }, true);
  r.ghost = 1.3;
  r.stuck = 0;
  if (!i) {
    record("reset");
    tell("IT has restarted your chair.");
  }
}
window.onkeydown = (e) => {
  if (!running) return;
  const k = e.key.toLowerCase();
  e.preventDefault();
  keys.add(k);
  if (e.repeat) return;
  if (k === "escape") pause();
  if (k === "e") use(0);
  if (k === "r" && time > 0) reset(0);
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
document.querySelectorAll<HTMLElement>("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key!);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key!);
});
const down = (a: string, b = "") => Number(keys.has(a) || keys.has(b));
const jokes = [
  "Client requested one small change.",
  "Quick sync at 6 PM.",
  "Your weekend has been rescheduled.",
  "Mandatory fun activity detected.",
  "Appraisal postponed indefinitely.",
];
const dt = 1 / 60;
function tick() {
  time += dt;
  const { world, racers, props, gates, obstacles, zones, pickups } = game;
  const player = racers[0];
  const gap = 1.85 + 1.65 * Math.sin(time * 2);
  for (const g of gates)
    g.b.setNextKinematicTranslation({ x: g.side * (4 + gap), y: 3, z: -294 });
  if (time < 0) return;
  if (time % 6 < dt && time > 1 && time > noticeUntil)
    tell(jokes[Math.floor(Math.random() * jokes.length)]);
  let expected = 0;
  racers.forEach((r, i) => {
    const p = r.b.translation(),
      s = -p.z,
      v = r.b.linvel();
    for (const key of ["ghost", "boost", "slow"] as const)
      r[key] = Math.max(0, r[key] - dt);
    r.col.setSensor(r.ghost > 0);
    let wet = false;
    for (const zone of zones)
      if (!r.ghost && Math.abs(zone.s - s) < 3 && Math.abs(zone.x - p.x) < 3) {
        if (zone.name === "Wet floor") wet = true;
        else r.slow = Math.max(0.65, r.slow);
        if (!i && time > noticeUntil) tell(zone.name + "!");
      }
    for (const item of pickups)
      if (
        item.m.visible &&
        Math.abs(item.s - s) < 1.3 &&
        Math.abs(item.x - p.x) < 1.55 &&
        r.item < 0 &&
        !r.boost &&
        !r.ghost
      ) {
        item.m.visible = false;
        r.item = item.id;
        if (!i) {
          score += 100;
          tell(powers[r.item] + "  +100");
        }
      }
    let steer = down("d", "arrowright") - down("a", "arrowleft"),
      speed = down("w", "arrowup") * 20;
    const brake = !i && down("s", "arrowdown"),
      drift = !i && down("shift");
    if (i) {
      if (r.item >= 0 && Math.random() < 0.032) use(i);
      let target = r.x * 0.8 + Math.sin(s * 0.07 + i) * 1.6;
      const obs = obstacles.find(
        (o) => o.s > s - 2 && o.s < s + 17 && Math.abs(o.x - target) < 3,
      );
      if (obs) target = obs.x + (obs.x > 0 ? -3.5 : 3.5);
      if (s > 267 && s < 297) target = 0;
      if (s > 100 && s < 109 && i === 3) target = 6;
      steer = T.MathUtils.clamp((target - p.x) * 0.5, -1, 1);
      speed = [12, 16, 19][level] + i * 0.32;
      if (-v.z < 2) r.stuck += dt;
      else r.stuck = 0;
      if (r.stuck > 0.9) reset(i);
    }
    if (r.boost) speed = 30;
    if (r.slow) speed *= 0.48;
    if (brake) speed = 0;
    if (!i) {
      r.stuck = speed > 0 && -v.z < 1 ? r.stuck + dt : 0;
      if (r.stuck > 1.2) reset(0);
    }
    const vx = T.MathUtils.lerp(
      v.x,
      steer * (drift ? 14 : 10),
      wet ? 0.013 : drift ? 0.064 : 0.155,
    );
    const vz = T.MathUtils.lerp(
      v.z,
      -speed,
      brake ? 0.19 : r.boost ? 0.1 : 0.048,
    );
    const hop = !i && down(" ") && p.y < 0.9 && Math.abs(v.y) < 0.5;
    if (hop) keys.delete(" ");
    r.b.setLinvel({ x: vx, y: r.ghost ? 0 : hop ? 9 : v.y, z: vz }, true);
    if (r.ghost)
      r.b.setTranslation(
        { x: T.MathUtils.clamp(p.x, -6.9, 6.9), y: 0.86, z: p.z },
        true,
      );
    if (!i) expected = -vz;
  });
  const lead = Math.max(...racers.map((r) => -r.b.translation().z));
  for (const prop of props)
    if (!prop.b.isEnabled() && lead > -prop.start.z - 17)
      prop.b.setEnabled(true);
  world.step();
  const p = player.b.translation(),
    actual = -player.b.linvel().z;
  if (expected - actual > 4 && impact <= 0) {
    impact = 0.24;
    record("collision", { distance: -p.z });
    tell("Expense claim rejected!");
  }
  impact = Math.max(0, impact - dt);
  for (const prop of props) {
    const pos = prop.b.translation();
    if (
      prop.kind !== "box" &&
      Math.abs(pos.z - p.z) < 24 &&
      Math.abs(prop.b.linvel().x) < 0.3
    )
      prop.b.applyImpulse({ x: pos.x > 0 ? -3 : 3, y: 0, z: 0 }, true);
  }
  const order = [...racers].sort(
    (a, b) => a.b.translation().z - b.b.translation().z,
  );
  if (order[0].b.translation().z <= -finish) {
    running = false;
    const won = order[0] === player;
    if (won) {
      records.push(time);
      records.sort((a, b) => a - b);
      records.splice(5);
      save("records", records);
    }
    const total = score + Math.floor(-p.z) + (won ? 500 : 0);
    record("finish", {
      won,
      time,
      score: total,
      position: order.indexOf(player) + 1,
    });
    panel(
      won ? "Weekend unlocked!" : order[0].name + " escaped!",
      (won ? "You beat the 6 PM sync." : "The manager caught you.") +
        "<p>Place " +
        (order.indexOf(player) + 1) +
        "/4 · " +
        time.toFixed(2) +
        " s · " +
        total +
        " pts</p>",
      { "Race again": start, Menu: menu },
    );
  }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!running) return;
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= dt && running) {
    tick();
    acc -= dt;
  }
  const { racers, camera, scene, pickups, props, gates } = game;
  const me = racers[0],
    p = me.b.translation();
  racers.forEach((r, i) => {
    const pos = r.b.translation(),
      v = r.b.linvel();
    r.m.position.set(pos.x, pos.y - 0.85, pos.z);
    r.m.rotation.y = -v.x * 0.044;
    r.m.rotation.z = -v.x * 0.019;
    r.halo.visible = !!(r.ghost || r.boost || r.slow);
    r.halo.material.color.set(
      r.ghost ? 0x15ffff : r.slow ? 0xff2277 : 0xffcc00,
    );
    r.shadow.position.set(pos.x, 0.07, pos.z);
    const dot = document.querySelectorAll<HTMLElement>("aside i")[i];
    dot.style.bottom = 3 - (pos.z / finish) * 96 + "%";
    dot.style.left = 50 + pos.x * 5 + "%";
  });
  for (const item of pickups) {
    item.m.position.y = 1.16 + 0.17 * Math.sin(time * 4);
    item.m.rotation.y = 0.45 * Math.sin(time * 3);
  }
  for (const a of props) {
    a.m.visible = a.b.isEnabled();
    a.m.position.copy(a.b.translation());
    a.m.quaternion.copy(a.b.rotation());
  }
  for (const a of gates) {
    a.m.position.copy(a.b.translation());
    a.m.visible = p.z > -294;
  }
  camera.position.x += (p.x * 0.9 - camera.position.x) * 0.25;
  camera.position.z = p.z + (innerWidth < innerHeight ? 9 : 7);
  camera.position.y = 4.42 + (shake ? impact * (Math.random() - 0.5) : 0);
  camera.lookAt(p.x, 1.55, p.z - 5);
  renderer.render(scene, camera);
  const rank = 1 + racers.filter((r) => r.b.translation().z < p.z).length;
  el("stats").textContent =
    rank +
    "/4   •   " +
    Math.max(0, Math.ceil(finish + p.z)) +
    " m   •   " +
    Math.round(Math.max(0, -me.b.linvel().z) * 3.6) +
    " km/h   •   " +
    Math.max(0, time).toFixed(1) +
    "s   •   " +
    (score + Math.floor(-p.z)) +
    " pts";
  el("count").textContent =
    time < 0 ? String(Math.ceil(-time)) : time < 0.7 ? "GO!" : "";
  if (time >= noticeUntil) el("notice").textContent = "";
  el("power").textContent =
    me.item >= 0
      ? "E · " + powers[me.item]
      : me.ghost
        ? "Out of Office " + me.ghost.toFixed(1)
        : me.boost
          ? "Chai " + me.boost.toFixed(1)
          : me.slow
            ? "On call " + me.slow.toFixed(1)
            : "Collect a power-up";
}
