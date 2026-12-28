# Friday Escape — Corporate Mayhem

Phase 1 is a single-player 380 m sprint through Nimbu Tech in Bengaluru. Race three computer-controlled coworkers to the parking exit. First across wins. The course is linear, with themed office areas along the track.

## Run

Use Node.js 24 and npm. From the OfficeChaos directory run:

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Visit the address Vite prints in a WebGL 2 browser. No API keys or backend are needed. In the cloud workspace, use `npm ci --cache /tmp/office-npm` for a writable cache.

## Race

Hold W or ↑ through the countdown. Steer with A/D or ←/→, brake with S or ↓, hold Shift to drift, press Space to hop and E to use a pickup. R resets a stuck chair. Esc pauses. On touch screens hold Go and use the steering buttons. Tap the item name to activate it.

Gold Chai Boost increases speed. Pink Quick Call slows nearby rivals. Blue Out of Office lets you phase through obstacles. Steer around red meeting zones and slippery blue patches. Time the lift gap. Earn one point per metre, 100 per pickup and 500 for a win.

## Build and deploy

Run `npm run build` for TypeScript checks and the production bundle. Run `npm run preview` to test it. For a static host use Node 24, install with npm ci, build with npm run build and publish dist/ at the origin root. Serve over HTTPS with compression enabled. For a subdirectory build use `npm run build -- --base=/your-path/` and check the cover and font URLs.

## Smoke check

Start a race, check the countdown, accelerate, collect and activate an item, pause and resume. Finish ahead of the bots and check the local leaderboard. Restart and leave the chair idle to check the AI win screen. Confirm the score and distance reset on restart.

## Structure and privacy

- src/world.ts creates the Three.js course and Rapier bodies.
- src/main.ts handles input, fixed-step simulation, AI, camera and interface.
- src/analytics.ts stores the last 2,000 anonymous events in localStorage under events. Group by session to compare starts, finishes, positions, collisions, resets and item use. Records, difficulty and shake settings stay on device. No data is sent to a server.

The cover is original generated artwork. Geometry is procedural. Anton and Barlow Condensed are bundled through Fontsource. Additional modes, customization, destruction statistics, networked play and Supabase reporting are future work.
