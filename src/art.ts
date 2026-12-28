import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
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
  const m = new T.Mesh<T.BufferGeometry>(cube, materials.get(color));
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
  ctx.font = width < 2 ? "bold 86px sans-serif" : "87px Anton, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 99, 733);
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
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
});

// Bake each furniture design once, then share it across the floor.
export function bake(group: T.Group) {
  group.updateMatrixWorld();
  const parts: T.BufferGeometry[] = [];
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    const count = g.getAttribute("position").count;
    const tint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) o.material.color.toArray(tint, 3 * i);
    g.setAttribute("color", new T.BufferAttribute(tint, 3));
    parts.push(g);
  });
  const mesh = new T.Mesh(mergeGeometries(parts), paint);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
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

const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.22);
const sphere = new T.SphereGeometry(0.5, 14, 10);
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 14);
export function soft(...args: Parameters<typeof box>) {
  const m = box(...args);
  m.geometry = rounded;
  return m;
}
export function oval(...args: Parameters<typeof box>) {
  const m = box(...args);
  m.geometry = sphere;
  return m;
}
export function drum(...args: Parameters<typeof box>) {
  const m = box(...args);
  m.geometry = cylinder;
  return m;
}
function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function tube(parent: T.Group, c: number, r: number, ...path: number[][]) {
  const line = new T.CatmullRomCurve3(
    path.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  const m = box(parent, c, 0, 0, 0, 1, 1, 1);
  m.geometry = new T.TubeGeometry(line, 16, r, 7, false);
  return m;
}
let blob: T.CanvasTexture;
export function groundShadow(parent: T.Object3D, size: number) {
  if (!blob) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, "#0c083cbd");
    grad.addColorStop(0.48, "#0c112957");
    grad.addColorStop(1, "#10183000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
    blob = new T.CanvasTexture(c);
    blob.colorSpace = T.SRGBColorSpace;
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({
      map: blob,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.045;
  parent.add(shadow);
  return shadow;
}
const ink = 0x11132d,
  hair = 0x20172a;
export const hero = 0,
  manager = 4,
  rival = 5;
export const accents = [...colors, 0xef1656, 0x8836ff];
const skins = [0xec8950, 0xb56442, 0xd59161, 0xca7140, 0xdf8148, 0xd8743b];
function face(i: number) {
  const h = new T.Group(),
    skin = skins[i],
    c = accents[i];
  const eyes = new T.Group(),
    mouth = new T.Group();
  // Round cheeks and a flattened jaw, with hair sculpted over the brow.
  oval(
    h,
    skin,
    0,
    i === manager ? 0.083 : 0,
    0,
    1.5,
    i === manager ? 1.705 : 1.53,
    1.35,
  );
  oval(h, skin, 0, -0.23, 0.04, 1.4, 1, 1.26);
  oval(h, skin, 0, -0.2, 0.69, 0.22, 0.185, 0.2);
  for (const a of [-1, 1]) {
    oval(h, skin, a * 0.715, -0.105, 0, 0.28, 0.39, 0.245);
    oval(h, 0x8b422d, a * 0.765, -0.09, 0.083, 0.13, 0.2, 0.107);
    oval(eyes, white, a * 0.302, 0, 0.6, 0.448, 0.422, 0.174);
    oval(eyes, ink, a * 0.28, -0.008, 0.69, 0.214, 0.295, 0.077);
    oval(eyes, white, a * 0.24, 0.058, 0.726, 0.077, 0.086, 0.023);
    oval(h, hair, a * 0.31, 0.208, 0.651, 0.464, 0.128, 0.111).rotation.z =
      a * (i >= 4 ? 0.4 : 0.19);
    if (i === 0 || i === 4) {
      const lens = box(
        h,
        i === 4 ? 0xffb337 : ink,
        a * 0.307,
        -0.051,
        0.678,
        1,
        1,
        1,
      );
      lens.geometry = new T.TorusGeometry(0.273, 0.042, 7, 28);
      lens.scale.set(1, 0.88, 1);
      box(h, ink, a * 0.597, 0.02, 0.33, 0.063, 0.084, 0.7).rotation.y =
        -a * 0.13;
    }
  }
  if (i === 0 || i === 4) box(h, ink, 0, -0.03, 0.714, 0.155, 0.068, 0.048);
  if (i === manager) {
    // Sweeping moustache halves frame a permanently outraged mouth.
    for (const a of [-1, 1]) {
      tube(
        h,
        hair,
        0.09,
        [a * 0.02, -0.28, 0.726],
        [a * 0.21, -0.29, 0.688],
        [a * 0.39, -0.36, 0.589],
        [a * 0.46, -0.465, 0.47],
      );
      oval(h, hair, a * 0.19, -0.314, 0.688, 0.474, 0.193, 0.189).rotation.z =
        -a * 0.26;
    }
    oval(mouth, ink, 0, 0, 0, 0.53, 0.235, 0.145);
    soft(mouth, white, 0, 0.058, 0.072, 0.392, 0.067, 0.044);
    oval(mouth, 0xfb4766, 0, -0.073, 0.052, 0.26, 0.071, 0.053);
  } else {
    // A curved grin follows the rounded cheeks, with a lip, teeth and tongue.
    oval(mouth, 0x4a0b24, 0, -0.028, 0.019, 0.63, 0.296, 0.15);
    tube(
      mouth,
      0x4a0b24,
      0.046,
      [-0.329, 0.113, -0.014],
      [0, 0.037, 0.081],
      [0.324, 0.127, -0.014],
    );
    tube(
      mouth,
      white,
      0.039,
      [-0.268, 0.09, 0.033],
      [0, 0.033, 0.115],
      [0.274, 0.104, 0.033],
    );
    oval(mouth, 0xff4566, 0, -0.102, 0.084, 0.294, 0.097, 0.064);
  }
  const base = i === rival ? 0x411484 : hair;
  if (i !== manager) oval(h, base, 0, 0.292, -0.137, 1.65, 1.33, 1.4);
  oval(
    h,
    base,
    0,
    i === manager ? -0.12 : 0.037,
    -0.365,
    1.53,
    i === manager ? 0.82 : 1.15,
    0.91,
  );
  for (const a of [-1, 1])
    oval(h, base, a * 0.66, 0.275, 0.165, 0.262, 0.78, 0.524).rotation.z =
      -a * 0.18;
  if (i === 1) {
    oval(h, c, 0, 0.82, -0.4, 0.62, 0.39, 0.63);
    oval(h, base, 0, 1.07, -0.52, 0.79, 0.79, 0.78);
  }
  if (i === 3) {
    oval(h, c, 0, 0.625, 0, 1.74, 0.92, 1.61);
    oval(h, c, 0, 0.435, -0.655, 1.58, 0.167, 1.05);
    drum(h, white, 0, 1.07, 0, 0.145, 0.09, 0.145);
  } else if (i === 4) {
    for (const a of [-1, 1]) {
      oval(h, hair, a * 0.73, 0.318, -0.07, 0.49, 0.63, 0.79).rotation.z =
        -a * 0.59;
      oval(h, hair, a * 0.74, 0.408, -0.19, 0.51, 0.47, 0.68);
      tube(
        h,
        hair,
        0.039,
        [-0.32, 0.86, 0.19],
        [-0.1, 0.93, 0.09],
        [0.19, 0.91, a * 0.076],
      );
    }
    for (const a of [-1, 1])
      oval(h, 0x81748a, a * 0.692, 0.26, 0.203, 0.205, 0.38, 0.26);
  } else {
    for (let j = 0; j < 5; j++) {
      const x = j * 0.289 - 0.58;
      oval(
        h,
        j % 2 ? base : i === 5 ? 0x7321ca : 0x31243f,
        x,
        0.68 + 0.11 * Math.cos(x * 4),
        0.305,
        0.466,
        0.64 + 0.095 * j,
        0.874,
      ).rotation.z = -0.77;
    }
    for (let j = 0; j < 3; j++)
      oval(h, base, 0.53, 0.69, 0.23 - j * 0.31, 0.34, 0.96, 0.57).rotation.z =
        -0.88;
    if (i === 0) {
      tube(
        h,
        hair,
        0.13,
        [-0.67, 0.478, 0.34],
        [-0.39, 0.69, 0.57],
        [0.12, 0.86, 0.52],
        [0.38, 1.13, 0.38],
        [0.306, 1.276, 0.21],
      );
      tube(
        h,
        0x46304d,
        0.047,
        [-0.578, 0.54, 0.454],
        [-0.39, 0.778, 0.66],
        [0.101, 0.924, 0.592],
        [0.255, 1.07, 0.463],
      );
      // Swept locks, visible from behind the chair as well as head-on.
      for (let k = 0; k < 6; k++) {
        const part = oval(
          h,
          k % 2 ? 0x211930 : 0x32213b,
          -0.58 + k * 0.229,
          0.47 + Math.sin(k * 0.52) * 0.19,
          -0.424,
          0.33,
          0.87,
          0.45,
        );
        part.rotation.set(-0.32, 0, -0.75);
      }
      for (let k = 0; k < 5; k++) {
        const x = k * 0.251 - 0.49;
        const lock = oval(
          h,
          0x1e192c,
          x,
          0.06,
          -0.67 + 0.36 * x * x,
          0.328,
          0.55,
          0.3,
        );
        lock.rotation.z = -0.43;
      }
      for (const a of [-1, 1]) {
        oval(h, ink, a * 0.765, -0.126, -0.064, 0.116, 0.269, 0.199);
        oval(h, 0xff682c, a * 0.802, -0.126, -0.064, 0.09, 0.188, 0.148);
      }
    }
  }
  if (i === 2 || i === 5) {
    tube(
      h,
      ink,
      0.085,
      [-0.847, -0.017, 0],
      [-0.84, 0.52, 0],
      [0, 1.25, 0],
      [0.84, 0.52, 0],
      [0.847, -0.017, 0],
    );
    for (const a of [-1, 1]) {
      drum(h, ink, a * 0.84, -0.02, 0, 0.7, 0.28, 0.7).rotation.z = 1.57;
      drum(h, c, a * 0.945, -0.02, 0, 0.585, 0.19, 0.585).rotation.z = 1.57;
      drum(h, cyan, a * 1.05, -0.02, 0, 0.325, 0.02, 0.325).rotation.z = 1.57;
    }
  }
  const model = new T.Group(),
    gaze = bake(eyes),
    grin = bake(mouth);
  gaze.position.y = -0.055;
  grin.position.set(
    0,
    i === manager ? -0.478 : -0.407,
    i === manager ? 0.559 : 0.578,
  );
  model.add(bake(h), gaze, grin);
  return { model, gaze, grin };
}

// Local +Z faces forward. Independent pivots keep feet and hands attached during attacks.
export function person(i: number, seated = false) {
  const m = new T.Group(),
    torso = group(m, 0, 1.13),
    neck = group(torso, 0, 1.67, 0.025);
  const skin = skins[i],
    c = accents[i],
    shirt = i === 4 ? 0x26345a : i === 0 ? white : c;
  const g = new T.Group();
  const head = face(i);
  neck.add(head.model);
  if (i === manager) neck.scale.set(1.12, 1.03, 1.08);
  const belt = 0x21213a;
  soft(g, 0x202f52, 0, 0.015, 0, 0.948, 0.39, 0.675);
  soft(g, shirt, 0, 0.613, 0, 1.055, 1.112, 0.747);
  soft(g, belt, 0, 0.151, 0, 1.026, 0.124, 0.762);
  box(g, gold, 0, 0.149, 0.394, 0.202, 0.093, 0.032);
  drum(g, skin, 0, 1.155, 0, 0.496, 0.36, 0.49);
  for (const a of [-1, 1]) {
    soft(g, white, 0.161 * a, 1.002, 0.347, 0.342, 0.251, 0.103).rotation.z =
      a * 0.54;
    if (i === 4)
      box(g, 0x47527b, a * 0.172, 0.745, 0.395, 0.13, 0.66, 0.053).rotation.z =
        -a * 0.41;
  }
  if (i === 5) oval(g, 0x512598, 0, 1, -0.355, 1.17, 0.592, 0.765);
  else {
    soft(g, c, 0, 0.668, 0.408, 0.153, 0.62, 0.063).rotation.z = 0.15;
    soft(g, c, 0, 0.915, 0.431, 0.175, 0.175, 0.074).rotation.z = 0.79;
  }
  soft(g, dark, -0.31, 0.59, 0.394, 0.239, 0.316, 0.035);
  box(g, white, -0.31, 0.581, 0.417, 0.208, 0.231, 0.011);
  box(g, c, -0.31, 0.66, 0.428, 0.208, 0.06, 0.01);
  const suit = bake(g);
  if (i === manager) suit.scale.set(1.31, 1, 1.24);
  torso.add(suit);
  const arms: T.Group[] = [],
    legs: T.Group[] = [];
  for (const a of [-1, 1]) {
    const shoulder = group(torso, a * (i === manager ? 0.7 : 0.566), 0.919, 0);
    const arm = new T.Group();
    oval(arm, shirt, 0, -0.138, 0, 0.406, 0.59, 0.444);
    drum(arm, i === 4 ? white : shirt, 0, -0.325, 0, 0.431, 0.144, 0.432);
    oval(arm, skin, 0, -0.547, 0.086, 0.325, 0.592, 0.332).rotation.x = -0.41;
    oval(arm, skin, 0, -0.774, 0.238, 0.42, 0.435, 0.472);
    oval(arm, skin, -a * 0.13, -0.717, 0.361, 0.199, 0.251, 0.22);
    shoulder.add(bake(arm));
    arms.push(shoulder);
    const leg = group(m, 0.264 * a, 1.117, 0),
      trouser = new T.Group();
    soft(trouser, 0x233255, 0, -0.324, 0, 0.43, 0.732, 0.52);
    const foot = group(trouser, 0, -0.59, 0);
    soft(foot, 0x1f2849, 0, -0.134, 0, 0.415, 0.548, 0.421);
    soft(foot, ink, 0, -0.359, 0.111, 0.472, 0.345, 0.702);
    soft(foot, i === 4 ? belt : white, 0, -0.488, 0.11, 0.501, 0.123, 0.747);
    box(foot, c, 0, -0.243, 0.321, 0.399, 0.071, 0.103);
    if (seated) {
      leg.rotation.x = -1.42;
      foot.rotation.x = 1.14;
      shoulder.rotation.x = -0.78;
    }
    leg.add(bake(trouser));
    legs.push(leg);
  }
  // Keep a single colour buffer per moving part, and one flash material per character.
  const mat = paint.clone();
  m.traverse((o) => {
    if (o instanceof T.Mesh) o.material = mat;
  });
  function animate(
    t: number,
    pace: number,
    swing: number,
    held: boolean,
    hit: number,
    lean: number,
  ) {
    const run = Math.min(1, pace),
      bob = Math.sin(t * 4 + i);
    const stride = Math.sin(t * 14) * run;
    torso.position.y =
      1.13 + (seated ? 0.021 * bob : 0.067 * Math.abs(stride) + 0.025 * bob);
    torso.rotation.x = run * 0.15 - swing * 0.28 - hit * 0.33;
    torso.rotation.z = lean + hit * 0.32;
    neck.rotation.y = 0.105 * Math.sin(t * 3 + i);
    neck.rotation.x = (seated ? -0.08 : -0.23) + 0.038 * bob + hit * 0.235;
    // Stretch on impact, then settle back to the normal blink and grin.
    const blink = Math.pow(Math.max(0, Math.cos(2.7 * t + 1.4 * i)), 135);
    head.gaze.scale.y = hit > 0 ? 1 + hit * 0.38 : 1 - 0.9 * blink;
    head.grin.scale.y = 0.86 + 0.14 * bob + hit * 0.68 + swing * 0.42;
    head.grin.rotation.z = 0.07 * bob + 0.14 * hit;
    neck.rotation.z = Math.sin(t * 39) * 0.24 * hit - lean * 0.34;
    neck.scale.y = (i === manager ? 1.03 : 1) + hit * 0.22;
    if (!seated) {
      torso.rotation.y = stride * 0.145 + swing * 0.48;
      legs[0].rotation.x = stride * 0.87;
      legs[1].rotation.x = -stride * 0.87;
      arms[0].rotation.x = held ? -2.24 : -0.33 + stride * 0.65 - swing * 1.73;
      arms[1].rotation.x = -0.35 - stride * 0.65 - 0.65 * swing;
      arms[0].rotation.z = -0.24 - 0.15 * swing;
      arms[1].rotation.z = 0.24;
      if (hit > 0) {
        arms[0].rotation.z -= hit * 1.78;
        arms[1].rotation.z += hit * 1.78;
      }
    }
    mat.emissive.setRGB(hit * 1.3, hit * 0.35, hit * 0.069);
  }
  function taunt(t: number) {
    const beat = Math.sin(10 * t + i);
    neck.rotation.z = beat * 0.16;
    neck.rotation.y = 0.17 * Math.sin(t * 4);
    neck.rotation.x = -0.05 + beat * 0.07;
    head.grin.scale.y = 1.1 + 0.31 * beat;
    torso.position.y += Math.abs(beat) * 0.108;
    if (i === manager) {
      for (const [j, arm] of arms.entries()) {
        arm.rotation.x = -1.8 + (j ? 1 : -1) * beat * 0.74;
        arm.rotation.z = (j ? 1 : -1) * 0.83;
      }
      torso.rotation.y = beat * 0.29;
    } else {
      torso.rotation.z = beat * 0.12;
      arms[1].rotation.x = -0.48;
      arms[1].rotation.z = 1.99 + 0.32 * beat;
    }
  }
  return { m, torso, neck, arms, animate, taunt };
}
export function seat(g: T.Group, c: number) {
  const metal = 0x7a99b7;
  for (let j = 0; j < 5; j++) {
    const arm = group(g);
    arm.rotation.y = j * 1.257;
    soft(arm, metal, 0, 0.257, 0.413, 0.146, 0.124, 0.849).rotation.x = 0.158;
    drum(arm, 0x080c21, 0, 0.14, 0.742, 0.288, 0.176, 0.288).rotation.z = 1.57;
    drum(arm, c, 0, 0.14, 0.742, 0.128, 0.19, 0.128).rotation.z = 1.57;
  }
  drum(g, metal, 0, 0.5, 0, 0.219, 0.51, 0.219);
  drum(g, ink, 0, 0.38, 0, 0.364, 0.38, 0.364);
  soft(g, ink, 0, 0.782, 0, 1.43, 0.28, 1.43);
  soft(g, c, 0, 0.898, 0, 1.418, 0.17, 1.378);
  soft(g, ink, 0, 1.574, 0.534, 1.54, 1.47, 0.35).rotation.x = 0.13;
  soft(g, c, 0, 1.574, 0.693, 1.391, 1.28, 0.146).rotation.x = 0.13;
  soft(g, 0x223256, 0, 1.594, 0.752, 1.14, 1.011, 0.102).rotation.x = 0.13;
  for (const side of [-1, 1]) {
    soft(g, c, side * 0.73, 1.93, 0.586, 0.166, 0.735, 0.358).rotation.z =
      side * 0.25;
    soft(g, metal, side * 0.782, 1, 0, 0.12, 0.63, 0.15);
    soft(g, ink, side * 0.77, 1.305, -0.099, 0.21, 0.174, 0.871);
    for (let j = 0; j < 2; j++)
      soft(
        g,
        j ? c : white,
        side * 0.211,
        1.257 + j * 0.156,
        0.844,
        0.506,
        0.081,
        0.057,
      ).rotation.z = side * 0.45;
  }
}
export function rider(scene: T.Scene, i: number) {
  const c = colors[i],
    m = group(scene);
  const chair = new T.Group();
  seat(chair, c);
  m.add(bake(chair));
  const driver = person(i, true);
  // The little chai mug is raised towards the camera during the starting grid shot.
  const cup = new T.Group();
  drum(cup, gold, 0, 0.15, 0, 0.39, 0.4, 0.39);
  drum(cup, 0x5f2816, 0, 0.357, 0, 0.34, 0.01, 0.34);
  const handle = box(cup, gold, 0.197, 0.16, 0, 1, 1, 1);
  handle.geometry = new T.TorusGeometry(0.114, 0.034, 8, 16);
  const chai = bake(cup);
  driver.arms[1].add(chai);
  chai.position.set(0.07, -0.968, 0.365);
  driver.m.rotation.y = Math.PI;
  driver.m.position.z = -0.189;
  m.add(driver.m);
  label(m, ["YOU", "NEHA", "RAJ", "DEV"][i], 0, 1.83, 0.885, 1.01).scale.y =
    2.38;
  const bands = group(m, 0, 2.22, 0.24);
  const ribbon = new T.Mesh(
    new T.PlaneGeometry(0.19, 1.39, 1, 10),
    new T.MeshStandardMaterial({ color: c, side: T.DoubleSide }),
  );
  ribbon.frustumCulled = false;
  bands.add(ribbon);
  // The lanyard streams behind the rider, extending as the chair accelerates.
  const trail = group(m);
  for (const x of [-0.56, 0.56]) {
    const m = new T.Mesh(
      new T.ConeGeometry(0.147, 1, 8),
      new T.MeshBasicMaterial({
        color: gold,
        transparent: true,
        opacity: 0.88,
      }),
    );
    m.rotation.x = 1.57;
    m.position.set(x, 0.23, 1.19);
    trail.add(m);
  }
  function animate(
    time: number,
    pace: number,
    swing: number,
    held: boolean,
    hit: number,
    lean: number,
  ) {
    driver.animate(time, pace, swing, held, hit, lean);
    chai.visible = time < -1 && i === hero;
    if (time < -1) {
      driver.taunt(time);
      chai.quaternion.copy(driver.arms[1].quaternion).invert();
    } else {
      driver.arms[1].rotation.set(-0.78, 0, 0.15 + hit * 1.86);
      driver.arms[0].rotation.set(-0.78, 0, -0.15 - hit * 1.86);
    }
    const pos = ribbon.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = Math.floor(i / 2) / 10;
      const x =
        0.38 + t * (0.93 + 0.16 * Math.cos(14 * time - t * 6) + lean * 0.68);
      pos.setXYZ(
        i,
        x,
        0.075 +
          0.043 * (i % 2) * 4 -
          t * (0.48 - 0.48 * pace) +
          0.15 * t * Math.sin(time * 14 - t * 5),
        0.28 + t * (0.94 + pace * 0.83),
      );
    }
    pos.needsUpdate = true;
    ribbon.geometry.computeVertexNormals();
    trail.visible = halo.visible;
    for (const jet of trail.children) {
      jet.scale.y = 1.48 + 0.27 * Math.sin(time * 30);
      jet.position.z = 0.74 + jet.scale.y * 0.5;
      if (jet instanceof T.Mesh) jet.material.color.copy(halo.material.color);
    }
  }
  const halo = new T.Mesh(
    new T.TorusGeometry(1.23, 0.074, 6, 36),
    new T.MeshBasicMaterial({ color: gold }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.325;
  m.add(halo);
  const shadow = groundShadow(scene, 3.4);
  return { m, shadow, halo, animate };
}
