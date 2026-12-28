import * as T from "three";
import { paperwork } from "./paper";
import { lighting, raceFloor, plant } from "./stage";
import { bake, drum, soft } from "./art";
import R from "@dimforge/rapier3d-compat";
import {
  box,
  cube,
  dark,
  white,
  cyan,
  gold,
  materials,
  label,
  colors,
  seat,
  rider,
  pickupBadge,
} from "./art";
export const finish = 380;
export const powers = ["Chai Boost", "Quick Call", "Out of Office"];
export function office() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.08, 105);
  scene.background = new T.Color(0x96dafa);
  scene.fog = new T.Fog(0xb9e0ff, 32, 95);
  const follow = lighting(scene, 18);
  const windowLight = raceFloor();
  const fern = plant();
  const paper = paperwork(scene);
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
  function desk(x: number, s: number) {
    tile(0xffca82, x, 1, -s, 3, 0.16, 1.55);
    for (const a of [-1, 1]) tile(white, x + a * 1.28, 0.5, -s, 0.16, 1, 0.99);
    tile(dark, x, 1.55, -s, 1.45, 0.91, 0.16);
    tile(0x172953, x, 1.58, -s + 0.09, 1.3, 0.72, 0.03);
    for (let k = 0; k < 4; k++)
      tile(
        k % 2 ? cyan : 0x7dffac,
        x - 0.28 + 0.06 * k,
        1.79 - k * 0.135,
        -s + 0.118,
        0.48 + k * 0.07,
        0.052,
        0.02,
      );
    if (Math.abs(x) < 8) {
      tile(0x1f2842, x, 0.7, -s + 0.76, 3, 0.46, 0.06);
      for (let j = -3; j <= 3; j++)
        tile(gold, x + j * 0.4, 0.7, -s + 0.81, 0.2, 0.47, 0.03).rotation.z =
          -0.41;
    }
    tile(dark, x, 1.12, -s + 0.52, 1, 0.07, 0.34);
    // Lunch tiffins and stationery
    tile(gold, x + 1, 1.24, -s + 0.3, 0.45, 0.32, 0.43);
    tile(0xe15f21, x + 1, 1.4, -s + 0.3, 0.5, 0.076, 0.47);
    tile(white, x - 0.99, 1.13, -s + 0.26, 0.6, 0.049, 0.72).rotation.y = 0.19;
    tile(0x146198, x - 1, 1.18, -s + 0.26, 0.06, 0.05, 0.63).rotation.y = 0.39;
    tile(0x152840, x, 1.08, -s + 0.06, 1.15, 0.13, 0.46);
    tile(0x288cab, x, 1, -s - 0.83, 3.2, 2, 0.15);
  }
  // Distinct floor, trim and ceiling colours lead into each department.
  for (let s = -12; s < 408; s += 4) {
    const section =
      s < 64
        ? 0
        : s < 106
          ? 1
          : s < 144
            ? 2
            : s < 208
              ? 3
              : s < 230
                ? 4
                : s < 267
                  ? 5
                  : s < 320
                    ? 6
                    : 7;
    const trim = [
      0x16cbfa, 0xff852c, 0x9768ff, 0x20ffd4, 0xff4d61, 0x00bc96, 0xffb92c,
      0x8aff1c,
    ][section];
    const floor = [
      0x7395bc, 0xe1a367, 0x827eae, 0x364169, 0xad7775, 0x64adbc, 0x7f8da9,
      0x485569,
    ][section];
    tile(floor, 0, -0.07, -s, 32, 0.12, 4);
    if (s % 8 === 0) {
      const path = new T.Mesh(
        new T.PlaneGeometry(16, 8),
        new T.MeshStandardMaterial({
          map: windowLight,
          color: new T.Color(floor).lerp(new T.Color(0xffffff), 0.47),
          roughness: 0.46,
        }),
      );
      path.receiveShadow = true;
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0, -s - 2);
      scene.add(path);
    }
    tile(s % 8 ? 0x263955 : 0x324869, 0, 7, -s, 31, 0.2, 4);
    tile(0x192a46, 0, 6.87, -s + 1.99, 27, 0.08, 0.15);
    for (let k = -3; k <= 3; k++)
      tile(0x192a46, k * 3, 6.86, -s, 0.074, 0.08, 4);
    tile(0x435779, 0, -0.012, -s, 30, 0.02, 0.04);
    for (const a of [-1, 1]) {
      tile(0x15273e, a * 4, 6.77, -s, 0.698, 0.24, 3.21);
      tile(white, a * 4, 6.62, -s, 0.48, 0.1, 3);
      tile(0x283553, a * 8, 6.69, -s, 0.84, 0.44, 4);
      tile(trim, a * 7.53, 0.012, -s, 0.5, 0.02, 3.96);
      tile(trim, a * 8.1, 0.73, -s, 0.31, 0.16, 4);
      tile(trim, a * 8, 6.44, -s, 0.4, 0.42, 4);
      tile(0x162e4d, a * 14, 4.6, -s, 0.2, 0.17, 4);
      tile(0x162e4d, a * 14, 1.7, -s, 0.2, 0.17, 4);
      if (s % 8 === 0) {
        tile(0x224165, a * 12, 3.48, -s, 0.6, 7, 0.6);
        tile(trim, a * 12, 4, -s, 0.64, 0.66, 0.65);
        for (const sign of [-1, 1])
          tile(
            white,
            a * 6 + sign * 0.34,
            0.026,
            -s,
            0.15,
            0.036,
            1.1,
          ).rotation.y = sign * 0.74;
      }
      tile(0x547599, a * 8.15, 0.33, -s, 0.3, 0.66, 4);
      tile(white, a * 14, 3, -s, 0.3, 7, 0.26);
      const height = 4 + Math.cos(s) * 2.2;
      tile(0x629dcc, a * 19, height / 2, -s, 5, height, 3.92);
      for (let j = 1; j < height; j++)
        tile(0xa3e1ff, a * 16.48, j, -s, 0.05, 0.44, 3.56);
      if (s % 16 === 0) {
        const pot = fern.clone();
        pot.position.set(a * 8.58, 0, -s + 2);
        scene.add(pot);
      }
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
  // The grid camera looks back at the lift lobby while the riders wave.
  tile(0x22366d, 0, 3, 18, 28, 8, 0.3);
  tile(0x7395bc, 0, -0.07, 16, 31, 0.12, 4);
  for (const x of [-10, -4.5, 4.5, 10]) {
    tile(dark, x, 2.6, 17.72, 4.6, 5.4, 0.4);
    for (const sign of [-1, 1]) {
      tile(0x708fc4, x + sign * 1.02, 2.51, 17.48, 2, 4.9, 0.11);
      tile(gold, x + sign * 0.37, 5.36, 17.43, 0.51, 0.09, 0.08).rotation.z =
        sign * 0.28;
    }
    const fernAtLift = fern.clone();
    fernAtLift.position.set(x - Math.sign(x) * 2.47, 0, 16.8);
    scene.add(fernAtLift);
  }
  for (let i = -7; i <= 7; i++)
    tile(0xff9355, i * 0.268, 3.11, 17.67, 0.15, 6.24, 0.43);
  for (const x of [-5.6, 5.6]) {
    const sign = label(
      scene,
      "NO FRIDAY DEPLOYS",
      x,
      4.35,
      17.31,
      4.8,
      "#dd3046",
    );
    sign.rotation.y = Math.PI;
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
    const s = [-12, 36, 64, 106, 144, 208, 230, 288, 320, finish][i];
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++)
        for (const sign of [-1, 1])
          tile(
            gold,
            side * (5.1 + j * 0.85),
            5.7 + sign * 0.203,
            -s + 0.2,
            0.23,
            0.61,
            0.07,
          ).rotation.z = -side * sign * 0.71;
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
      seat(g, 0xf74550);
      const chair = bake(g);
      chair.position.y = -0.74;
      m.add(chair);
    } else {
      if (kind === "box") {
        soft(m, 0xc87825, 0, 0, 0, 1.4, 1.5, 1.4);
        box(m, 0xffcf7c, 0, 0, 0, 0.32, 1.53, 1.43);
        box(m, white, 0.28, 0.2, 0.728, 0.59, 0.39, 0.01);
        for (let k = 0; k < 6; k++)
          box(m, dark, 0.11 + k * 0.063, 0.24, 0.741, 0.04, 0.19, 0.01);
      } else {
        drum(m, 0x008976, 0, 0, 0, 1.39, 1.5, 1.39);
        drum(m, dark, 0, 0.65, 0, 1.48, 0.17, 1.48);
        drum(m, dark, 0, 0.748, 0, 1.22, 0.052, 1.22);
        for (let j = 0; j < 12; j++)
          box(
            m,
            0x00bc9d,
            Math.sin(j * 0.524) * 0.69,
            -0.03,
            Math.cos(j * 0.524) * 0.69,
            0.058,
            1,
            0.058,
          );
      }
    }
    m.traverse((o) => (o.castShadow = true));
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
      for (let k = 0; k < 10; k++)
        tile(
          k % 2 ? dark : gold,
          zx - 2.7 + k * 0.6,
          0.054,
          -s - 5.18,
          0.59,
          0.04,
          0.35,
        );
      label(
        scene,
        name === "Wet floor" ? "!  SLIPPERY  !" : "!  MEETING  !",
        zx,
        0.58,
        -s - 10.65,
        4.7,
        name === "Wet floor" ? "#00689a" : "#bb2130",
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
  const glowPad = new T.RingGeometry(0.92, 1.055, 28);
  const glows = [gold, 0xff258f, cyan].map(
    (color) =>
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }),
  );
  for (let i = 0; i < 16; i++)
    for (const x of [-5, 0, 5]) {
      const s = 12 + i * 22,
        id = (i + x + 6) % 3,
        m = new T.Group();
      scene.add(m);
      const badge = pickupBadge(id);
      const pad = new T.Mesh(glowPad, glows[id]);
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = -0.909;
      m.add(badge, pad);
      m.position.set(x, 1, -s);
      pickups.push({ m, x, s, id });
    }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 2; j++)
      tile((i + j) % 2 ? white : dark, i - 7.5, 0.022, -finish + j, 1, 0.03, 1);
  // Colourful triangular office party bunting above the open track.
  const flags = new T.Group();
  const pennant = new T.ConeGeometry(0.5, 1, 3);
  for (const s of [8, 60, 112, 210, 320, 374]) {
    for (let j = 0; j < 19; j++) {
      const x = (j - 9) * 0.85;
      const flag = box(
        flags,
        [0xff4367, 0x25dfeb, 0xffbd16, 0x8352fa][j % 4],
        x,
        5.89 + 0.012 * x * x,
        -s,
        0.82,
        1,
        0.05,
      );
      flag.geometry = pennant;
      box(
        flags,
        dark,
        x,
        6.38 + 0.012 * x * x,
        -s,
        0.9,
        0.038,
        0.042,
      ).rotation.z = 0.024 * x;
      flag.rotation.z = Math.PI + Math.sin(x) * 0.08;
    }
  }
  scene.add(bake(flags));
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
    batch.castShadow = ![
      0x263955,
      0x324869,
      0x192a46,
      0x15273e,
      0x283553,
      white,
    ].includes((material as T.MeshStandardMaterial).color.getHex());
    batch.receiveShadow = true;
    scene.add(batch);
  }
  const racers = colors.map((_, i) => {
    const { m, shadow, halo, animate } = rider(scene, i);
    const x = [0, -4, 4, 6][i],
      { b, col } = body(x, 0.85, 0, 1.66, 1.7, 1.66, "driver");
    b.lockRotations(true, true);
    return {
      m,
      b,
      col,
      x,
      halo,
      animate,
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
    paper,
    follow,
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
