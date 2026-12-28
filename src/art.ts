import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const cube = new T.BoxGeometry(),
  dark = 0x14243f,
  white = 0xf6f9ff,
  cyan = 0x21e4fa,
  gold = 0xffbd16;
export const materials = new Map<number, T.Material>();
export function box(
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
export function label(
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
export function seat(g: T.Group, c: number) {
  for (let j = 0; j < 5; j++) {
    const arm = new T.Group();
    arm.rotation.y = j * 1.257;
    g.add(arm);
    box(arm, dark, 0, 0.25, 0.34, 0.14, 0.12, 0.77);
    box(arm, 0x080e21, 0, 0.13, 0.68, 0.2, 0.25, 0.19);
  }
  box(g, dark, 0, 0.5, 0, 0.23, 0.56, 0.23);
  soft(g, c, 0, 0.82, 0, 1.33, 0.24, 1.28);
  soft(g, dark, 0, 1.46, 0.51, 1.32, 1.25, 0.25).rotation.x = 0.12;
  soft(g, c, 0, 1.52, 0.65, 1.12, 0.89, 0.08).rotation.x = 0.12;
  for (const side of [-1, 1])
    box(g, dark, side * 0.72, 1.2, 0, 0.16, 0.18, 0.88);
}

const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.17);
function soft(...args: Parameters<typeof box>) {
  const m = box(...args);
  m.geometry = rounded;
  return m;
}
export function rider(scene: T.Scene, i: number) {
  const c = colors[i];
  const m = new T.Group();
  scene.add(m);
  seat(m, c);
  const skin = [0xa45a37, 0x82402a, 0xc67a4d, 0x994f34][i];
  soft(m, i ? c : white, 0, 1.61, -0.09, 1.08, 1.35, 0.78);
  soft(m, skin, 0, 2.63, -0.18, 1.07, 1, 0.99);
  soft(m, 0x211828, 0, 3, -0.16, 1.21, 0.53, 1.14);
  soft(m, 0x211828, 0, 2.72, 0.24, 1.12, 0.54, 0.4);
  soft(m, 0x211828, 0.21, 3.29, -0.4, 0.96, 0.32, 0.74).rotation.z = 0.2;
  const hair = 0x211828;
  if (i === 1) {
    soft(m, hair, 0, 3.4, 0.48, 0.78, 0.82, 0.8).rotation.z = 0.4;
    soft(m, c, 0, 3.16, 0.4, 0.78, 0.15, 0.7);
    soft(m, hair, 0, 2.62, 0.48, 1.15, 0.75, 0.44);
  } else if (i === 2) {
    soft(m, dark, 0, 3.32, -0.2, 1.46, 0.19, 0.32);
    for (const side of [-1, 1]) {
      soft(m, dark, side * 0.68, 3, -0.2, 0.18, 0.8, 0.31);
      soft(m, c, side * 0.7, 2.66, -0.2, 0.35, 0.64, 0.58);
    }
  } else if (i === 3) {
    soft(m, c, 0, 3.35, -0.21, 1.41, 0.55, 1.36);
    soft(m, c, 0, 3.14, 0.49, 1.39, 0.16, 0.95);
  } else {
    for (let j = 0; j < 3; j++)
      soft(
        m,
        hair,
        j * 0.32 - 0.39,
        3.32 + j * 0.08,
        -0.07,
        0.46,
        0.47,
        0.85,
      ).rotation.z = -0.45;
    soft(m, c, 0, 2.22, 0.19, 1.08, 0.13, 0.24);
  }
  // Faces are visible when the player turns in the arena.
  soft(m, 0x502124, 0, 2.38, -0.68, 0.36, 0.13, 0.06);
  box(m, white, 0, 2.415, -0.72, 0.29, 0.045, 0.03);
  box(m, c, 0, 1.81, -0.51, 0.2, 0.79, 0.09);
  for (const a of [-1, 1]) {
    soft(m, dark, a * 0.28, 2.74, -0.68, 0.47, 0.36, 0.12);
    soft(m, 0x8be5ff, a * 0.28, 2.76, -0.75, 0.31, 0.19, 0.04);
    box(m, dark, a * 0.55, 2.81, -0.41, 0.06, 0.08, 0.54);
    box(m, white, a * 0.32, 0.44, -1.27, 0.55, 0.1, 0.69);
    box(m, white, a * 0.46, 1.5, 0.735, 0.065, 0.75, 0.04);
    soft(m, c, a * 0.72, 1.24, 0.12, 0.19, 0.15, 0.72);

    soft(m, skin, a * 0.56, 2.59, -0.18, 0.19, 0.32, 0.32);
    soft(m, i ? c : white, a * 0.67, 1.89, -0.25, 0.37, 0.55, 0.51);
    soft(m, skin, a * 0.68, 1.56, -0.48, 0.32, 0.32, 0.76);
    box(m, dark, a * 0.32, 1, -0.78, 0.51, 0.45, 1);
    box(m, dark, a * 0.32, 0.69, -1.27, 0.54, 0.57, 0.65);
  }
  label(m, ["YOU", "NEHA", "RAJ", "DEV"][i], 0, 1.55, 0.79, 1).scale.y = 2.2;
  for (const sign of [-1, 1])
    box(m, 0xffda24, sign * 0.18, 1.19, 0.79, 0.42, 0.08, 0.055).rotation.z =
      sign * 0.34;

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

  return { m, shadow, halo };
}
const badges: T.SpriteMaterial[] = [];
export function pickupBadge(id: number) {
  if (!badges[id]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const color = ["#ffca12", "#ff409b", "#24ebff"][id];
    ctx.fillStyle = color;
    ctx.strokeStyle = "#0d1733";
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.lineWidth = 14;
    ctx.beginPath();
    if (id === 0) ctx.arc(128, 128, 104, 0, 2 * Math.PI);
    if (id === 1) ctx.roundRect(31, 31, 194, 194, 39);
    if (id === 2) {
      ctx.moveTo(128, 17);
      ctx.lineTo(232, 55);
      ctx.quadraticCurveTo(230, 179, 128, 239);
      ctx.quadraticCurveTo(26, 179, 24, 55);
      ctx.closePath();
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle = "#0c193b";
    if (id === 0) {
      ctx.lineWidth = 12;
      ctx.stroke(
        new Path2D(
          "M170 116 C224 101 211 164 167 156 M105 91 C119 77 94 73 108 59 M138 91 C152 77 127 73 141 59 M77 193 H171",
        ),
      );
      ctx.fill(
        new Path2D(
          "M67 105 H179 L167 165 Q165 177 148 177 H98 Q79 177 77 165 Z",
        ),
      );
    } else if (id === 1) {
      ctx.fill(
        new Path2D(
          "M67 70 L95 58 L118 102 L99 122 Q111 145 138 155 L157 136 L199 158 L188 190 Q175 207 143 194 Q79 172 59 102 Q55 84 67 70",
        ),
      );
      ctx.lineWidth = 12;
      ctx.stroke(new Path2D("M137 91 Q164 94 166 120 M138 63 Q190 68 195 120"));
    } else {
      ctx.lineWidth = 19;
      ctx.stroke(new Path2D("M78 119 L116 156 L179 88"));
    }
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    badges[id] = new T.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
  }
  const sprite = new T.Sprite(badges[id]);
  sprite.scale.setScalar(2.35);
  return sprite;
}
