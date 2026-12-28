export const read = (key: string, fallback: any) =>
  JSON.parse(localStorage.getItem(key) ?? JSON.stringify(fallback));
export const save = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));
let session = "";
let events = read("events", []);
export function record(event: string, data: object = {}) {
  if (event === "start") session = crypto.randomUUID?.() ?? String(Date.now());
  events.push({ session, event, at: Date.now(), ...data });
  if (events.length > 2000) events.shift();
  if (event !== "collision" && event !== "destroy") flush();
}
function flush() {
  save("events", events);
}
window.addEventListener("pagehide", flush);
