import * as T from "three";
import { paperwork } from "./paper";
import R from "@dimforge/rapier3d-compat";
import { pop, say, react, drawComics } from "./comic";
import { bake, box, label, rider, seat, dark, white, cyan, gold } from "./art";
import { record } from "./analytics";

const points = {
  printer: 150,
  keyboard: 40,
  monitor: 80,
  desk: 100,
  chair: 65,
  glass: 120,
  files: 50,
};
type Kind = keyof typeof points;
const pink = 0xff3269,
  blue = 0x186ee1,
  mint = 0x00cca5,
  wood = 0xffac54;
const palette: Record<Kind, number> = {
  printer: pink,
  keyboard: dark,
  monitor: cyan,
  desk: wood,
  chair: blue,
  glass: 0x63ffff,
  files: gold,
};
export const duration = 60;
const radius = 18;
function model(kind: Kind) {
  const g = new T.Group();
  switch (kind) {
    case "printer":
      box(g, dark, 0, 0.23, 0, 1.9, 0.4, 1.55);
      box(g, white, 0, 1, 0, 1.85, 1.36, 1.5);
      box(g, dark, 0, 1.18, 0.77, 1.45, 0.42, 0.08);
      box(g, white, 0, 1.11, 1, 1.19, 0.06, 0.65);
      box(g, pink, 0, 1.75, 0, 2, 0.24, 1.6);
      box(g, dark, 0, 1.91, 0, 1.61, 0.14, 1.14);
      box(g, white, 0, 2.25, -0.23, 1.18, 0.82, 0.08).rotation.x = -0.3;
      box(g, mint, 0.66, 1.9, 0.65, 0.32, 0.09, 0.15);
      break;
    case "desk":
      box(g, wood, 0, 1.1, 0, 3.5, 0.22, 1.9);
      for (const a of [-1, 1]) box(g, dark, a * 1.49, 0.5, 0, 0.22, 1, 1.65);
      box(g, white, 1.15, 0.55, 0, 0.78, 1, 1.54);
      for (const y of [0.4, 0.82])
        box(g, dark, 1.15, y, 0.79, 0.42, 0.085, 0.04);
      break;
    case "monitor":
      box(g, dark, 0, 0.26, 0, 0.27, 0.52, 0.25);
      box(g, dark, 0, 0.9, 0, 1.92, 1.18, 0.24);
      box(g, blue, 0, 0.92, 0.132, 1.74, 0.97, 0.05);
      for (let i = 0; i < 4; i++)
        box(
          g,
          i % 2 ? cyan : white,
          -0.38 + i * 0.09,
          1.22 - i * 0.18,
          0.17,
          0.69 + i * 0.1,
          0.063,
          0.02,
        );
      break;
    case "keyboard":
      box(g, dark, 0, 0.08, 0, 1.59, 0.16, 0.61);
      for (let i = -4; i <= 4; i++)
        for (let j = -1; j <= 1; j++)
          box(
            g,
            i === 4 ? gold : white,
            i * 0.16,
            0.174,
            j * 0.16,
            0.13,
            0.05,
            0.12,
          );
      break;
    case "chair":
      seat(g, blue);
      break;
    case "glass":
      for (const a of [-1, 1]) {
        box(g, dark, a * 1.9, 1.62, 0, 0.12, 3.24, 0.18);
        box(g, dark, a * 1.9, 0.1, 0, 0.35, 0.2, 1);
      }
      box(g, cyan, 0, 1.62, 0, 3.8, 0.15, 0.12);
      for (let k = -1; k <= 1; k++)
        box(g, white, k * 0.93, 2.35, 0.079, 0.11, 1.16, 0.018).rotation.z =
          -0.49;
      break;
    case "files":
      for (let i = 0; i < 5; i++) {
        box(
          g,
          [mint, gold, pink][i % 3],
          0,
          0.14 + i * 0.32,
          0,
          1.21,
          0.3,
          1.42,
        ).rotation.y = i * 0.08;
        box(g, white, 0, 0.16 + i * 0.32, 0.06, 1.1, 0.18, 1.42).rotation.y =
          i * 0.08;
      }
  }
  const mesh = bake(g);
  const result = new T.Group();
  result.add(mesh);
  if (kind === "glass") {
    const pane = new T.Mesh(
      new T.BoxGeometry(3.8, 3.23, 0.1),
      new T.MeshStandardMaterial({
        color: cyan,
        transparent: true,
        opacity: 0.54,
      }),
    );
    pane.position.y = 1.62;
    result.add(pane);
  }
  return result;
}

