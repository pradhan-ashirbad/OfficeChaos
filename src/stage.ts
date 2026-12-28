import * as T from "three";
import { fixtures, halfWidth, halfDepth } from "./floorplan";
import {
  bake,
  box,
  cyan,
  dark,
  drum,
  gold,
  label,
  oval,
  soft,
  white,
} from "./art";

export function lighting(scene: T.Scene, width: number) {
  scene.add(new T.HemisphereLight(0xfff6fc, 0xa0b7ff, 1.59));
  const key = new T.DirectionalLight(0xffdeb1, 2.48);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(innerWidth < 750 ? 512 : 1024);
  key.shadow.normalBias = 0.038;
  key.shadow.bias = -0.0003;
  key.shadow.radius = 2.3;
  Object.assign(key.shadow.camera, {
    left: -width,
    right: width,
    bottom: -width,
    top: width,
    near: 1,
    far: 77,
  });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new T.DirectionalLight(0x77cfff, 1.52);
  rim.position.set(2, 5, -8);
  scene.add(key, key.target, rim);
  function follow(z: number) {
    key.position.set(-16, 25, z + 10);
    key.target.position.z = z;
  }
  follow(0);
  return follow;
}

function canvas(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d")!;
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { ctx, texture };
}

// A baked pool of sunlight across each window bay, with tile seams and light reflections.
export function raceFloor() {
  const { ctx, texture } = canvas(1024, 512);
  ctx.fillStyle = "#adbdd9";
  ctx.fillRect(0, 0, 1024, 512);
  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  for (const [k, col] of [
    [0, "#31465a"],
    [0.1, "#687894"],
    [0.27, "#b1c4e1"],
    [0.41, "#99accc"],
    [0.68, "#a8bcda"],
    [0.9, "#6b739d"],
    [1, "#403f60"],
  ] as const)
    g.addColorStop(k, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = "#fff9c736";
  ctx.save();
  ctx.transform(1, 0.47, 0, 1, 0, 0);
  for (let j = -2; j <= 1; j++) {
    ctx.fillRect(0, j * 512 + 30, 1024, 208);
    ctx.fillRect(0, j * 512 + 257, 1024, 213);
  }
  ctx.restore();
  for (let i = 0; i <= 8; i++) {
    ctx.fillStyle = "#0a1e5744";
    ctx.fillRect(i * 128, 0, 2, 512);
    ctx.fillRect(0, i * 128, 1024, 2);
    ctx.fillStyle = "#ffffff50";
    ctx.fillRect(i * 128 + 2, 0, 2, 512);
    ctx.fillRect(0, i * 128 + 2, 1024, 2);
  }
  for (const x of [250, 774]) {
    ctx.shadowBlur = 32;
    ctx.shadowColor = "#eaffff";
    ctx.fillStyle = "#dcfbff38";
    ctx.fillRect(x, 28, 19, 174);
    ctx.fillRect(x, 284, 19, 174);
  }
  return texture;
}

export function plant() {
  const g = new T.Group();
  drum(g, white, 0, 0.53, 0, 0.97, 1.06, 0.97);
  drum(g, 0x2d3859, 0, 1.06, 0, 0.92, 0.055, 0.92);
  drum(g, 0xffb016, 0, 0.12, 0, 0.99, 0.099, 0.99);
  for (let i = 0; i < 10; i++) {
    const leaf = new T.Group();
    leaf.rotation.y = i * 2.43;
    leaf.position.y = 1;
    g.add(leaf);
    const p = oval(
      leaf,
      [0x009c69, 0x0a795e, 0x83d829, 0x09bd8e][i % 4],
      0.22,
      0.63,
      0,
      0.31,
      1.64 + 0.58 * Math.sin(i * 2),
      0.5,
    );
    p.rotation.z = -0.13 - (0.56 * (i % 4)) / 3;
  }
  return bake(g);
}

function skyline() {
  const { ctx, texture } = canvas(2048, 768);
  const sky = ctx.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, "#4547ad");
  sky.addColorStop(0.36, "#f58894");
  sky.addColorStop(0.63, "#ffcc71");
  sky.addColorStop(1, "#ffdb88");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 768);
  ctx.fillStyle = "#fff7bc";
  ctx.shadowColor = "#fff765";
  ctx.shadowBlur = 80;
  ctx.beginPath();
  ctx.arc(1370, 358, 115, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -30; x < 2048;) {
      const width = 58 + Math.floor(random() * 98),
        y = 485 + layer * 94 - Math.floor(random() * 202);
      ctx.fillStyle = ["#d6748e", "#835696", "#2d376f"][layer];
      ctx.fillRect(x, y, width, 768 - y);
      ctx.fillRect(x + width * 0.21, y - 18, width * 0.62, 24);
      if (random() < 0.5) ctx.fillRect(x + width * 0.3, y - 88, 4, 88);
      for (let j = y + 11; j < 768; j += 21)
        for (let k = x + 6; k < x + width - 12; k += 14) {
          ctx.fillStyle = random() < 0.35 ? "#ffefb999" : "#35197140";
          ctx.fillRect(k, j, 8, 12);
        }
      x += width + Math.floor(random() * 16);
    }
  }
  const haze = ctx.createLinearGradient(0, 705, 0, 768);
  haze.addColorStop(0, "#2d376f00");
  haze.addColorStop(1, "#282852");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 705, 2048, 63);
  return texture;
}

