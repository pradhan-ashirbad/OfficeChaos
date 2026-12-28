import * as T from "three";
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
  return texture;
}
function matArt(vertical = false) {
  const { ctx, texture } = canvas(2048, 1280);
  const g = ctx.createRadialGradient(1024, 640, 90, 1024, 640, 1170);
  g.addColorStop(0, "#567ca7");
  g.addColorStop(0.68, "#305276");
  g.addColorStop(1, "#12213d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1280);
  for (let i = 0; i < 17; i++) {
    ctx.fillStyle = "#06192c50";
    ctx.fillRect(128 * i, 0, 3, 1280);
    ctx.fillRect(0, i * 128, 2048, 3);
    ctx.fillStyle = "#c8f8ff37";
    ctx.fillRect(128 * i + 3, 0, 3, 1280);
    ctx.fillRect(0, i * 128 + 3, 2048, 3);
  }
  ctx.save();
  ctx.transform(1, -0.47, 0, 1, 0, 0);
  for (let j = 0; j < 8; j++) {
    ctx.fillStyle = "#ffbd8a19";
    ctx.fillRect(0, 349 * j, 2048, 311);
  }
  ctx.restore();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#75dffe";
  ctx.strokeRect(38, 38, 1972, 1204);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffffff88";
  ctx.strokeRect(53, 53, 1942, 1174);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.translate(i ? 2048 : 0, i ? 1280 : 0);
    ctx.rotate(i * Math.PI);
    ctx.fillStyle = i ? "#ff325b" : "#ffcc0f";
    for (let j = 0; j < 10; j++) {
      ctx.beginPath();
      ctx.moveTo(72 + j * 42, 76);
      ctx.lineTo(93 + j * 42, 76);
      ctx.lineTo(70 + j * 42, 128);
      ctx.lineTo(49 + j * 42, 128);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.translate(1024, 640);
  ctx.rotate(vertical ? -1.658 : -0.087);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#81c8db95";
  for (const r of [302, 325]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#142a52aa";
  ctx.textAlign = "center";
  ctx.font = "italic 240px Anton, sans-serif";
  ctx.fillText("VS", 0, 78);
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("N I M B U   T E C H", 0, 166);
  return texture;
}
export function boardroom(scene: T.Scene) {
  lighting(scene, 19);
  scene.background = new T.Color(0x322654);
  const sky = skyline();
  for (let side = -1; side <= 1; side++) {
    const m = new T.Mesh(
      new T.PlaneGeometry(58, 21),
      new T.MeshBasicMaterial({ map: sky }),
    );
    m.position.set(side * 18, 5, side === 0 ? -13 : 0);
    m.rotation.y = (-side * Math.PI) / 2;
    scene.add(m);
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(24, 15),
    new T.MeshStandardMaterial({ map: matArt(), roughness: 0.54 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const g = new T.Group(),
    post = 0x1d2340;
  box(g, post, 0, -0.71, 0, 35, 1.39, 26);
  box(g, 0x17152e, 0, -4, 0, 35, 6, 26);
  for (let i = -5; i <= 5; i++) {
    box(g, post, 3 * i, 5, -11.2, 0.185, 11, 0.22);
    box(g, 0x5165a3, 3 * i, 5, -11.05, 0.066, 11, 0.12);
  }
  for (const y of [1, 6.7]) box(g, post, 0, y, -11.1, 34, 0.19, 0.23);
  const fern = plant();
  for (const a of [-1, 1]) {
    for (let j = -3; j <= 3; j++)
      box(g, dark, a * 15.2, 5, j * 3, 0.26, 11, 0.21);
    for (const z of [-7.84, 7.84]) {
      box(g, post, 0, 0.21, z, 25, 0.46, 0.59);
      box(g, a > 0 ? cyan : gold, a * 6, 0.458, z, 12, 0.05, 0.22);
    }
    box(g, post, a * 12.29, 0.35, 0, 0.58, 0.77, 16.2);
    box(g, a > 0 ? 0xff4575 : cyan, a * 12.29, 0.74, 0, 0.36, 0.07, 16.1);
    for (let z = -6; z < 8; z += 3) {
      const f = fern.clone();
      f.position.set(a * 13.65, 0, z);
      scene.add(f);
      box(g, post, a * 12.42, 0.98, z, 0.31, 2, 0.49);
      box(g, gold, a * 12.42, 2, z, 0.34, 0.066, 0.52);
    }
    for (let j = 0; j < 3; j++) {
      const x = a * (6.4 + j * 3.25);
      soft(g, 0xffb359, x, 1.12, -9.4, 3.2, 0.26, 2);
      for (const s of [-1, 1])
        box(g, 0x283357, x + s * 1.21, 0.46, -9.4, 0.23, 1.26, 1.6);
      box(g, dark, x, 1.74, -9.2, 0.17, 1, 0.24);
      soft(g, post, x, 2.2, -9.2, 2.09, 1.4, 0.21);
      box(g, 0x153762, x, 2.2, -9.082, 1.89, 1.22, 0.03);
      for (let k = 0; k < 6; k++)
        box(
          g,
          k % 2 ? cyan : gold,
          x - 0.7 + k * 0.28,
          1.9 + 0.18 * Math.cos(k * 3),
          -9.06,
          0.146,
          0.45 + 0.3 * Math.cos(k * 3),
          0.021,
        );
    }
    for (let k = 0; k < 2; k++) {
      const f = fern.clone();
      f.position.set(a * (4.8 + k * 8.7), 0, -8.91);
      scene.add(f);
    }
  }
  // LED fascia and the office championship sign
  soft(g, 0x111433, 0, 2.14, -9.61, 9.11, 3.99, 0.84);
  for (const y of [0.34, 3.92])
    box(g, 0xfe3164, 0, y, -9.145, 8.69, 0.143, 0.1);
  const sign = label(scene, "OFFICE  MAYHEM", 0, 2.27, -9.03, 8.57, "#101630");
  sign.scale.y = 1.4;
  const locationSign = label(
    scene,
    "●   BENGALURU    /    5:59 PM   ●",
    0,
    0.966,
    -9.02,
    4.88,
    "#ab2455",
  );
  for (let j = -12; j <= 12; j += 2) {
    soft(g, 0x3c3462, j, -0.76, 8.33, 1.86, 1.53, 0.6);
    box(g, 0x5576b6, j, -0.44, 8.657, 1.72, 0.15, 0.05);
  }
  const furniture = bake(g);
  scene.add(furniture);
  let verticalMap: T.CanvasTexture | undefined;
  const wideMap = floor.material.map;
  const narrow = label(scene, "OFFICE  MAYHEM", -14.75, 3.32, 0, 9, "#241645");
  narrow.rotation.y = Math.PI / 2;
  narrow.scale.y = 1.48;
  const signs = [sign, locationSign];
  // Keep the playfield readable with the long axis upright on phones.
  return (vertical: boolean) => {
    if (vertical) verticalMap ??= matArt(true);
    floor.material.map = vertical ? verticalMap! : wideMap;
    narrow.visible = vertical;
    for (const o of signs) o.visible = !vertical;
  };
}
