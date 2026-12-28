import * as T from "three";

// Row-major positions in the three-character expression sheet.
const faces = {
  wink: 0,
  panic: 1,
  laugh: 2,
  furious: 3,
  dizzy: 4,
  smug: 5,
  tease: 6,
  shock: 7,
  charge: 8,
} as const;
export type Face = keyof typeof faces;
export function portrait(node: HTMLElement, face: Face) {
  const slot = faces[face];
  node.style.backgroundPosition =
    (slot % 3) * 50 + "% " + Math.floor(slot / 3) * 50 + "%";
}

const quip = document.getElementById("quip")!;
const hero = document.querySelectorAll<HTMLElement>(".hero");
const popups = document.getElementById("popups")!;
const balloon = quip.querySelector<HTMLElement>(".balloon")!;
const speaker = quip.querySelector<HTMLElement>(".portrait")!;
let speech = 0,
  priority = 0,
  expression = 0;
const lastLine = new Map<string, number>();

export function react(face: "wink" | "panic" | "laugh", duration = 1) {
  expression = duration;
  for (const icon of hero) portrait(icon, face);
}

// Give each line enough reading time. A knockout can interrupt a taunt.
export function say(face: Face, lines: string[], importance = 0) {
  if (speech > 0 && importance <= priority) return;
  const previous = lastLine.get(lines[0]);
  const index =
    previous === undefined
      ? Math.floor(Math.random() * lines.length)
      : (previous + 1) % lines.length;
  lastLine.set(lines[0], index);
  priority = importance;
  speech = 2;
  portrait(speaker, face);
  balloon.textContent = lines[index];
  quip.hidden = false;
}
type Burst = { node: HTMLDivElement; age: number; point: T.Vector3 };
const bursts: Burst[] = [];
const screen = new T.Vector3();
export function pop(
  x: number,
  y: number,
  z: number,
  word: string,
  color = "#ffdf20",
  damage = "",
) {
  if (bursts.length >= 5) return;
  const node = document.createElement("div");
  node.className = "splat";
  node.style.setProperty("--splash", color);
  node.style.rotate = (bursts.length % 2 ? 9 : -9) + "deg";
  const text = document.createElement("strong");
  text.textContent = word;
  node.append(text);
  if (damage) {
    const n = document.createElement("b");
    n.textContent = damage;
    node.append(n);
  }
  popups.append(node);
  bursts.push({ node, age: 0, point: new T.Vector3(x, y, z) });
}
export function resetComics() {
  popups.replaceChildren();
  bursts.length = 0;
  speech = 0;
  quip.hidden = true;
  react("wink", 0);
}
export function tickComics(dt: number) {
  if (speech > 0 && (speech -= dt) <= 0) quip.hidden = true;
  if (expression > 0 && (expression -= dt) <= 0) react("wink", 0);
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.age += dt;
    if (b.age >= 0.72) {
      b.node.remove();
      bursts.splice(i, 1);
    }
  }
}
// Run after Three has updated the camera. The effects follow their point of
// impact as the camera moves, and share the simulation clock during pauses.
export function drawComics(camera: T.Camera, besideActor = false) {
  for (const { node, point, age } of bursts) {
    screen.copy(point).project(camera);
    node.hidden = screen.z > 1 || screen.z < -1;
    // Put hit lettering beside the fighter so an incoming attack stays visible.
    const origin = 50 + screen.x * 50;
    let x = origin;
    if (besideActor) {
      const offset = Math.min(19, (9 * innerHeight) / innerWidth + 3);
      const outward = screen.x < 0 ? -1 : 1;
      x = origin + outward * offset;
      if (x < 12 || x > 88) x = origin - outward * offset;
    }
    x = T.MathUtils.clamp(x, 12, 88);
    const y = T.MathUtils.clamp(50 - screen.y * 50 - age * 10, 15, 84);
    node.style.left = x + "%";
    node.style.top = y + "%";
    node.style.scale = String(
      Math.min(1, age * 18 + 0.4) +
        0.25 * Math.sin(Math.min(1, age * 4) * Math.PI),
    );
    node.style.opacity = String(Math.min(1, (0.72 - age) * 4));
  }
}