function room(scene: T.Scene) {
  const g = new T.Group();
  const floor = [0x6099ba, 0x9279b7, 0x46a8a7, 0xd69263];
  const accents = [cyan, 0xfc72ca, mint, gold];
  for (let j = 0; j < 4; j++) {
    const x = j % 2 ? 10 : -10,
      z = j < 2 ? -10 : 10;
    box(g, floor[j], x, 0, z, 15.6, 0.07, 15.6);
    for (const a of [-1, 1]) {
      box(g, accents[j], x + a * 7.72, 0.04, z, 0.16, 0.05, 15.6);
      box(g, accents[j], x, 0.04, z + a * 7.72, 15.6, 0.05, 0.16);
    }
  }
  box(g, 0x344361, 0, -0.13, 0, 38, 0.24, 38);
  // Continue the cutaway facade below the arena when the camera follows the chair south.
  box(g, 0x263960, 0, -11, 0, 38, 21.5, 38);
  for (let j = 0; j < 6; j++) {
    box(g, 0x4676a2, 0, -j * 3 - 1.65, 19.03, 38, 1.84, 0.075);
    box(g, 0x29466c, 0, -j * 3 - 2.92, 19.15, 38, 0.41, 0.5);
  }
  for (let k = -18; k <= 18; k += 3) {
    box(g, dark, k, -10, 19.16, 0.24, 19.5, 0.36);
    box(g, 0x74b9d1, k, -1, 19.09, 2.55, 0.18, 0.05);
    box(g, 0x435679, k, 0.04, 0, 0.026, 0.014, 36);
    box(g, 0x435679, 0, 0.04, k, 36, 0.014, 0.026);
    for (const a of [-1, 1]) {
      box(g, dark, a * 18.3, 0.57, k, 0.6, 1.16, 3);
      box(g, gold, a * 18.3, 1.16, k, 0.65, 0.1, 2.5);
      box(g, dark, k, 0.55, a * 18.3, 3, 1.1, 0.6);
      box(g, gold, k, 1.16, a * 18.3, 2.5, 0.1, 0.65);
      box(g, 0x213351, a * 18.4, 3, k, 0.22, 6, 0.2);
      box(g, 0x5885ac, a * 22, 0, k, 4, 4 + Math.cos(k) * 3, 2.97);
    }
    box(g, dark, k, 3, -18.5, 0.19, 6, 0.25);
    box(g, 0x5485aa, k, 0, -22, 2.9, 6 + Math.cos(k) * 3, 3);
    for (let row = 0; row < 3; row++)
      box(g, cyan, k, 0.5 + row, -20.47, 2.5, 0.35, 0.04);
  }
  box(g, dark, 0, 5.9, -18.5, 39, 0.22, 0.35);
  for (const a of [-1, 1]) {
    box(g, dark, a * 18.4, 5.9, 0, 0.35, 0.2, 39);
    box(g, dark, a * 18.4, 3, 0, 0.35, 0.13, 39);
    for (const z of [-17, 17]) {
      box(g, white, a * 17, 0.66, z, 1, 1.26, 1);
      for (let k = -1; k <= 1; k++)
        box(
          g,
          k === 0 ? 0x11bb6e : 0x00916a,
          a * 17 + k * 0.34,
          1.94,
          z,
          0.38,
          1.92,
          0.54,
        ).rotation.z = -k * 0.48;
    }
  }
  label(scene, "NIMBU TECH   /   BREAK ROOM", 0, 4.44, -18.25, 12);
  label(scene, "PLEASE HANDLE WITH CARE", -12, 4, -18.25, 9, "#d72a51");
  label(scene, "PAPERLESS SINCE 2012", 12, 4, -18.25, 9, "#087461");
  scene.add(bake(g));
}

