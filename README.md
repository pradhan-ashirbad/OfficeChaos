# Friday Escape — Corporate Mayhem

Two single-player arcade modes set at Nimbu Tech in Bengaluru. Race three computer-controlled coworkers through a 380 m office course in Friday Escape, or turn the office upside down in a timed round of Office Mayhem.

## Run

Use Node.js 24 and npm. From the OfficeChaos directory run:

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Visit the address Vite prints in a WebGL 2 browser. No API keys or backend are needed. In the cloud workspace, use `npm ci --cache /tmp/office-npm` for a writable cache.

## Friday Escape

Hold W or ↑ through the countdown. Steer with A/D or ←/→, brake with S or ↓, hold Shift to drift, press Space to hop and E to use a pickup. R resets a stuck chair. Esc pauses. On touch screens hold Go and use the steering buttons. Tap the item name to activate it.

The gold cup (Chai Boost) increases speed. The pink phone (Quick Call) slows nearby rivals. The blue shield (Out of Office) lets you phase through obstacles. Steer around red meeting zones and slippery blue patches. Time the lift gap. Earn one point per metre, 100 per pickup and 500 for a win.

## Office Mayhem

You have 60 seconds. Roll in any direction with WASD, arrow keys or the touch pad. Smash desks, keyboards, monitors, chairs, files, glass partitions and printers. The yellow dot on the map is your chair. Pink squares are printers and blue squares are other targets.

- Hit a printer for a chain reaction. Taking out a desk breaks the equipment on top.
- Press E or Space or tap Desk Slam to hit everything within 6.3 metres. The gold ring around your chair means the five-second cooldown is over.
- Each different object type in a streak adds 25 points over its base value when it differs from the previous hit. Chain hits add 50 points. The multiplier increases every four hits up to ×5. Go 2.4 seconds without a hit and the streak resets.
- Clear the floor for 2,000 extra points and another set of targets. The clock keeps running.

## Build and deploy

Run `npm run build` for TypeScript checks and the production bundle. Run `npm run preview` to test it. For a static host use Node 24, install with npm ci, build with npm run build and publish dist/ at the origin root. Serve over HTTPS with compression enabled. For a subdirectory build use `npm run build -- --base=/your-path/` and check the cover and font URLs.

## Smoke check

Start a race, check the countdown, accelerate, collect and activate an item, pause and resume. Finish ahead of the bots and check the local leaderboard. Restart and leave the chair idle to check the AI win screen. Confirm the score and distance reset on restart.

Start Office Mayhem, roll forward into the pink printer and check the chain score. Activate Desk Slam twice and check that the cooldown blocks the second attempt. Pause and resume, then finish the round. Verify the score on the leaderboard and check that a new round restores the objects, score and timer.

## Structure and privacy

- src/art.ts builds shared chair models, racers and pickup graphics.
- src/mayhem.ts handles the sandbox, scoring, map and debris.
- src/world.ts creates the Three.js course and Rapier bodies.
- src/main.ts handles input, fixed-step simulation, AI, camera and interface.
- src/analytics.ts stores the last 2,000 anonymous events in localStorage under events. Group by session to compare starts, finishes, positions, collisions, resets, item use and destruction events by object type. Records, difficulty and shake settings stay on device. No data is sent to a server.

The cover is original generated artwork. Geometry is procedural. Anton and Barlow Condensed are bundled through Fontsource. Chair Wars, customization, networked play and Supabase reporting are future work.
