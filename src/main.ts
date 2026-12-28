import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/bangers/latin-400.css";
import "./style.css";
import "./comic.css";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { office, finish, powers } from "./world";
import {
  pop,
  say,
  react,
  resetComics,
  tickComics,
  drawComics,
  portrait,
  type Face,
} from "./comic";
import { colors } from "./art";
import { read, save, record } from "./analytics";
import { arena as makeBattle } from "./arena";
import { roundTime } from "./combat";
import { mayhem, duration } from "./mayhem";
const highs: number[] = read("mayhemScores", []);
const arenaScores: number[] = read("arenaScores", []);
let battle: ReturnType<typeof makeBattle>;
let arena: ReturnType<typeof mayhem>;
let mode: "Friday Escape" | "Office Mayhem" | "Smash Run" = "Friday Escape";
const el = (id: string) => document.getElementById(id)!;
const dialog = document.querySelector("dialog")!;
let level: number = read("level", 1),
  shake: boolean = read("shake", true);
const records: number[] = read("records", []);
const touch = matchMedia("(pointer: coarse), (max-width: 760px)");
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
  face?: Face,
) {
  dialog.innerHTML = "<h2>" + title + "</h2>" + body + "<p></p>";
  if (face) {
    const icon = document.createElement("div");
    icon.className = "portrait";
    portrait(icon, face);
    dialog.prepend(icon);
  }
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
  if (el("hud").hidden) dialog.close();
  else dialog.querySelector("button")?.click();
};
document.querySelectorAll<HTMLElement>("[data-panel]").forEach(
  (b) =>
    (b.onclick = () => {
      const title = b.dataset.panel!;
      const pages: Record<string, string> = {
        "Game modes":
          "<p>Friday Escape · Beat three AI coworkers to the exit in a 380 m sprint.</p><p>Office Mayhem · Fight through the office. Knock out the HR manager and bad colleague in 75 seconds.</p><p>Smash Run · Wreck the office in 60 seconds. Pink printers start chain reactions.</p>",
        Leaderboard:
          "Friday Escape · Best times<p>" +
          (records
            .map((t, i) => "#" + (i + 1) + " &nbsp; " + t.toFixed(2) + " s")
            .join("<br>") || "No wins yet") +
          "</p>Office Mayhem · Floor 07<p>" +
          (arenaScores
            .map((n, i) => "#" + (i + 1) + " &nbsp; " + n + " pts")
            .join("<br>") || "No scores yet") +
          "</p>Smash Run · Best scores<p>" +
          (highs
            .map((n, i) => "#" + (i + 1) + " &nbsp; " + n + " pts")
            .join("<br>") || "No scores yet") +
          "</p>",
        "How to play":
          "<span>Friday Escape</span><br>W / ↑ accelerate · S / ↓ brake<br>A D / ← → steer · Shift drift<br>Space hop · E use item · R reset chair<br>Esc pause · On touch, hold Go and steer.<p>Gold boosts speed. Pink slows nearby rivals. Blue lets you pass through obstacles. Avoid red meetings and slippery blue floors.</p><span>Office Mayhem</span><p>WASD or arrows to move. Walk over gear to collect it. Space or E throws at the closest rival, or punches when empty. Click or tap a rival to aim and attack. Q switches targets. Shift dodges. Desks stop charges. Throw gear over desks or through the meeting room door. Glass blocks your throws. Watch for HR’s red file-drop circles, even behind cover.</p><span>Smash Run</span><p>WASD or arrows to roll in any direction. Press E, Space or tap Desk Slam for a shockwave. Hit pink printers for chains. Keep hits within 2.4 seconds for up to ×5. Yellow is you on the map, pink marks printers, blue marks other targets.</p>",
        Settings:
          'AI difficulty &nbsp; <select id="level"><option>Easy</option><option>Normal</option><option>Hard</option></select><p><label><input type="checkbox" id="shake"> Camera shake</label></p>',
      };
      if (title === "Game modes") {
        panel(title, pages[title], {
          "Friday Escape": race,
          "Office Mayhem": brawl,
          "Smash Run": sandbox,
          Back: () => {},
        });
        return;
      }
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
  if (!game) return;
  game.camera.aspect = innerWidth / innerHeight;
  game.camera.updateProjectionMatrix();
}
function race() {
  mode = "Friday Escape";
  start();
}
function brawl() {
  mode = "Office Mayhem";
  start();
}
function sandbox() {
  mode = "Smash Run";
  start();
}
async function start() {
  el("menu").hidden = true;
  const freeMovement = mode !== "Friday Escape";
  el("hud").classList.remove("boost");
  el("hud").classList.toggle("battle", mode === "Office Mayhem");
  el("hud").classList.toggle("mayhem", freeMovement);
  el("hud").hidden = false;
  el("count").textContent = "Loading…";

  await ready;
  if (!renderer) {
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    document.body.append(renderer.domElement);

    size();
    window.addEventListener("resize", size);
    document.querySelector("aside")!.innerHTML = colors
      .map(
        (c) => '<i style="color:#' + c.toString(16).padStart(6, "0") + '"></i>',
      )
      .join("");
    requestAnimationFrame(frame);
  }
  time = -3;
  resetComics();
  impact = score = acc = noticeUntil = 0;
  el("notice").textContent = "";
  el("combo").hidden = true;
  el("power").className = "";
  if (mode === "Office Mayhem") {
    battle ??= makeBattle(el("tags"));
    battle.reset(level);
    say("smug", [
      "Just a quick sync!",
      "Leaving so early?",
      "Saturday is a working day!",
    ]);
    record("start", { mode, level });
    resume();
    return;
  }
  if (mode === "Smash Run") {
    arena ??= mayhem(el("map") as HTMLCanvasElement);
    arena.reset();
    say("tease", ["Try the pink printer!", "Who needs a desk anyway?"]);
    record("start", { mode });
    resume();
    return;
  }
  if (!game) {
    game = office();
    size();
  }
  say("furious", [
    "Nobody leaves before me!",
    "Wait! One small change…",
    "Your leave is pending!",
  ]);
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
  game.paper.reset();
  game.camera.fov = 60;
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
  panel("Paused", mode, {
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
el("play").onclick = race;
el("mayhem").onclick = brawl;
el("smash").onclick = sandbox;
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
    if (r.item === 0) {
      say(
        "laugh",
        ["Full power, extra adrak!", "Cutting chai, full speed!"],
        1,
      );
      react("laugh", 2.6);
    } else if (r.item === 1)
      say("tease", ["Hello? Am I audible?", "Please unmute, yaar!"], 1);
    else say("wink", ["Ping me on Monday.", "Auto-reply activated!"], 1);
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
function activate() {
  if (!running || time < 0) return;
  if (mode === "Office Mayhem") battle.attack();
  else if (mode === "Smash Run") arena.burst(time);
  else use(0);
}
el("power").onclick = activate;
el("strike").onclick = activate;
function dodge() {
  if (running && mode === "Office Mayhem" && time >= 0)
    battle.dodge(
      down("d", "arrowright") - down("a", "arrowleft"),
      down("s", "arrowdown") - down("w", "arrowup"),
    );
}
el("dodge").onclick = dodge;
el("hud").onpointerdown = (e) => {
  if (
    !running ||
    mode !== "Office Mayhem" ||
    time < 0 ||
    e.target !== el("hud")
  )
    return;
  battle.aim(e.clientX, e.clientY);
  activate();
};
function reset(i: number) {
  const r = game.racers[i],
    s = -r.b.translation().z;
  r.b.setTranslation({ x: i ? i * 3 - 6 : 0, y: 0.86, z: -s }, true);
  r.ghost = 1.3;
  r.stuck = 0;
  if (!i) {
    record("reset");
    tell("IT has restarted your chair.");
    say("panic", ["Have you tried rebooting?"], 2);
  }
}
window.onkeydown = (e) => {
  if (!running) return;
  const k = e.key.toLowerCase();
  e.preventDefault();
  keys.add(k);
  if (e.repeat) return;
  if (k === "escape") {
    pause();
    return;
  }
  if (k === "e" || (k === " " && mode !== "Friday Escape")) activate();
  if (mode === "Office Mayhem") {
    if (k === "q") battle.cycle();
    if (k === "shift") dodge();
  }
  if (mode !== "Friday Escape") return;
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
  tickComics(dt);
  if (mode === "Office Mayhem") {
    if (time < 0) {
      if (time >= -2 && time < -2 + dt)
        say(
          "tease",
          ["I told HR!", "Reply all, bro!", "I took the credit!"],
          1,
        );
      return;
    }
    battle.step(
      dt,
      down("d", "arrowright") - down("a", "arrowleft"),
      down("s", "arrowdown") - down("w", "arrowup"),
    );
    const {
      finished,
      won,
      score,
      hits,
      throws,
      time: elapsed,
    } = battle.state();
    if (finished) {
      running = false;
      arenaScores.push(score);
      arenaScores.sort((a, b) => b - a);
      arenaScores.splice(5);
      save("arenaScores", arenaScores);
      record("finish", {
        mode,
        time: elapsed,
        won,
        score,
        hits,
        throws,
        hp: battle.hp(),
      });
      panel(
        won
          ? "Weekend secured!"
          : battle.hp()
            ? "Time’s up!"
            : "Meeting booked!",
        `<span>Office Mayhem · ${score} pts</span><p>${hits} hit${hits === 1 ? "" : "s"} · ${throws} throw${throws === 1 ? "" : "s"} · ${elapsed.toFixed(1)}s</p>${won ? "HR approved your early exit." : "Dodge the red markers and pick up more gear."}`,
        { Rematch: start, Menu: menu },
        won ? "laugh" : "smug",
      );
    }
    return;
  }
  if (mode === "Smash Run") {
    if (time < 0) return;
    arena.step(
      time,
      dt,
      down("d", "arrowright") - down("a", "arrowleft"),
      down("s", "arrowdown") - down("w", "arrowup"),
    );
    if (time >= duration) {
      running = false;
      const result = arena.result();
      const best = result.score > (highs[0] ?? 0);
      highs.push(result.score);
      highs.sort((a, b) => b - a);
      highs.splice(5);
      save("mayhemScores", highs);
      record("finish", { ...result, time: duration });
      panel(
        best ? "New high score!" : "Time’s up!",
        `<span>Smash Run · ${result.score} pts</span><p>${result.hits} objects smashed · Best streak ${result.peak}</p>Facilities would like a word.`,
        { "Play again": start, Menu: menu },
        best ? "laugh" : "furious",
      );
    }
    return;
  }
  const { world, racers, props, gates, obstacles, zones, pickups } = game;
  game.paper.update(dt);
  const player = racers[0];
  const gap = 1.85 + 1.65 * Math.sin(time * 2);
  for (const g of gates)
    g.b.setNextKinematicTranslation({ x: g.side * (4 + gap), y: 3, z: -294 });
  if (time < 0) return;
  if (time % 6 < dt && time > 1 && time > noticeUntil) say("smug", jokes);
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
        if (!i && time > noticeUntil) {
          tell(zone.name + "!");
          if (wet) {
            react("panic");
            say(
              "panic",
              ["Arre, who spilled the chai?!", "My brakes are on leave!"],
              1,
            );
          } else
            say(
              "smug",
              ["Two minutes. Promise!", "Let’s take this offline."],
              1,
            );
        }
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
    react("panic", 1.3);
    say(
      "panic",
      ["EMI is still pending!", "That’s coming out of my salary.", "My chair!"],
      2,
    );
    game.paper.toss(p.x, p.z - 1);
    pop(p.x + 1.2, 2, p.z - 0.6, "CRASH!", "#ff5e38");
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
      won ? "laugh" : "panic",
    );
  }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!running) return;
  acc += T.MathUtils.clamp((now - last) / 1000, 0, 0.25);
  last = now;
  while (acc >= dt && running) {
    tick();
    acc -= dt;
  }
  el("hud").classList.toggle("intro", time < -1 && mode !== "Smash Run");
  el("count").textContent =
    time < 0
      ? String(Math.ceil(-time))
      : time < 0.7
        ? mode === "Office Mayhem"
          ? "FIGHT!"
          : "GO!"
        : "";
  if (mode === "Office Mayhem") {
    battle.render(renderer, time, shake);
    const state = battle.state();
    el("health").style.width = battle.hp() + "%";
    el("hp").textContent = battle.hp() + " HP";
    if (state.over)
      el("count").textContent =
        state.won || battle.hp() === 0 ? "K.O.!" : "TIME!";
    el("timer").textContent = String(
      Math.max(0, Math.ceil(roundTime - state.time)),
    );
    el("points").textContent = state.score + " PTS";
    el("action").textContent = state.gear ? "Throw " + state.gear : "Punch";
    el("roll").textContent =
      state.dodge > 0 ? state.dodge.toFixed(1) + "s" : "Dodge";
    el("dodge").classList.toggle("cooling", state.dodge > 0);
    el("tips").textContent = state.over
      ? ""
      : time < -2
        ? "HR Manager"
        : time < -1
          ? "Bad Colleague"
          : time < 1
            ? "Knock out both rivals"
            : time < 8
              ? "Walk over gear to pick it up"
              : time < 13
                ? "Dodge red attack zones"
                : time < 18
                  ? "Desks stop charges. Glass blocks throws."
                  : "";
    return;
  }
  if (mode === "Smash Run") {
    const a = arena.render(renderer, time, shake);
    const remaining = Math.max(0, Math.ceil(duration - Math.max(0, time)));
    el("rank").textContent = remaining + "s";
    el("rank").classList.toggle("urgent", remaining <= 10);
    el("metric").textContent = a.score + " PTS";
    el("detail").textContent = a.hits + " SMASHED  ·  FLOOR " + a.wave;
    el("notice").textContent = a.caption;
    el("combo").hidden = a.combo < 2;
    el("streak").textContent = a.combo + " HITS  ×" + a.multiplier;
    el("bar").style.transform = "scaleX(" + a.window + ")";
    const cooldown = time < 0 ? 0 : a.cooldown;
    el("power").textContent = cooldown
      ? "Recharging  " + cooldown.toFixed(1) + "s"
      : touch.matches
        ? "Desk Slam"
        : "Desk Slam  ·  E";
    el("power").className = cooldown ? "" : "charged";
    return;
  }
  const { racers, camera, scene, pickups, props, gates } = game;
  const me = racers[0],
    p = me.b.translation();
  racers.forEach((r, i) => {
    const pos = r.b.translation(),
      v = r.b.linvel();
    r.m.position.set(pos.x, pos.y - 0.85, pos.z);
    // A racer falling behind the player can pass between the camera and chair.
    r.m.visible = time < 0 || pos.z < p.z + 1.1 || Math.abs(pos.x - p.x) > 2.4;
    r.shadow.visible = r.m.visible;
    r.animate(
      time,
      Math.min(1, Math.abs(v.z) / 20),
      0,
      false,
      i ? 0 : impact / 0.24,
      v.x * 0.024,
    );
    r.m.rotation.y = -v.x * 0.044;
    r.m.rotation.z = -v.x * 0.014;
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
    item.m.children[0].position.y = 0.21 + 0.18 * Math.sin(time * 4 + item.x);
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
  camera.position.z = p.z + (innerWidth < innerHeight ? 10.3 : 7.46);
  camera.position.y = 4.78 + (shake ? impact * (Math.random() - 0.5) : 0);
  camera.lookAt(p.x, 1.38, p.z - 5);
  // A brief front-facing shot gives the driver time to mug for the camera.
  // Cut back behind the chair a full second before the start.
  if (time < -1) {
    const progress = (time + 3) / 2;
    const portrait = camera.aspect < 1;
    camera.position.set(
      1.5 - progress * 1.1,
      2.48,
      -Math.max(4.65, 3.93 / camera.aspect) + progress * 0.62,
    );
    camera.lookAt(portrait ? -0.23 : 0, portrait ? 2.25 : 2.57, 0);
  }
  game.follow(p.z - 6);
  const fov = me.boost ? 72 : 60 + Math.max(0, -me.b.linvel().z) * 0.17;
  camera.fov += 0.13 * (fov - camera.fov);
  camera.updateProjectionMatrix();
  el("hud").classList.toggle("boost", me.boost > 0);
  renderer.render(scene, camera);
  drawComics(camera);
  const rank = 1 + racers.filter((r) => r.b.translation().z < p.z).length;
  el("rank").classList.remove("urgent");
  el("rank").textContent = rank + "/4";
  el("metric").textContent =
    Math.max(0, Math.ceil(finish + p.z)) +
    " M  ·  " +
    Math.round(Math.max(0, -me.b.linvel().z) * 3.6) +
    " KM/H";
  el("detail").textContent =
    Math.max(0, time).toFixed(1) +
    "s  ·  " +
    (score + Math.floor(-p.z)) +
    " PTS";
  el("power").className =
    me.item >= 0 ? ["chai", "call", "shield"][me.item] : "";
  if (time >= noticeUntil) el("notice").textContent = "";
  el("power").textContent =
    me.item >= 0
      ? (touch.matches ? "Tap · " : "E · ") + powers[me.item]
      : me.ghost
        ? "Out of Office " + me.ghost.toFixed(1)
        : me.boost
          ? "Chai " + me.boost.toFixed(1)
          : me.slow
            ? "On call " + me.slow.toFixed(1)
            : "Collect a power-up";
}