const oak = 0xe7ae73,
  navy = 0x263552,
  teal = 0x147f89,
  coral = 0xf36a4d;
function officeFloor() {
  const { ctx, texture } = canvas(2048, 1344);
  ctx.scale(64, 64);
  ctx.translate(halfWidth, halfDepth);
  ctx.fillStyle = "#acbfd0";
  ctx.fillRect(-16, -10.5, 32, 21);
  let seed = 15;
  function fraction() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function zone(
    x: number,
    z: number,
    w: number,
    d: number,
    color: string,
    style: "wood" | "carpet" | "tile",
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, z, w, d);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(x, z, w, d);
    const step = style === "wood" ? 0.39 : 1.4;
    for (let row = 0; row * step < d; row++) {
      const length = style === "wood" ? 3.44 : step;
      for (let col = -1; col * length < w; col++) {
        const px = x + col * length + (style === "wood" ? (row % 3) * 1.16 : 0),
          py = z + row * step;
        ctx.fillStyle = "rgba(18,24,53," + fraction() * 0.075 + ")";
        ctx.fillRect(px, py, length, step);
        ctx.lineWidth = 0.017;
        ctx.strokeStyle = style === "carpet" ? "#11264422" : "#1526413b";
        ctx.strokeRect(px, py, length, step);
        if (style === "carpet") {
          ctx.fillStyle = "#d4f4ff12";
          for (let i = 0; i < 17; i++) {
            if ((row + col) % 2) ctx.fillRect(px, py + i * 0.08, length, 0.025);
            else ctx.fillRect(px + i * 0.08, py, 0.025, step);
          }
        }
      }
    }
    ctx.restore();
  }
  zone(-16, -10.5, 32, 21, "#a6c3d6", "tile");
  zone(-16, -10.5, 9.3, 6.65, "#bb895f", "wood");
  zone(6.83, -10.5, 9.17, 7.44, "#efbb84", "wood");
  zone(-16, 5.83, 32, 4.67, "#d59f71", "wood");
  for (const x of [-16, 3.35]) zone(x, -2.9, 12.65, 7.58, "#547d9d", "carpet");
  zone(7, 5.83, 8.07, 4.68, "#387378", "carpet");
  // Window reflections and contact shading are painted into the floor.
  ctx.save();
  ctx.transform(1, 0.4, 0, 1, 0, 0);
  for (let x = -21; x <= 17; x += 3) {
    const fade = ctx.createLinearGradient(x, -12, x, 7);
    fade.addColorStop(0, "#ffe5b950");
    fade.addColorStop(1, "#fff6bf00");
    ctx.fillStyle = fade;
    ctx.fillRect(x, -16, 2.74, 20);
  }
  ctx.restore();
  for (const { x, z, w, d } of fixtures) {
    ctx.shadowBlur = 35;
    ctx.shadowColor = "#141343cc";
    ctx.fillStyle = "#14274d66";
    ctx.fillRect(x - w / 2, z - d / 2, w, d);
  }
  return texture;
}
function swivel(
  g: T.Group,
  x: number,
  z: number,
  angle: number,
  color: number,
) {
  const chair = new T.Group();
  chair.position.set(x, 0, z);
  chair.rotation.y = angle;
  g.add(chair);
  drum(chair, dark, 0, 0.17, 0, 0.77, 0.12, 0.77);
  drum(chair, navy, 0, 0.48, 0, 0.17, 0.62, 0.17);
  soft(chair, color, 0, 0.71, 0, 0.95, 0.21, 0.89);
  soft(chair, dark, 0, 1.13, 0.39, 1, 0.96, 0.19).rotation.x = 0.11;
  soft(chair, color, 0, 1.2, 0.47, 0.84, 0.65, 0.12).rotation.x = 0.11;
  for (const a of [-1, 1])
    box(chair, navy, a * 0.46, 0.94, 0.04, 0.085, 0.09, 0.56);
}
function screen(g: T.Group, x: number, y: number, z: number) {
  soft(g, dark, x, y + 0.072, z, 0.78, 0.12, 0.44);
  box(g, navy, x, y + 0.39, z, 0.147, 0.59, 0.14);
  soft(g, 0x111a33, x, y + 0.88, z, 1.72, 1.04, 0.15);
  box(g, 0x21375b, x, y + 0.88, z + 0.079, 1.59, 0.91, 0.024);
  for (let i = 0; i < 5; i++) {
    const length = [0.98, 0.55, 1.16, 0.88, 0.46][i];
    box(
      g,
      [cyan, 0x8beabb, 0xffbd62][i % 3],
      x - 0.65 + length / 2,
      y + 1.18 - i * 0.138,
      z + 0.1,
      length,
      0.049,
      0.02,
    );
  }
  box(g, navy, x, y + 0.053, z + 0.58, 0.94, 0.086, 0.35);
  for (let i = 0; i < 3; i++)
    box(g, 0x8798ac, x, y + 0.1, z + 0.48 + i * 0.092, 0.84, 0.012, 0.038);
  oval(g, dark, x + 0.72, y + 0.057, z + 0.56, 0.24, 0.14, 0.34);
}
function mug(g: T.Group, x: number, y: number, z: number, c = coral) {
  drum(g, c, x, y + 0.18, z, 0.3, 0.36, 0.3);
  drum(g, 0x743424, x, y + 0.37, z, 0.25, 0.019, 0.25);
  soft(g, c, x + 0.184, y + 0.2, z, 0.154, 0.172, 0.065);
}
function docs(g: T.Group, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const a = 0.14 * i - 0.07;
    box(
      g,
      [0x4cd4bb, gold, coral][i],
      x,
      y + 0.055 + i * 0.133,
      z,
      0.74,
      0.11,
      0.93,
    ).rotation.y = a;
    box(
      g,
      white,
      x,
      y + 0.067 + i * 0.133,
      z + 0.03,
      0.69,
      0.074,
      0.96,
    ).rotation.y = a;
  }
}
function workstations(g: T.Group, w: number, d: number) {
  const top = 1.11;
  soft(g, oak, 0, top - 0.09, 0, w, 0.18, 2.55);
  for (const x of [-2.37, 0, 2.37]) box(g, white, x, 0.51, 0, 0.22, 1.02, 2.37);
  box(g, teal, 0, 1.13, 0, w, 2.21, 0.13);
  box(g, 0x6ac6c9, 0, 2.25, 0, w + 0.06, 0.08, 0.17);
  for (const sign of [1, -1]) {
    box(g, teal, sign * (w / 2 - 0.067), 1.04, 0, 0.14, 2.08, 2.61);
    box(g, 0x6ac6c9, sign * (w / 2 - 0.067), 2.09, 0, 0.15, 0.1, 2.61);
    const side = new T.Group();
    side.rotation.y = sign === 1 ? 0 : Math.PI;
    g.add(side);
    for (const x of [-1.43, 1.43]) {
      screen(side, x, top, 0.36);
      swivel(side, x, d / 2 - 0.5, 0.11 * sign, 0x2c5494);
      for (let j = 0; j < 2; j++)
        box(
          side,
          j ? 0xff9ea2 : gold,
          x - 1.15,
          1.83 + j * 0.16,
          0.081,
          0.21,
          0.22,
          0.024,
        ).rotation.z = 0.18 * j;
      mug(side, x - 1.09, top, 0.83, x > 0 ? gold : coral);
    }
    docs(side, 2.52, top, 0.63);
  }
}
function meeting(g: T.Group, w: number) {
  soft(g, 0xb26d40, 0, 1.02, 0, w, 0.22, 1.82);
  for (const x of [-1.62, 1.62]) {
    box(g, navy, x, 0.5, 0, 0.38, 1, 1.28);
    for (const z of [-1.12, 1.12])
      swivel(g, x, z, z < 0 ? Math.PI : 0, 0xc95948);
    box(g, white, x, 1.142, 0, 0.63, 0.03, 0.77).rotation.y = x * 0.18;
    mug(g, x * 0.62, 1.13, 0.53, white);
  }
  drum(g, dark, 0, 1.181, 0, 0.65, 0.116, 0.65);
  drum(g, cyan, 0, 1.245, 0, 0.4, 0.02, 0.4);
}
function pantry(g: T.Group, w: number) {
  box(g, teal, 0, 0.65, 0, w, 1.3, 2.49);
  soft(g, white, 0, 1.34, 0, w + 0.05, 0.16, 2.63);
  for (let x = -3.4; x <= 3.5; x += 1.36) {
    box(g, 0x0f6068, x, 0.7, 1.26, 1.29, 1.14, 0.04);
    box(g, oak, x, 1.1, 1.3, 0.5, 0.08, 0.08);
  }
  soft(g, navy, -2.75, 2.29, 0.15, 1.63, 1.85, 1.32);
  box(g, coral, -2.75, 2.79, 0.85, 1.57, 0.64, 0.14);
  box(g, dark, -2.75, 1.97, 0.82, 1.26, 0.95, 0.14);
  mug(g, -2.74, 1.48, 1, white);
  for (const x of [-1.2, -0.64, 0]) mug(g, x, 1.42, 0.63, gold);
  soft(g, white, 2.91, 2.32, 0.21, 1.41, 1.84, 1.35);
  drum(g, 0x389ddc, 2.91, 3.69, 0.21, 1.16, 0.98, 1.16);
  box(g, navy, 2.91, 2.39, 0.91, 0.79, 0.84, 0.16);
  for (const a of [-1, 1])
    box(g, a < 0 ? coral : cyan, 2.91 + a * 0.22, 2.55, 1, 0.18, 0.26, 0.27);
}
function lounge(g: T.Group, w: number) {
  soft(g, 0xb53832, 0, 0.44, 0, w, 0.78, 2.36);
  soft(g, 0xe5503a, 0, 1.21, 1, w, 1.82, 0.49);
  for (const x of [-2, 0, 2]) {
    soft(g, 0xff7a42, x, 0.87, -0.18, 1.96, 0.4, 1.74);
    soft(g, 0xff6236, x, 1.51, 0.62, 1.96, 1.29, 0.49);
  }
  for (const a of [-1, 1]) {
    soft(g, 0xda4430, a * (w / 2 - 0.26), 1, 0, 0.51, 1.14, 2.49);
    soft(g, gold, a * 2.35, 1.48, 0.12, 0.98, 0.85, 0.51).rotation.z = 0.37 * a;
  }
}
function copyArea(g: T.Group) {
  soft(g, navy, 0, 0.74, 0, 5.84, 1.48, 2.46);
  for (const x of [-1.88, 0, 1.88])
    for (let i = 0; i < 3; i++) {
      box(g, 0x617697, x, i * 0.45 + 0.29, 1.251, 1.77, 0.4, 0.06);
      box(g, white, x, i * 0.45 + 0.27, 1.3, 0.43, 0.09, 0.03);
    }
  soft(g, white, -1.28, 2.09, 0, 2.44, 1.2, 1.81);
  soft(g, dark, -1.28, 2.79, 0, 2.53, 0.26, 1.89);
  box(g, dark, -1.28, 2.21, 0.921, 1.83, 0.43, 0.06);
  box(g, white, -1.28, 2.12, 1.036, 1.29, 0.046, 0.48);
  for (const x of [0.68, 1.84])
    for (let j = 0; j < 2; j++) docs(g, x, 1.48 + j * 0.4, 0.29);
}
function filing(g: T.Group) {
  for (const z of [-0.94, 0.94]) {
    soft(g, navy, 0, 1.29, z, 2.12, 2.58, 1.77);
    for (let i = 0; i < 4; i++) {
      box(g, 0x7993ad, 1.06, 0.36 + i * 0.61, z, 0.06, 0.55, 1.62);
      box(g, white, 1.107, 0.36 + i * 0.61, z, 0.07, 0.113, 0.41);
    }
    docs(g, 0, 2.58, z);
  }
}
function reception(g: T.Group, w: number) {
  soft(g, white, 0, 0.76, 0, w, 1.47, 1.98);
  for (let i = 0; i < 21; i++)
    box(g, oak, i * 0.3 - 3, 0.79, 1, 0.211, 1.25, 0.067);
  soft(g, teal, 0, 1.54, 0, w, 0.21, 2.05);
  screen(g, -1.24, 1.65, -0.19);
  docs(g, 1.88, 1.65, 0.09);
  mug(g, 0.67, 1.65, -0.24);
}
function partition(scene: T.Scene, x: number, z: number, w: number, d: number) {
  const panel = new T.Group();
  panel.position.set(x, 0, z);
  if (w < d) panel.rotation.y = Math.PI / 2;
  const length = Math.max(w, d);
  const glass = new T.Mesh(
    new T.BoxGeometry(length, 3.26, 0.094),
    new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      color: 0x58f0ff,
    }),
  );
  glass.position.y = 1.64;
  panel.add(glass);
  for (const y of [0.11, 3.21]) box(panel, navy, 0, y, 0, length, 0.129, 0.14);
  for (const i of [-1, 0, 1])
    box(panel, navy, i * (length / 2 - 0.052), 1.61, 0, 0.105, 3.22, 0.14);
  for (const y of [1.019, 1.35])
    box(panel, 0x72dada, 0, y, 0, length, 0.113, 0.119);
  scene.add(panel);
}

