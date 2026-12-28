import * as T from "three";

// A single draw call for airborne paperwork. Cards tumble, lose speed to
// drag, wobble on the way down and settle flat before disappearing.
export function paperwork(scene: T.Scene) {
  const print = document.createElement("canvas");
  print.width = 96;
  print.height = 128;
  const ctx = print.getContext("2d")!;
  ctx.fillStyle = "#fffbeb";
  ctx.fillRect(0, 0, 96, 128);
  ctx.fillStyle = "#182647";
  ctx.fillRect(9, 12, 61, 10);
  ctx.fillStyle = "#858db0";
  for (let i = 0; i < 7; i++)
    ctx.fillRect(9, 32 + i * 11, i % 3 === 2 ? 43 : 75, 4);
  ctx.rotate(-0.21);
  ctx.fillStyle = "#ef3052";
  ctx.fillRect(15, 104, 48, 16);
  const map = new T.CanvasTexture(print);
  map.colorSpace = T.SRGBColorSpace;
  const pages = new T.InstancedMesh(
    new T.PlaneGeometry(0.62, 0.83),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    36,
  );
  pages.frustumCulled = false;
  pages.count = 0;
  scene.add(pages);
  const pool = Array.from({ length: 36 }, () => ({
    pos: new T.Vector3(),
    velocity: new T.Vector3(),
    age: 2,
  }));
  const node = new T.Object3D();
  let next = 0;
  function toss(x: number, z: number, count = 9) {
    for (let i = 0; i < count; i++) {
      const page = pool[next++ % pool.length];
      const angle = i * 2.4 + Math.random() * 0.43,
        speed = 2 + Math.random() * 6;
      page.age = 0;
      page.pos.set(x, 1.7, z);
      page.velocity.set(
        Math.cos(angle) * speed,
        3 + Math.random() * 6,
        Math.sin(angle) * speed,
      );
    }
  }
  function update(dt: number) {
    pages.count = 0;
    for (const [i, page] of pool.entries()) {
      if (page.age >= 2) continue;
      page.age += dt;
      const { velocity, pos, age } = page;
      velocity.multiplyScalar(1 - 1.3 * dt);
      velocity.y -= 11 * dt;
      pos.addScaledVector(velocity, dt);
      pos.y = Math.max(0.11 + i * 0.001, pos.y);
      const lift = Math.min(1, (pos.y - 0.11 - i * 0.001) * 1.6);
      node.position.copy(pos);
      node.rotation.set(
        -Math.PI / 2 + lift * (3 * Math.sin(age * 7 + i) + 0.7),
        lift * Math.sin(age * 6 + i),
        i + pos.x * 0.5,
      );
      node.scale.setScalar(Math.min(1, (2 - age) * 4));
      node.updateMatrix();
      pages.setMatrixAt(pages.count++, node.matrix);
    }
    if (pages.count) pages.instanceMatrix.needsUpdate = true;
  }
  function reset() {
    pages.count = 0;
    pool.forEach((p) => (p.age = 2));
  }
  return { toss, update, reset };
}
