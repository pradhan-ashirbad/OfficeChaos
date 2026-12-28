import * as T from "three";
import R from "@dimforge/rapier3d-compat";
const cube = new T.BoxGeometry(),
  dark = 0x14243f,
  white = 0xf6f9ff,
  cyan = 0x21e4fa,
  gold = 0xffbd16;
const materials = new Map<number, T.Material>();
function box(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color }));
  const m = new T.Mesh(cube, materials.get(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
function label(
  parent: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  width: number,
  color = "#12254b",
) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 768, 128);
  ctx.fillStyle = "white";
  ctx.font = "bold 76px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 92, 720);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(width, width / 6),
    new T.MeshBasicMaterial({ map: tex }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export const colors = [0xff6424, 0x945aff, 0x13d8a4, 0xff3979];
export const finish = 380;
export const powers = ["Chai Boost", "Quick Call", "Out of Office"];
export function office() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.08, 105);
  scene.background = new T.Color(0x96dafa);
  scene.fog = new T.Fog(0xb9e0ff, 32, 95);
  scene.add(new T.HemisphereLight(0xfffaff, 0xbad3ff, 1.85));
  const sun = new T.DirectionalLight(0xffedd0, 2.1);
  sun.position.set(7, 13, 5);
  scene.add(sun);
  const world = new R.World({ x: 0, y: -24, z: 0 });
  function body(
    x: number,
    y: number,
    s: number,
    w: number,
    h: number,
    d: number,
    type = "fixed",
  ) {
    const desc =
      type === "fixed"
        ? R.RigidBodyDesc.fixed()
        : type === "gate"
          ? R.RigidBodyDesc.kinematicPositionBased()
          : R.RigidBodyDesc.dynamic();
    const b = world.createRigidBody(
      desc.setTranslation(x, y, -s).setLinearDamping(0.65).setAngularDamping(1),
    );
    const col = world.createCollider(
      (type === "driver"
        ? R.ColliderDesc.cylinder(h / 2, w / 2)
        : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      )
        .setFriction(type === "driver" ? 0 : 0.45)
        .setRestitution(0.18)
        .setDensity(type === "driver" ? 8 : 0.35),
      b,
    );
    return { b, col };
  }
  const fixed = new T.Group();
  const tile = (
    ...args: Parameters<typeof box> extends [any, ...infer A] ? A : never
  ) => box(fixed, ...args);
  body(0, -0.5, 195, 40, 1, 450);
  for (const side of [-1, 1]) body(side * 8.5, 3, 195, 1, 8, 450);
  body(0, 2, -6, 18, 5, 1);
  const zones: { s: number; x: number; name: string }[] = [];
  const obstacles: { s: number; x: number; w: number }[] = [];
  const props: {
    b: R.RigidBody;
    m: T.Group;
    start: T.Vector3;
    kind: string;
  }[] = [];
  const gates: { b: R.RigidBody; m: T.Group; side: number }[] = [];
  const pickups: { m: T.Group; s: number; x: number; id: number }[] = [];
  function seat(g: T.Group, c: number) {
    for (let j = 0; j < 5; j++) {
      const arm = new T.Group();
      arm.rotation.y = j * 1.257;
      g.add(arm);
      box(arm, dark, 0, 0.25, 0.34, 0.14, 0.12, 0.77);
      box(arm, 0x080e21, 0, 0.13, 0.68, 0.2, 0.25, 0.19);
    }
    box(g, dark, 0, 0.5, 0, 0.23, 0.56, 0.23);
    box(g, c, 0, 0.82, 0, 1.33, 0.24, 1.28);
    box(g, dark, 0, 1.46, 0.51, 1.32, 1.25, 0.25).rotation.x = 0.12;
    box(g, c, 0, 1.52, 0.65, 1.12, 0.89, 0.08).rotation.x = 0.12;
    for (const side of [-1, 1])
      box(g, dark, side * 0.72, 1.2, 0, 0.16, 0.18, 0.88);
  }
  function desk(x: number, s: number) {
    tile(0xffca82, x, 1, -s, 3, 0.16, 1.55);
    for (const a of [-1, 1]) tile(white, x + a * 1.28, 0.5, -s, 0.16, 1, 0.99);
    tile(dark, x, 1.55, -s, 1.45, 0.91, 0.16);
    tile(0x2360a8, x, 1.58, -s + 0.09, 1.3, 0.72, 0.03);
    tile(dark, x, 1.12, -s + 0.52, 1, 0.07, 0.34);
    tile(gold, x + 1, 1.24, -s + 0.3, 0.43, 0.32, 0.43);
    tile(0x288cab, x, 1, -s - 0.83, 3.2, 2, 0.15);
  }
  for (let s = -12; s < 408; s += 4) {
    tile(s % 8 ? 0x93b3ce : 0xa5c2d6, 0, -0.06, -s, 32, 0.12, 4);
    tile(0x536587, 0, 7, -s, 31, 0.2, 4);
    for (const a of [-1, 1]) {
      tile(white, a * 4, 6.85, -s, 0.48, 0.1, 3);
      tile(gold, a * 7.7, 0.012, -s, 0.14, 0.02, 3.6);
      tile(0x547599, a * 8.15, 0.33, -s, 0.3, 0.66, 4);
      tile(white, a * 14, 3, -s, 0.3, 7, 0.26);
      tile(0x74b6dc, a * 17, 0, -s, 4, 3 + 2 * Math.cos(s), 3.9);
      if (s % 8 !== 0) continue;
      const x = a * 10;
      if (s >= 320) {
        // Painted parking bays and compact cars
        tile(white, a * 11, 0.02, -s, 6, 0.04, 0.12);
        tile(s % 16 ? 0xdd4433 : 0x2373be, x, 1, -s - 3, 3, 1.25, 5);
        tile(dark, x, 1.93, -s - 3, 2.8, 0.75, 3);
        for (const side of [-1, 1])
          tile(gold, x + side, 0.95, -s - 0.45, 0.6, 0.34, 0.12);
      } else if (s >= 64 && s < 106) {
        tile(0xd77726, x, 1, -s, 3, 2, 2);
        tile(white, x, 2.05, -s, 3.3, 0.12, 2.2);
        tile(dark, x, 2.7, -s, 1.3, 1.3, 1);
        tile(0xcd5722, x, 2.8, -s + 0.52, 1.1, 0.8, 0.05);
        for (let k = -1; k <= 1; k++)
          tile(white, x + k * 0.52, 2.26, -s + 0.78, 0.29, 0.32, 0.3);
      } else if (s >= 106 && s < 144) {
        tile(0x5d382c, x, 1, -s, 2.6, 0.22, 6);
        for (let j = -1; j <= 1; j++)
          for (const side of [-1, 1])
            tile(0x314786, x + side * 1.48, 1, -s + j * 1.8, 0.45, 1.6, 1.1);
      } else if (s >= 230 && s < 267) {
        tile(0x117d93, x, 1, -s, 4, 2, 3);
        tile(white, x, 2, -s, 4.2, 0.16, 3.2);
        tile(dark, a * 7.95, 1.35, -s, 0.5, 2.7, 0.5);
        tile(0x22ff88, a * 7.95, 2.4, -s + 0.27, 0.35, 0.35, 0.08);
      } else if (s < 300) {
        if (s >= 144 && s < 208) {
          tile(dark, a * 10, 2, -s, 3, 4, 3);
          for (let j = 0; j < 9; j++)
            tile(cyan, a * 10, 0.4 + j * 0.39, -s + 1.52, 2.6, 0.09, 0.08);
        } else {
          desk(a * 10, s);
          desk(a * 10, s + 3);
        }
      }
      if (s >= 304) tile(0x365476, a * 10, 3, -s, 1, 6, 1);
    }
    tile(white, 0, 0.01, -s, 0.13, 0.018, 1.8);
  }
  for (let j = 0; j < 11; j++)
    tile(0x527791, -11, j * 0.36, -277 - j * 0.6, 4, 0.36, 0.6);
  for (const a of [-1, 1]) {
    const x = a * 6;
    tile(dark, x, 1, -214, 1.3, 2, 0.7);
    tile(0xab6235, x, 2.55, -214, 1, 1, 0.9);
    tile(0x28162a, x, 3.04, -214, 1.17, 0.34, 1);
    tile(0xe33216, x, 1.6, -213.6, 0.2, 0.8, 0.1);
    for (const d of [-1, 1])
      tile(dark, x + d * 0.24, 2.64, -213.53, 0.31, 0.16, 0.12);
    label(scene, "QUICK SYNC?", x, 3.72, -214, 3.3, "#cc311c");
    zones.push({ x, s: 214, name: "Manager sync" });
    tile(0xff6754, x, 0.035, -214, 4, 0.03, 6);
  }
  const names = [
    "NIMBU TECH   /   START",
    "CUBICLES",
    "CHAI BREAK",
    "CONFERENCE  04",
    "SERVER ROOM",
    "MANAGER CABINS",
    "RECEPTION",
    "LIFT LOBBY",
    "PARKING   ↑",
    "EXIT   ↑",
  ];
  names.forEach((name, i) => {
    const s = i === 9 ? finish : i * 42;
    tile(i === 9 ? 0x08ab75 : 0x183866, 0, 5.7, -s, 16, 1.6, 0.35);
    label(scene, name, 0, 5.65, -s + 0.19, 8, i === 9 ? "#00885a" : "#173058");
    for (const a of [-1, 1]) {
      tile(i % 2 ? gold : cyan, a * 7.86, 3, -s, 0.32, 6, 0.48);
      label(
        scene,
        ["THINK BIG. LOG OUT.", "CHAI ₹10", "NO FRIDAY DEPLOYS", "STAIRS →"][
          i % 4
        ],
        a * 10,
        3.55,
        -s,
        5,
        "#e34324",
      );
    }
  });
  for (let j = 0; j < 20; j++) {
    const s = 26 + j * 17,
      x = [-4, 2, 5, -2, 0, 4, -5][j % 7];
    if (s > 275 && s < 313) continue;
    if (j % 3 === 0) {
      desk(x, s);
      body(x, 1, s, 3.2, 2, 1.78);
      obstacles.push({ x, s, w: 1.6 });
    }
    const kind = ["box", "chair", "bin"][j % 3],
      px = j % 3 ? x : -x + 1;
    const m = new T.Group();
    scene.add(m);
    const { b } = body(px, 0.8, s + 4, 1.4, 1.5, 1.4, "prop");
    if (kind === "chair") {
      const g = new T.Group();
      g.position.y = -0.74;
      m.add(g);
      seat(g, 0xf74550);
    } else {
      box(m, kind === "box" ? 0xc07936 : 0x009879, 0, 0, 0, 1.4, 1.5, 1.4);
      box(m, kind === "box" ? 0xffcc80 : dark, 0, 0.49, 0, 1.45, 0.21, 1.45);
    }
    props.push({ b, m, start: new T.Vector3(px, 0.8, -s - 4), kind });
    if (kind === "box") b.setEnabled(false);
    if (j % 2) {
      const zx = x > 0 ? -3 : 3,
        name = j % 4 === 1 ? "Wet floor" : "Quick sync";
      zones.push({ s: s + 8, x: zx, name });
      tile(
        name === "Wet floor" ? cyan : 0xff6754,
        zx,
        0.03,
        -s - 8,
        6,
        0.035,
        6,
      );
      label(scene, name.toUpperCase(), zx, 0.06, -s - 8, 5).rotation.x =
        -Math.PI / 2;
    }
  }
  for (const side of [-1, 1]) {
    const m = new T.Group();
    scene.add(m);
    box(m, 0x557294, 0, 0, 0, 8, 6, 0.55);
    box(m, gold, -side * 3.84, 0, 0, 0.3, 6, 0.6);
    label(m, "LIFT   01", 0, 0, 0.3, 4);
    gates.push({ side, m, b: body(side * 12, 3, 294, 8, 6, 0.6, "gate").b });
  }
  for (let i = 0; i < 16; i++)
    for (const x of [-5, 0, 5]) {
      const s = 12 + i * 22,
        id = (i + x + 6) % 3,
        m = new T.Group();
      scene.add(m);
      box(m, [gold, 0xeb37aa, 0x00bee7][id], 0, 0, 0, 1.38, 1.38, 1.38);
      label(m, ["CHAI", "CALL", "OOO"][id], 0, 0, 0.7, 1.35);
      m.position.set(x, 1, -s);
      pickups.push({ m, x, s, id });
    }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 2; j++)
      tile((i + j) % 2 ? white : dark, i - 7.5, 0.022, -finish + j, 1, 0.03, 1);
  // Batch the stationary architecture by material.
  for (const material of materials.values()) {
    const parts = fixed.children.filter(
      (c) => (c as T.Mesh).material === material,
    );
    if (!parts.length) continue;
    const batch = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach((p, i) => {
      p.updateMatrix();
      batch.setMatrixAt(i, p.matrix);
    });
    scene.add(batch);
  }
  const racers = colors.map((c, i) => {
    const m = new T.Group();
    scene.add(m);
    seat(m, c);
    const skin = [0xa45a37, 0x82402a, 0xc67a4d, 0x994f34][i];
    box(m, white, 0, 1.61, -0.09, 1.08, 1.35, 0.78);
    box(m, skin, 0, 2.63, -0.18, 1.07, 1, 0.99);
    box(m, 0x211828, 0, 3, -0.16, 1.21, 0.53, 1.14);
    box(m, 0x211828, 0, 2.72, 0.24, 1.12, 0.54, 0.4);
    box(m, 0x211828, 0.21, 3.29, -0.4, 0.96, 0.32, 0.74).rotation.z = 0.2;
    for (const a of [-1, 1]) {
      box(m, skin, a * 0.56, 2.59, -0.18, 0.19, 0.32, 0.32);
      box(m, white, a * 0.67, 1.89, -0.25, 0.37, 0.55, 0.51);
      box(m, skin, a * 0.68, 1.56, -0.48, 0.32, 0.32, 0.76);
      box(m, dark, a * 0.32, 1, -0.78, 0.51, 0.45, 1);
      box(m, dark, a * 0.32, 0.69, -1.27, 0.54, 0.57, 0.65);
    }
    label(m, ["YOU", "NEHA", "RAJ", "DEV"][i], 0, 1.55, 0.79, 1);
    const halo = new T.Mesh(
      new T.TorusGeometry(1.23, 0.09, 6, 24),
      new T.MeshBasicMaterial({ color: gold }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.35;
    m.add(halo);
    const shadow = new T.Mesh(
      new T.CircleGeometry(1.12, 16),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.28,
        color: dark,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    const x = [0, -4, 4, 6][i],
      { b, col } = body(x, 0.85, 0, 1.66, 1.7, 1.66, "driver");
    b.lockRotations(true, true);
    return {
      m,
      b,
      col,
      x,
      halo,
      shadow,
      name: ["You", "Neha", "Raj", "Dev"][i],
      item: -1,
      boost: 0,
      slow: 0,
      ghost: 0,
      stuck: 0,
    };
  });
  return {
    scene,
    camera,
    world,
    racers,
    props,
    zones,
    obstacles,
    pickups,
    gates,
  };
}
