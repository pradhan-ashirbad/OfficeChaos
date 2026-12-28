# Friday Escape — Corporate Mayhem

Three single-player arcade modes at Nimbu Tech in Bengaluru. Race three AI coworkers in Friday Escape, face two rivals in Office Mayhem, or wreck the office in Smash Run.

Start any mode from the title screen. During the countdown the racer raises his chai or the two rivals introduce themselves. The camera returns to the normal play view before the start. Character portraits react to crashes, boosts, attacks and knockouts.

## Run

Use Node.js 24 and npm. Run these commands in the OfficeChaos directory.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Visit the address Vite prints in a WebGL 2 browser. No API keys or backend are needed. In the cloud workspace, use `npm ci --cache /tmp/office-npm` for a writable cache.

## Friday Escape

Race to the parking exit 380 metres away. Hold W or ↑ through the countdown. Steer with A/D or ←/→, brake with S or ↓, hold Shift to drift, press Space to hop and E to use a pickup. R resets a stuck chair. Esc pauses. On touch screens hold Go and use the steering buttons. Tap the item name to activate it.

The gold cup (Chai Boost) increases speed. The pink phone (Quick Call) slows nearby rivals. The blue shield (Out of Office) lets you phase through obstacles. Steer around red meeting zones and slippery blue patches. Time the lift gap. Earn one point per metre, 100 per pickup and 500 for a win.

## Office Mayhem

Knock out both AI opponents before the 75-second timer expires. Dodge the HR manager’s red file-drop circles and the bad colleague’s charge lane. The difficulty setting changes their health, speed and attack timing.

Fight on Floor 07 between the cubicles, reception, print station and chai counter. Use desks to break a charge and throw gear over them. Meeting room glass blocks punches and throws, so aim through the doorway. Both rivals can follow you around furniture. HR can lob files over cover.

- Move with WASD, arrows or the touch pad. Walk over a glowing item to pick it up when your hands are empty. Gear reappears after 6.5 seconds.
- Space, E or the attack button throws your item or punches nearby rivals. The white marker shows your target. Click or tap a rival to select and attack them, or press Q to switch.
- Use Shift or Dodge to dash in your movement direction. A dodge makes you briefly invulnerable and takes 1.65 seconds to recharge.
- Each damage point earns 10 points. Each knockout adds 500. Win for a bonus based on time and health remaining.

| Item | Damage | Effect |
| --- | ---: | --- |
| Keyboard | 29 | Passes through rivals in a straight line |
| Printer | 52 | Hits an area around the impact |
| Laptop | 38 | Stuns for 1.35 seconds |
| Mouse | 21 | Bounces once toward the other rival |

## Smash Run

Choose **Smash Run** on the title screen or in **Modes** for the destruction sandbox. Its existing records stay on your device. You have 60 seconds. Roll in any direction with WASD, arrow keys or the touch pad. Smash desks, keyboards, monitors, chairs, files, glass partitions and printers. The yellow dot on the map is your chair. Pink squares are printers and blue squares are other targets.

- Hit a printer for a chain reaction. Taking out a desk breaks the equipment on top.
- Press E or Space or tap Desk Slam to hit everything within 6.3 metres. The gold ring around your chair means the five-second cooldown is over.
- Each different object type in a streak adds 25 points over its base value when it differs from the previous hit. Chain hits add 50 points. The multiplier increases every four hits up to ×5. Go 2.4 seconds without a hit and the streak resets.
- Clear the floor for 2,000 extra points and another set of targets. The clock keeps running.

## Build and deploy

Run `npm run build` for TypeScript checks and the production bundle. Run `npm run preview` to test it. For a static host use Node 24, install with npm ci, build with npm run build and publish dist/ at the origin root. Serve over HTTPS with compression enabled. For a subdirectory build use `npm run build -- --base=/your-path/` and check the cover and font URLs.

## Testing

Run `npm test` on Node 24 for deterministic combat tests. In a WebGL 2 browser, check the following scenarios.

Start Office Mayhem, throw the starting keyboard, collect another item, dodge and attack. Confirm the round ends after two knockouts, player defeat or timeout. Verify the leaderboard and try Rematch to reset the timer, health and gear.

Start a race, check the countdown, accelerate, collect and activate an item, pause and resume. Finish ahead of the bots and check the local leaderboard. Restart and leave the chair idle to check the AI win screen. Confirm the score and distance reset on restart.

Start Smash Run, roll forward into the pink printer and check the chain score. Activate Desk Slam twice and check that the cooldown blocks the second attempt. Pause and resume, then finish the round. Verify the score on the leaderboard and check that a new round restores the objects, score and timer.

## Structure and privacy

- src/art.ts and src/stage.ts build shared animated characters, chairs, lighting and environments.
- src/floorplan.ts defines furniture positions, collisions and rival routes for Office Mayhem.
- src/comic.ts and src/comic.css handle character reactions, speech bubbles and comic lettering. src/paper.ts animates flying paperwork.
- src/combat.ts runs the arena simulation independently of rendering.
- src/arena.ts draws the arena and handles aim, effects and camera orientation.
- src/mayhem.ts handles the sandbox, scoring, map and debris.
- src/world.ts creates the Three.js course and Rapier bodies.
- src/main.ts handles input, fixed-step simulation, AI, camera and interface.
- src/analytics.ts stores the last 2,000 anonymous events in localStorage under events. Group by session to compare starts, finishes, positions, collisions, resets, item use, throws, hits, dodges and destruction events by object type. Records, difficulty and shake settings stay on device. No data is sent to a server.

The cover and expression sheet are original generated artwork. Geometry is procedural. Anton, Bangers and Barlow Condensed are bundled through Fontsource. Chair Wars, customization, networked play and Supabase reporting are future work.
