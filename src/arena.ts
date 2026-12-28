import * as T from "three";
import { paperwork } from "./paper";
import {
  bake,
  box,
  cyan,
  dark,
  drum,
  gold,
  groundShadow,
  manager,
  oval,
  person,
  rival,
  soft,
  white,
} from "./art";
import {
  combat,
  equipment,
  type Gear,
  type Impact,
  type Missile,
} from "./combat";
import { pop, say, react, drawComics } from "./comic";
import { fightOffice } from "./stage";
import { record } from "./analytics";

type Prop = Gear | "file";
function prop(kind: Prop) {
  const g = new T.Group();
  const color = kind === "file" ? 0xff3258 : equipment[kind].color;
  if (kind === "file") {
    soft(g, color, 0, 0, 0, 1.32, 0.31, 1.67);
    box(g, white, 0, 0, 0.035, 1.32, 0.21, 1.64);
    box(g, white, 0, 0.161, 0, 0.81, 0.025, 0.451);
    box(g, dark, 0, 0.177, 0, 0.61, 0.026, 0.076);
  } else if (kind === "mouse") {
    oval(g, color, 0, 0, 0, 1.07, 0.69, 1.54);
    oval(g, 0x332152, 0, -0.14, 0, 1.095, 0.463, 1.538);
    box(g, dark, 0, 0.251, -0.333, 0.046, 0.16, 0.483);
    drum(g, white, 0, 0.344, -0.225, 0.33, 0.132, 0.28).rotation.z = 1.57;
    for (const s of [-1, 1])
      soft(g, white, 0.18 * s, 0.33, 0.092, 0.33, 0.044, 0.092).rotation.y =
        -s * 0.51;
  } else if (kind === "printer") {
    soft(g, dark, 0, -0.293, 0, 1.73, 0.78, 1.34);
    soft(g, white, 0, 0.078, 0, 1.82, 0.84, 1.37);
    soft(g, color, 0, 0.42, 0, 1.86, 0.215, 1.417);
    box(g, dark, 0, 0.085, 0.692, 1.38, 0.33, 0.069);
    box(g, white, 0, 0.019, 0.923, 1.13, 0.06, 0.598);
    box(g, dark, 0, 0.536, 0, 1.38, 0.067, 0.346);
    box(g, white, 0, 0.842, -0.15, 1.154, 0.84, 0.065).rotation.x = -0.39;
    soft(g, 0x08ba73, 0.618, 0.279, 0.711, 0.222, 0.135, 0.045);
  } else {
    soft(g, color, 0, -0.07, 0, 1.95, 0.18, kind === "laptop" ? 1.26 : 0.94);
    soft(g, dark, 0, 0.006, 0, 1.846, 0.144, kind === "laptop" ? 1.234 : 0.899);
    for (let j = 0; j < 4; j++)
      for (let i = -5; i <= 5; i++)
        box(
          g,
          i === 5 ? gold : white,
          i * 0.156,
          0.087,
          -0.313 + j * 0.187,
          0.132,
          0.073,
          0.145,
        );
    box(g, color, 0, 0.088, 0.34, 0.782, 0.064, 0.118);
    if (kind === "laptop") {
      soft(g, dark, 0, 0.563, -0.697, 1.925, 1.213, 0.113).rotation.x = -0.23;
      box(g, 0x188de5, 0, 0.589, -0.631, 1.747, 1.007, 0.024).rotation.x =
        -0.23;
      for (let i = 0; i < 4; i++)
        box(
          g,
          i % 2 ? color : white,
          -0.261 + 0.03 * i,
          0.85 - i * 0.143,
          -0.674 + i * 0.035,
          0.918 - 0.103 * i,
          0.059,
          0.03,
        );
    }
  }
  return bake(g);
}
function disc(size: number, color: number, inner = 0, opacity = 1) {
  const m = new T.Mesh(
    new T.RingGeometry(inner, size, 56),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
const hex = (color: number) => "#" + color.toString(16).padStart(6, "0");
const clip = (v: number) => Math.max(0, Math.min(1, v));
export function arena(root: HTMLElement) {
  const scene = new T.Scene();
  const backdrop = fightOffice(scene);
  const paper = paperwork(scene);
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 180);
  const models = {
    keyboard: prop("keyboard"),
    printer: prop("printer"),
    mouse: prop("mouse"),
    laptop: prop("laptop"),
    file: prop("file"),
  };
  const fx = document.createElement("div");
  fx.className = "floating";
  root.append(fx);
  const labels = [0, 1, 2].map((i) => {
    const div = document.createElement("div");
    div.className = "fighter-tag tag" + i;
    div.innerHTML = "<div></div><meter min=0 max=1></meter>";
    root.append(div);
    return div;
  });
  const starPath = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const r = i % 2 ? 0.14 : 0.343;
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r;
    if (i === 0) starPath.moveTo(x, y);
    else starPath.lineTo(x, y);
  }
  starPath.closePath();
  const star = new T.Mesh(
    new T.ShapeGeometry(starPath),
    new T.MeshBasicMaterial({ color: 0xffeb18, side: T.DoubleSide }),
  );
  const view = [0, manager, rival].map((id, index) => {
    const figure = person(id),
      base = new T.Group();
    const tint = [0xffcc08, 0xff2946, 0xae55ff][index];
    base.add(figure.m);
    scene.add(base);
    const shadow = groundShadow(scene, 3.78);
    const ring = disc(1.23, tint, 1.085);
    ring.position.y = 0.035;
    const lock = disc(1.421, white, 1.364);
    lock.position.y = 0.06;
    scene.add(ring, lock);
    const held = new T.Group();
    figure.arms[0].add(held);
    held.position.set(-0.68, -1.28, 0.41);
    held.scale.setScalar(0.74);
    held.rotation.x = 0.98;
    const stars = new T.Group();
    for (let j = 0; j < 3; j++) {
      const sparkle = star.clone();
      const a = (j * 2 * Math.PI) / 3;
      sparkle.position.set(
        1.18 * Math.cos(a),
        0.2 * Math.sin(a),
        1.18 * Math.sin(a),
      );
      stars.add(sparkle);
    }
    scene.add(stars);
    return { ...figure, base, shadow, ring, lock, held, stars, fallen: 0 };
  });
  // A pair of tapered arcs follows the attacking hand through a swing.
  const swoosh = new T.Group();
  for (let j = 0; j < 2; j++) {
    const arc = new T.Mesh(
      new T.RingGeometry(1.58 + j * 0.24, 1.69 + j * 0.224, 30, 1, -2.25, 1.69),
      new T.MeshBasicMaterial({
        color: j ? 0xffce07 : white,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.y = 1.83 - j * 0.23;
    swoosh.add(arc);
  }
  view[0].base.add(swoosh);
  const mark = disc(2.32, 0xff2c46, 0, 0.38),
    edge = disc(2.32, 0xff1639, 2.19);
  const lane = new T.Mesh(
    new T.PlaneGeometry(3.27, 1),
    new T.MeshBasicMaterial({
      color: 0xff123d,
      opacity: 0.53,
      transparent: true,
      depthWrite: false,
    }),
  );
  lane.rotation.order = "YXZ";
  lane.rotation.x = -Math.PI / 2;
  scene.add(mark, edge, lane);
  const fragments = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    160,
  );
  fragments.frustumCulled = false;
  scene.add(fragments);
  const bits = Array.from({ length: 160 }, () => ({
    node: new T.Object3D(),
    speed: new T.Vector3(),
    life: 0,
  }));
  let pointer = 0,
    jolt = 0;
  const rings = Array.from({ length: 10 }, () => {
    const m = disc(1, white, 0.87);
    scene.add(m);
    return { m, age: 1, power: 0 };
  });
  let ringIndex = 0;
  const notes: { pos: T.Vector3; life: number; div: HTMLElement }[] = [];
  function burst(e: Impact) {
    jolt = Math.max(jolt, e.power * 0.28);
    if (e.fileDrop || (e.hit && e.hit.weapon !== "file"))
      paper.toss(e.x, e.z, e.hit?.ko ? 16 : 7);
    if (e.hit) {
      const { target, weapon, ko } = e.hit;
      const words = {
        charge: "DHADAAM!",
        file: "THAP!",
        keyboard: "CLACK!",
        mouse: "BOINK!",
        laptop: "THUNK!",
        printer: "DHAM!",
        punch: "POW!",
      };
      pop(
        e.x,
        2.3,
        e.z,
        ko ? "K.O.!" : words[weapon],
        target ? "#ffda20" : "#ff4938",
        ko ? "" : e.text,
      );
      if (!target) {
        react("panic", 1.2);
        say(
          "panic",
          weapon === "file"
            ? ["Paper cut!", "I already signed that!", "So much paperwork!"]
            : ["Arre bhai!", "Personal space, please!"],
          2,
        );
      } else {
        react("laugh", ko ? 2 : 0.7);
        if (target === 1)
          say(
            "dizzy",
            ko
              ? ["I’ll be on sick leave…", "Escalating to my mummy!"]
              : [
                  "Is this your feedback?!",
                  "I said send me a file!",
                  "Where are my specs?!",
                ],
            ko ? 3 : 1,
          );
        else
          say(
            "shock",
            ko
              ? ["Tell them I’m on mute…", "I quit the group chat!"]
              : [
                  "Bhai, my headphones!",
                  "I was just kidding!",
                  "Why am I on CC?!",
                ],
            ko ? 3 : 1,
          );
      }
    } else if (e.text === "BLOCKED") {
      pop(e.x, 2.4, e.z, "CLINK!", "#56f5ff");
      say("tease", ["Try the door, genius!"]);
    } else if (e.text) {
      const div = document.createElement("div");
      div.textContent = e.text;
      div.style.color = hex(e.color);
      fx.append(div);
      notes.push({ pos: new T.Vector3(e.x, 3.09, e.z), life: 0.82, div });
    }
    const ring = rings[ringIndex++ % rings.length];
    ring.age = 0;
    ring.power = e.power;
    ring.m.material.color.set(e.color);
    ring.m.position.set(e.x, 0.08, e.z);
    for (let i = 0; i < 8 + e.power * 21; i++) {
      const idx = pointer++ % bits.length,
        b = bits[idx];
      b.life = 0.28 + Math.random() * 0.38;
      b.node.position.set(e.x, 1.68, e.z);
      b.node.scale.set(
        0.125 + Math.random() * 0.27,
        0.076,
        Math.random() * 0.59,
      );
      const angle = i * 2.4,
        v = 2 + Math.random() * 4.8;
      b.speed.set(
        Math.cos(angle) * v,
        2 + Math.random() * 7,
        Math.sin(angle) * v,
      );
      fragments.setColorAt(idx, new T.Color(i % 3 ? e.color : white));
    }
    fragments.instanceColor!.needsUpdate = true;
  }
  let fight = combat(1, burst, record);
  const stations = fight.supplies.map((s) => {
    const g = new T.Group(),
      item = models[s.kind].clone(),
      color = equipment[s.kind].color;
    const pad = disc(1.188, color, 0, 0.24),
      rim = disc(1.169, color, 1.069);
    pad.position.y = 0.02;
    rim.position.y = 0.035;
    g.position.set(s.x, 0, s.z);
    g.add(pad, rim, item);
    const shadow = groundShadow(g, 2.38);
    g.add(shadow);
    scene.add(g);
    return { g, item };
  });
  const shots = new Map<Missile, T.Group>();
  function projectile(kind: Prop) {
    const g = new T.Group();
    g.add(models[kind].clone());
    const path = new T.Mesh(
      new T.ConeGeometry(0.31, 1.91, 10),
      new T.MeshBasicMaterial({
        color: kind === "file" ? 0xff234d : equipment[kind].color,
        transparent: true,
        opacity: 0.61,
        depthWrite: false,
      }),
    );
    path.rotation.x = -Math.PI / 2;
    path.position.z = -1;
    g.add(path);
    return g;
  }
  const cursor = new T.Vector3();
  function project(v: T.Vector3, node: HTMLElement) {
    cursor.copy(v).project(camera);
    node.style.left = Math.min(90, Math.max(10, 50 + cursor.x * 50)) + "%";
    node.style.top = 50 - cursor.y * 50 + "%";
  }
  const portrait = () => innerWidth / innerHeight < 0.88;
  let previous: Gear | null = null;
  let finishDelay = 0;
  let hrWarning = false,
    chargeWarning = false;

  function reset(level: number) {
    fight = combat(level, burst, record);
    finishDelay = 0;
    hrWarning = chargeWarning = false;
    jolt = 0;
    fx.replaceChildren();
    paper.reset();
    notes.length = 0;
    for (const v of view) {
      v.fallen = 0;
      v.base.rotation.set(0, 0, 0);
    }
    for (const b of bits) b.life = 0;
    for (const r of rings) r.age = 1;
  }
  function step(dt: number, x: number, z: number) {
    paper.update(dt);
    if (fight.state().over) finishDelay += dt;
    else if (portrait()) fight.step(dt, z, -x);
    else fight.step(dt, x, z);
    const [, hr, colleague] = fight.actors;
    if (hr.warning && !hrWarning)
      say("furious", [
        "Sign here!",
        "Read the attachment!",
        "Per my last email…",
      ]);
    if (colleague.warning && !chargeWarning)
      say("charge", ["Move, yaar!", "I called dibs!", "Coming through!"]);
    hrWarning = hr.warning > 0;
    chargeWarning = colleague.warning > 0;
    for (const b of bits)
      if (b.life > 0) {
        b.life -= dt;
        b.speed.y -= 26 * dt;
        b.node.position.addScaledVector(b.speed, dt);
        b.node.rotation.x += 11 * dt;
        b.node.rotation.y += 5 * dt;
      }
    for (const r of rings) r.age += dt;
    for (let i = notes.length - 1; i >= 0; i--) {
      const note = notes[i];
      note.life -= dt;
      note.pos.y += dt * 2.4;
      if (note.life <= 0) {
        note.div.remove();
        notes.splice(i, 1);
      }
    }
    for (const o of fight.actors) if (!o.hp) view[o.id].fallen += dt;
    jolt = Math.max(0, jolt - dt);
  }
  function render(renderer: T.WebGLRenderer, time: number, shake: boolean) {
    const { gear, iframes, dash } = fight.state();
    const aspect = innerWidth / innerHeight;
    const vertical = portrait();
    backdrop(vertical);
    // Leave room for the touch controls below the floor on tablets and short screens.
    const distance = vertical
      ? Math.max(68, 35.8 / aspect)
      : Math.max(innerHeight < 540 ? 41 : 36, 53.6 / aspect);
    const tilt = vertical ? 1.09 : 0.82;
    camera.aspect = aspect;
    const introduction = time < -1;
    if (vertical && !introduction)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight * 0.026,
        innerWidth,
        innerHeight,
      );
    else camera.clearViewOffset();
    const kick = shake ? jolt : 0;
    camera.position.set(
      kick * (Math.random() - 0.5),
      Math.sin(tilt) * distance + 1 + kick * (Math.random() - 0.5),
      Math.cos(tilt) * distance,
    );
    if (vertical)
      camera.position.set(
        Math.cos(tilt) * distance,
        Math.sin(tilt) * distance + 1,
        kick * (Math.random() - 0.5),
      );
    camera.lookAt(0, 1, 0);
    // Match the two countdown beats with each rival, then show the entire
    // office before the first input. A rematch uses the same simulation clock.
    if (introduction) {
      const opponent = fight.actors[time < -2 ? 1 : 2];
      const beat = time - Math.floor(time);
      const side = Math.sign(opponent.x);
      const closeUp = Math.max(6.9, 4.65 / aspect) - 0.48 * beat;
      camera.position.set(
        opponent.x - side * (0.84 - beat * 0.58),
        2.61,
        opponent.z + closeUp,
      );
      camera.lookAt(opponent.x, 2.42, opponent.z);
    }
    camera.updateMatrixWorld();
    const enemy = fight.target();
    const [me, hr, colleague] = fight.actors;
    swoosh.visible = me.swing > 0.05;
    swoosh.rotation.y = -0.78 + me.swing * 3;
    swoosh.rotation.z = me.swing - 0.18;
    swoosh.scale.setScalar(0.8 + 0.31 * Math.sin((me.swing / 0.36) * Math.PI));
    if (previous !== gear) {
      view[0].held.clear();
      if (gear) view[0].held.add(models[gear].clone());
      previous = gear;
    }
    const file = fight.missiles.find((s) => s.kind === "file");
    mark.visible = edge.visible = !!(hr.warning || file);
    if (mark.visible) {
      const { x, z } = file?.to || hr.aim;
      edge.position.set(x, 0.086, z);
      mark.position.set(x, 0.074, z);
      mark.material.opacity = 0.33 + 0.21 * Math.sin(time * 24);
    }
    lane.visible = colleague.warning > 0;
    if (lane.visible) {
      const { x, z, aim } = colleague;
      lane.position.set((x + aim.x) / 2, 0.08, (z + aim.z) / 2);
      lane.rotation.y = Math.atan2(aim.x - x, aim.z - z);
      lane.scale.y = Math.hypot(aim.x - x, aim.z - z) + 1;
      lane.material.opacity = 0.4 + 0.22 * Math.sin(time * 23);
    }
    for (const o of fight.actors) {
      const v = view[o.id],
        down = clip(v.fallen * 2.8),
        punch = Math.sin(clip(o.swing / 0.36) * Math.PI);
      v.base.position.set(
        o.x,
        down * 0.48 + Math.sin(down * Math.PI) * 0.78,
        o.z,
      );
      v.base.rotation.z = -down * 1.51;
      v.base.rotation.y = o.angle;
      v.m.rotation.x = o.warning
        ? -0.24
        : o.rush || (!o.id && dash > 0)
          ? 0.51
          : 0;
      v.animate(
        time,
        o.speed,
        punch,
        !o.id && !!gear,
        o.flash / 0.21,
        o.stun > 0 ? 0.23 : 0,
      );
      if (introduction && o.id) v.taunt(time);
      v.stars.visible = o.stun > 0 || (!o.hp && v.fallen < 1.6);
      if (v.stars.visible) {
        v.stars.position.set(
          o.x + down * 2.5 * Math.cos(o.angle),
          3.84 - 2.36 * down,
          o.z - down * 2.5 * Math.sin(o.angle),
        );
        v.stars.rotation.y = time * 8;
        for (const sparkle of v.stars.children)
          sparkle.rotation.set(-0.87, -time * 8, time * 4, "YXZ");
      }
      v.ring.visible = !!o.hp;
      v.ring.position.set(o.x, 0.058, o.z);
      v.ring.material.color.set(
        o.id ? (o.id === 1 ? 0xff2946 : 0xba4cff) : iframes ? 0x3bffff : gold,
      );
      v.lock.position.set(o.x, 0.071, o.z);
      v.lock.visible = o === enemy;
      v.shadow.position.set(o.x, 0.046, o.z);
      const tag = labels[o.id];
      tag.hidden = !o.hp || introduction;
      tag.classList.toggle("marked", o === enemy);
      tag.classList.toggle("warning", o.warning > 0);
      const title = o.warning
        ? o.id === 1
          ? "FILE DROP!"
          : "CHARGE!"
        : o.name;
      if (tag.firstElementChild!.textContent !== title)
        tag.firstElementChild!.textContent = title;
      tag.querySelector("meter")!.value = o.hp / o.max;
      project(new T.Vector3(o.x, 4.12, o.z), tag);
      tag.style.visibility =
        !o.id &&
        fight.actors
          .slice(1)
          .some(
            (enemy) =>
              enemy.hp && Math.hypot(o.x - enemy.x, o.z - enemy.z) < 2.8,
          )
          ? "hidden"
          : "visible";
    }
    // When the two badges would coincide, lift the one farther from the camera.
    if (hr.hp && colleague.hp) {
      const a = labels[1].style,
        b = labels[2].style;
      const dy = ((parseFloat(a.top) - parseFloat(b.top)) * innerHeight) / 100;
      if (
        Math.abs(parseFloat(a.left) - parseFloat(b.left)) * innerWidth <
          10400 &&
        Math.abs(dy) < 39
      ) {
        const top = dy < 0 ? a : b;
        top.top =
          parseFloat(top.top) - ((39 - Math.abs(dy)) * 100) / innerHeight + "%";
      }
    }
    for (const [i, s] of fight.supplies.entries()) {
      const { g, item } = stations[i];
      g.visible = !introduction && s.ready <= Math.max(0, time);
      item.position.y = 1.019 + 0.17 * Math.sin(3.7 * time + i);
      item.rotation.set(
        0.19,
        -0.36 + 0.38 * Math.sin(2 * time + i),
        0.077 * Math.cos(time * 4),
      );
    }
    for (const [s, m] of shots)
      if (!fight.missiles.includes(s)) {
        scene.remove(m);
        shots.delete(s);
      }
    for (const s of fight.missiles) {
      let m = shots.get(s);
      if (!m) {
        m = projectile(s.kind);
        scene.add(m);
        shots.set(s, m);
      }
      const k = s.age / s.flight;
      m.position.set(
        s.x,
        2.41 -
          k * (s.kind === "file" ? 2.2 : 0.87) +
          (s.kind === "file" ? 4 : 1.56) * Math.sin(k * Math.PI),
        s.z,
      );
      m.rotation.y = Math.atan2(s.to.x - s.from.x, s.to.z - s.from.z);
      m.children[0].rotation.set(k * 7, k * 10, 0.2);
    }
    for (const b of notes) {
      project(b.pos, b.div);
      b.div.style.marginLeft = "3.2vw";
      b.div.style.opacity = String(clip(b.life * 4));
    }
    for (const r of rings) {
      r.m.visible = r.age < 0.34;
      r.m.scale.setScalar(0.58 + r.age * 11 * r.power);
      r.m.material.opacity = clip(1 - r.age / 0.34);
    }
    fragments.count = 0;
    bits.forEach((b, i) => {
      if (b.life > 0) {
        b.node.updateMatrix();
        fragments.count = i + 1;
      } else b.node.matrix.makeScale(0, 0, 0);
      fragments.setMatrixAt(i, b.node.matrix);
    });
    fragments.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    drawComics(camera, true);
  }
  function aim(x: number, y: number) {
    let best = Infinity,
      id = 0;
    for (const o of fight.actors.slice(1))
      if (o.hp) {
        cursor.set(o.x, 2, o.z).project(camera);
        const d = Math.hypot(
          (0.5 + cursor.x * 0.5) * innerWidth - x,
          (0.5 - cursor.y * 0.5) * innerHeight - y,
        );
        if (d < best) {
          best = d;
          id = o.id;
        }
      }
    fight.select(id);
  }
  return {
    step,
    render,
    reset,
    aim,
    attack: () => {
      if (!fight.state().over) fight.attack();
    },
    dodge: (x: number, z: number) => {
      if (!fight.state().over)
        portrait() ? fight.dodge(z, -x) : fight.dodge(x, z);
    },
    state: () => ({ ...fight.state(), finished: finishDelay > 0.88 }),
    hp: () => fight.player.hp,
    cycle: () => fight.select(fight.target()?.id === 1 ? 2 : 1),
  };
}