export function mayhem(map: HTMLCanvasElement) {
  const ctx = map.getContext("2d")!;

  const scene = new T.Scene();
  scene.background = new T.Color(0xa1def9);
  const camera = new T.PerspectiveCamera(49, 1, 0.1, 100);
  scene.add(new T.HemisphereLight(0xfff7e5, 0xbbcffd, 1.75));
  const sun = new T.DirectionalLight(0xfff4dc, 2.35);
  sun.position.set(-8, 14, 5);
  scene.add(sun);
  room(scene);
  const paper = paperwork(scene);
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(0, 0.85, 8).lockRotations(),
  );
  const bumper = world.createCollider(
    R.ColliderDesc.cylinder(0.85, 0.97).setFriction(0),
    body,
  );
  for (const a of [-1, 1]) {
    world.createCollider(
      R.ColliderDesc.cuboid(radius + 1, 3, 0.5)
        .setTranslation(0, 0, a * (radius + 0.5))
        .setRestitution(0.55),
    );
    world.createCollider(
      R.ColliderDesc.cuboid(0.5, 3, radius + 1)
        .setTranslation(a * (radius + 0.5), 0, 0)
        .setRestitution(0.55),
    );
  }
  const { m, shadow, halo, animate } = rider(scene, 0);
  // A short tapering trail keeps the chair visible in a burst of paperwork.
  const trail = Array.from({ length: 9 }, (_, i) => {
    const disc = new T.Mesh(
      new T.CircleGeometry(0.56 - i * 0.045, 12),
      new T.MeshBasicMaterial({
        color: i > 4 ? 0xff5412 : gold,
        transparent: true,
        opacity: 0.72 - i * 0.07,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    scene.add(disc);
    return disc;
  });
  halo.material.color.set(0xffd125);
  const templates = new Map<Kind, T.Group>();
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x152046,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const footprint = new T.PlaneGeometry();
  type Target = {
    kind: Kind;
    group: T.Group;
    collider: R.Collider;
    children: Target[];
    due: number;
  };
  const targets = new Map<number, Target>();
  function place(kind: Kind, x: number, z: number, y = 0) {
    if (!templates.has(kind)) templates.set(kind, model(kind));
    const group = templates.get(kind)!.clone();
    const [w, d] =
      kind === "desk"
        ? [3.5, 1.9]
        : kind === "glass"
          ? [3.9, 0.35]
          : kind === "printer"
            ? [1.9, 1.6]
            : kind === "keyboard"
              ? [1.6, 0.6]
              : [1.5, 1.5];
    group.position.set(x, y, z);
    if (y === 0) {
      const shade = new T.Mesh(footprint, shadowMat);
      shade.rotation.x = -Math.PI / 2;
      shade.scale.set(w + 0.34, d + 0.45, 1);
      shade.position.set(0.15, 0.08, 0.12);
      group.add(shade);
    }
    scene.add(group);
    const collider = world.createCollider(
      R.ColliderDesc.cuboid(w / 2, 1, d / 2)
        .setSensor(true)
        .setTranslation(x, 1, z),
    );
    const t: Target = { kind, group, collider, children: [], due: Infinity };
    targets.set(collider.handle, t);
    return t;
  }
  for (const x of [-13, -6, 6, 13])
    for (const z of [-13, -5, 4, 12]) {
      const desk = place("desk", x, z);
      desk.children.push(
        place("monitor", x, z - 0.36, 1.21),
        place("keyboard", x, z + 0.47, 1.21),
      );
      place("chair", x + 0.55, z + 2.32);
      place("files", x + 2.68, z - 0.46);
    }
  for (const z of [-14, -6, 1, 14]) place("printer", 0, z);
  for (const x of [-10, 10]) {
    place("printer", x, 0);
    place("glass", x, -9);
    place("glass", x, 9);
  }
  for (const x of [-5, 5]) place("glass", x, 0);
  for (const x of [-2.6, 2.6]) place("files", x, 2);
  const particles = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    320,
  );
  particles.frustumCulled = false;
  scene.add(particles);
  const bits = Array.from({ length: 320 }, () => ({
    life: 0,
    node: new T.Object3D(),
    v: new T.Vector3(),
  }));
  let next = 0;
  const rings = Array.from({ length: 10 }, () => {
    const mesh = new T.Mesh(
      new T.RingGeometry(0.89, 1, 48),
      new T.MeshBasicMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return { mesh, age: 1, size: 0 };
  });
  let ripple = 0;
  function pulse(x: number, z: number, size: number, color: number) {
    const ring = rings[ripple++ % rings.length];
    ring.age = 0;
    ring.size = size;
    ring.mesh.position.set(x, 0.19, z);
    ring.mesh.material.color.set(color);
  }
  let score = 0,
    hits = 0,
    combo = 0,
    peak = 0,
    expires = 0,
    ready = 0,
    impact = 0,
    wave = 1,
    remaining = 0;
  let previous: Kind | undefined;
  let caption = "",
    until = 0,
    heading = 0;
  function restore() {
    for (const t of targets.values()) {
      t.due = Infinity;
      t.group.visible = true;
      t.collider.setEnabled(true);
    }
    remaining = targets.size;
  }
  const comboMultiplier = () => Math.min(5, 1 + Math.floor(combo / 4));
  function reset() {
    score = hits = combo = peak = 0;
    expires = ready = impact = heading = until = 0;
    paper.reset();
    previous = undefined;
    wave = 1;
    caption = "";
    body.setTranslation({ x: 0, y: 0.85, z: 8 }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    m.rotation.set(0, 0, 0);
    camera.position.set(0, 0, 8);
    trail.forEach((d) => d.position.set(0, 0.09, 8));
    bits.forEach((b) => (b.life = 0));
    rings.forEach((r) => (r.age = 1));
    restore();
  }
  function blast(x: number, z: number, size: number, time: number) {
    for (const t of targets.values()) {
      if (!t.group.visible) continue;
      const p = t.group.position;
      const dist = Math.hypot(p.x - x, p.z - z);
      if (dist <= size) t.due = Math.min(t.due, time + 0.025 * dist);
    }
  }
  function smash(t: Target, time: number, chain: boolean) {
    if (!t.group.visible) return;
    const { group, kind } = t;
    group.visible = false;
    t.collider.setEnabled(false);
    remaining--;
    const { x, z, y } = group.position;
    if (time > expires) {
      combo = 0;
      previous = undefined;
    }
    combo++;
    peak = Math.max(peak, combo);
    hits++;
    const multiplier = comboMultiplier();
    const variety = previous && previous !== kind ? 25 : 0;
    const award = (points[kind] + variety + (chain ? 50 : 0)) * multiplier;
    previous = kind;
    expires = time + 2.4;
    score += award;
    caption = (chain ? "CHAIN!  " : "") + kind.toUpperCase() + "  +" + award;
    until = time + 0.85;
    impact = 0.19;
    record("destroy", { kind, chain, combo, award });
    for (const child of t.children)
      child.due = Math.min(child.due, time + 0.08);
    if (kind === "files" || kind === "printer") paper.toss(x, z);
    if (kind === "printer") {
      pop(x, 3, z, "KABOOM!", "#ff4280");
      say("furious", [
        "We just bought that!",
        "My boarding pass!",
        "Print that again, I dare you!",
      ]);
      react("laugh");
    } else if (!chain || combo % 6 === 0) {
      pop(
        x,
        y + 2,
        z,
        kind === "glass" ? "CRASH!" : kind === "keyboard" ? "CLACK!" : "BAM!",
      );
    }
    if (kind === "printer") {
      pulse(x, z, 6.6, pink);
      blast(x, z, 6.6, time);
    }
    for (let i = 0; i < 14; i++) {
      const index = next++ % bits.length,
        b = bits[index];
      b.life = 0.54 + Math.random() * 0.47;
      b.node.position.set(x, y + 1, z);
      b.node.scale.set(0.21 + Math.random() * 0.46, i % 2 ? 0.08 : 0.28, 0.39);
      b.v.set(
        Math.random() * 13 - 6.5,
        4 + Math.random() * 8,
        Math.random() * 13 - 6.5,
      );
      particles.setColorAt(index, new T.Color(i % 3 ? palette[kind] : white));
    }
    particles.instanceColor!.needsUpdate = true;
  }
  function burst(time: number) {
    if (time < ready) return;
    const { x, z } = body.translation();
    blast(x, z, 6.3, time);
    pulse(x, z, 6.3, gold);
    pop(x, 2.7, z, "SLAM!", "#22f4d7");
    react("laugh");
    say(
      "tease",
      ["Work from home it is!", "Clean desk policy!", "IT will fix it."],
      1,
    );
    ready = time + 5;
    record("power", { name: "Desk Slam" });
  }
  function step(time: number, dt: number, x: number, z: number) {
    const v = body.linvel(),
      k = 15 / Math.max(1, Math.hypot(x, z));
    const vx = T.MathUtils.lerp(v.x, x * k, 0.125),
      vz = T.MathUtils.lerp(v.z, z * k, 0.125);
    body.setLinvel({ x: vx, y: 0, z: vz }, true);
    if (x || z) heading = Math.atan2(-x, -z);
    const angle = heading - m.rotation.y;
    m.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * 0.19;
    for (let i = trail.length - 1; i > 0; i--)
      trail[i].position.copy(trail[i - 1].position);
    const pos = body.translation();
    trail[0].position.set(pos.x, 0.09, pos.z);
    world.step();
    paper.update(dt);
    // Collect contacts before changing any collider in Rapier.
    const contacts: Target[] = [];
    world.intersectionPairsWith(bumper, (col) => {
      const t = targets.get(col.handle);
      if (t) contacts.push(t);
    });
    for (const t of contacts) smash(t, time, t.due < Infinity);
    for (const t of targets.values())
      if (t.group.visible && time >= t.due) smash(t, time, true);
    if (!remaining) {
      score += 2000;
      wave++;
      caption = "Floor cleared! +2000";
      until = time + 1.5;
      restore();
    }
    if (time > expires) combo = 0;
    impact = Math.max(0, impact - dt);
    for (const r of rings) r.age += dt;
    for (const b of bits)
      if (b.life > 0) {
        b.life -= dt;
        b.v.y -= 28 * dt;
        b.node.position.addScaledVector(b.v, dt);
        if (b.node.position.y < 0.15) {
          b.node.position.y = 0.15;
          b.v.y *= -0.35;
        }
        b.node.rotation.x += dt * 9;
        b.node.rotation.z += dt * 6;
      }
  }
  function drawMap(x: number, z: number) {
    ctx.clearRect(0, 0, 180, 180);
    ctx.fillStyle = "#384d6e";
    for (const i of [2, 101])
      for (const j of [2, 101]) ctx.fillRect(i, j, 77, 77);
    for (const t of targets.values()) {
      if (!t.group.visible || t.group.position.y > 0) continue;
      const printer = t.kind === "printer",
        width = printer ? 12 : 7;
      ctx.fillStyle = printer ? "#ff406e" : "#99ebff";
      ctx.fillRect(
        90 + t.group.position.x * 5 - width / 2,
        90 + t.group.position.z * 5 - width / 2,
        width,
        width,
      );
    }
    ctx.fillStyle = "#ffda19";
    ctx.strokeStyle = "#11192e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(90 + x * 5, 90 + z * 5, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  function render(renderer: T.WebGLRenderer, time: number, shake: boolean) {
    const p = body.translation();
    m.position.set(p.x, 0, p.z);
    const velocity = body.linvel();
    animate(
      time,
      Math.hypot(velocity.x, velocity.z) / 15,
      0,
      false,
      impact / 0.38,
      velocity.x * 0.012,
    );
    shadow.position.set(p.x, 0.1, p.z);
    halo.visible = time >= ready;
    let count = 0;
    bits.forEach((b, i) => {
      if (b.life > 0) {
        b.node.updateMatrix();
        count = i + 1;
      } else b.node.matrix.makeScale(0, 0, 0);
      particles.setMatrixAt(i, b.node.matrix);
    });
    particles.count = count;
    particles.instanceMatrix.needsUpdate = true;
    for (const r of rings) {
      r.mesh.visible = r.age < 0.48;
      r.mesh.material.opacity = 1 - r.age / 0.48;
      r.mesh.scale.setScalar(r.size * Math.min(1, r.age / 0.32));
    }
    const aspect = innerWidth / innerHeight,
      zoom = aspect < 1 ? Math.min(1.52, 1 / aspect) : 1;
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const dx = shake ? impact * (Math.random() - 0.5) : 0;
    const limitX = aspect < 1 ? 16 : 12;
    const focusX = T.MathUtils.clamp(p.x, -limitX, limitX);
    const focusZ = T.MathUtils.clamp(p.z, -12, 14);
    camera.position.set(focusX + dx, 16 * zoom, focusZ + 12 * zoom);
    camera.lookAt(focusX, 0, focusZ - 1);
    drawMap(p.x, p.z);

    renderer.render(scene, camera);
    drawComics(camera);
    return {
      score,
      hits,
      peak,
      wave,
      combo,
      multiplier: comboMultiplier(),
      caption: time < until ? caption : "",
      cooldown: Math.max(0, ready - time),
      window: Math.max(0, (expires - time) / 2.4),
    };
  }
  return {
    reset,
    step,
    burst,
    render,
    result: () => ({ score, hits, peak, wave }),
  };
}