export function fightOffice(scene: T.Scene) {
  lighting(scene, 24);
  scene.background = new T.Color(0x282852);
  // Only the skyline straight ahead includes the sun. Side panels use the
  // other half of the panorama, including the open side of the portrait view.
  const sky = new T.MeshBasicMaterial({ map: skyline() });
  function skyPanel(width: number, crop: number) {
    // Extend the edge colors above and below the skyline for steep camera angles.
    const plane = new T.PlaneGeometry(width, 60);
    const uv = plane.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * crop, ((uv.getY(i) - 0.5) * 60) / 23 + 0.5);
    return plane;
  }
  const panorama = skyPanel(65, 1);
  const side = skyPanel(43, 0.55);
  const windows = [0, 1, 2, 3].map((i) => {
    const panel = new T.Mesh(side, sky);
    const angle = (i * Math.PI) / 2;
    panel.rotation.y = angle;
    panel.position.set(-21 * Math.sin(angle), 5, -12.6 * Math.cos(angle));
    scene.add(panel);
    return panel;
  });
  const floor = new T.Mesh(
    new T.PlaneGeometry(halfWidth * 2, halfDepth * 2),
    new T.MeshStandardMaterial({ map: officeFloor(), roughness: 0.72 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const g = new T.Group(),
    fern = plant();
  function addPlant(x: number, z: number, size = 1) {
    const p = fern.clone();
    p.position.set(x, 0, z);
    p.scale.setScalar(size);
    scene.add(p);
  }
  // Hide the right window frame when it faces the portrait camera.
  const rightFrame = new T.Group();
  box(g, dark, 0, -1.026, 0, 32.5, 2, 21.63);
  box(g, 0x26385b, 0, -5, 0, 32.49, 8, 21.63);
  for (const a of [-1, 1]) {
    box(g, 0x507488, a * 16.14, 0.27, 0, 0.26, 0.56, 21.42);
    box(g, white, a * 16.14, 0.57, 0, 0.28, 0.064, 21.42);
    box(g, 0x507488, 0, 0.26, a * 10.64, 32.5, 0.54, 0.28);
    box(g, white, 0, 0.54, a * 10.64, 32.5, 0.06, 0.28);
    const frame = a === 1 ? rightFrame : g;
    for (let z = -9; z <= 9; z += 3)
      box(frame, navy, a * 16.32, 3.75, z, 0.16, 7.5, 0.14);
    for (const y of [1.3, 6.49])
      box(frame, navy, a * 16.32, y, 0, 0.16, 0.18, 21.24);
  }
  for (let j = -5; j <= 5; j++)
    box(g, navy, j * 3.18, 4, -10.8, 0.159, 8, 0.224);
  for (const y of [1.19, 6.42]) box(g, navy, 0, y, -10.76, 32, 0.167, 0.22);
  // Back wall with timber slats, team signage, presentation screen and pantry shelving.
  box(g, 0x114355, 0, 2.65, -10.8, 9.81, 5.3, 0.5);
  for (const a of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      box(g, oak, a * (4.11 + i * 0.27), 2.67, -10.44, 0.182, 5.34, 0.211);
    addPlant(a * 6.36, -9.9, 0.97);
  }
  label(scene, "NIMBU   TECH", 0, 3.42, -10.51, 7.61, "#0f4252").scale.y = 1.61;
  label(scene, "BENGALURU    •    FLOOR  07", 0, 1.88, -10.5, 5.32, "#0f4252");
  soft(g, white, -11.6, 3, -10.7, 6.8, 3.86, 0.26);
  for (let j = 0; j < 6; j++) {
    const h = 0.42 + j * 0.21 + Math.sin(j * 2) * 0.31;
    box(
      g,
      j === 5 ? coral : teal,
      -13.2 + j * 0.61,
      1.55 + h / 2,
      -10.53,
      0.42,
      h,
      0.082,
    );
  }
  label(scene, "QUARTERLY REVIEW", -11.6, 4.13, -10.49, 5.67, "#165369");
  box(g, 0x905339, 11.8, 2.9, -10.79, 8.7, 5.82, 0.35);
  label(scene, "CHAI   BREAK", 11.8, 4.57, -10.55, 5.96, "#b83f21").scale.y =
    1.62;
  for (let i = 0; i < 4; i++) {
    const x = 10.48 + i * 0.69;
    drum(g, i % 2 ? white : gold, x, 3.03, -10, 0.45, 0.91, 0.45);
    drum(g, dark, x, 3.49, -10, 0.48, 0.113, 0.48);
  }
  box(g, oak, 11.54, 2.54, -10, 3.68, 0.149, 0.65);
  for (const f of fixtures) {
    const { x, z, w, d } = f;
    if (f.kind === "glass") {
      partition(scene, x, z, w, d);
      continue;
    }
    const part = new T.Group();
    part.position.set(x, 0, z);
    g.add(part);
    switch (f.kind) {
      case "boardTable":
        meeting(part, w);
        break;
      case "desks":
        workstations(part, w, d);
        break;
      case "counter":
        pantry(part, w);
        break;
      case "files":
        filing(part);
        break;
      case "copier":
        copyArea(part);
        break;
      case "sofa":
        lounge(part, w);
        break;
      case "reception":
        reception(part, w);
        break;
      case "coffee":
        soft(part, oak, 0, 0.71, 0, w, 0.19, d);
        for (const a of [-1, 1])
          box(part, navy, a * 1.27, 0.31, 0, 0.18, 0.61, 0.92);
        mug(part, 0.89, 0.81, 0, white);
        docs(part, -0.48, 0.81, 0.021);
        break;
      case "bar":
        soft(part, oak, 0, 1.03, -0.25, w, 0.19, 1.18);
        for (const s of [-1, 0, 1]) {
          const bx = s * 1.66;
          drum(part, navy, bx, 0.51, -0.24, 0.21, 1, 0.21);
          drum(part, navy, bx, 0.32, 0.43, 0.152, 0.63, 0.152);
          drum(part, coral, bx, 0.7, 0.43, 0.83, 0.177, 0.83);
          mug(part, bx, 1.14, -0.21, s ? white : teal);
        }
    }
  }
  for (const a of [-1, 1]) {
    addPlant(a * 15.54, 9.95, 0.91);
    addPlant(a * 15.56, -2.96, 0.79);
    addPlant(a * 6.46, 9.91, 0.91);
  }
  const verticalSign = label(
    scene,
    "NIMBU   TECH",
    -16.27,
    4.19,
    0,
    8.47,
    "#0e4b59",
  );
  verticalSign.rotation.y = Math.PI / 2;
  verticalSign.scale.y = 1.5;
  const windowFrame = bake(rightFrame);
  scene.add(bake(g), windowFrame);
  return (vertical: boolean) => {
    windows[0].position.z = vertical ? -12.6 : -15;
    windows[0].geometry = vertical ? side : panorama;
    windows[1].geometry = vertical ? panorama : side;
    verticalSign.visible = vertical;
    windowFrame.visible = !vertical;
  };
}
