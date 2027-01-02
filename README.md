# DESHLOK · દેશલોક

**The Indian Open World**  
28 States • 8 Union Territories • One World  
Aarambh Interactive · Gujarat, India  
Every World Begins Here.  
Made in India. Built for the World.

## Play

Play on the existing public site. A local server build uses Node 24, `npm run build` and `npm run dev`. Opening a single HTML file cannot load sector data. For the legacy direct-only variant, serve the original client files over HTTPS without the generated server directory. The Android package identifier in the brand configuration is a proposal. This repository publishes a landscape browser game.

1. Choose a sector, team size and lighting. Choose **Clothes** to rotate and customize your character. Use **Walk** to inspect the outfit in motion or **Face** for a closer view. Save the outfit to carry it into matches.
2. **Find match** uses a shared queue for the same location and team size. Server matchmaking starts when two complete teams of one, two or four people have downloaded the sector.
3. For **Private room**, the host shares a seven-character code or a link. Joining an invitation still requires a tap on Join. Choose the same connection type on both devices. Others join with that code. A room accepts at most 16 players. Seats fill in join order. Wait until every device has loaded the map and both sides have complete teams.
4. Mark your landing on the minimap, jump, steer, collect supplies and stay inside the ring. Day, rainy night and automatic time use the same clock for all players.

Everyone lands with **fists**. Open nearby loot with G, use I for inventory and press T near a knocked teammate for a four-second rescue. The armory is a reference catalogue. Find weapons in play.

**Cars** appear in cyan on the expanded map. Tap one during flight for a nearby drop. Approach on foot and choose **Drive** or **Ride along** (J). Use the stick or W/S and A/D for throttle, reverse and steering. Choose **Exit car** to brake and step out. A passenger can leave at low speed and takes the wheel if the driver exits. Monitor fuel and damage on the dashboard. Hold **Brake** (Space) to stop without leaving. A driver or passenger with a gun can drag to aim and fire or reload from the car. Steering changes the car heading separately. Shots originate above the roof. Exit to loot or change weapons.

**Controls** opens from the sliders icon in the lobby or pause menu. Select **On foot** or **Vehicle**, drag the icons, adjust size and opacity, then save. Reset restores the selected tab. Cancel or Back discards all unsaved edits. Settings stay local to this app or browser. Online matches continue while the editor is open.

**Sensitivity** covers camera axes, free look, steering, firing and 1×, 2×, 4×, 6× and 8× optics. Select a gun to tune vertical pull during firing. Higher pull sensitivity means a shorter swipe for the same correction. The kick slider only changes the local trainee's shots. Online recoil stays fixed.

**Free look** works during a drop, on foot, when knocked, in a car and while spectating. Hold and drag the eye, or hold Z and drag or use the arrow keys. Release to return to the original aim. Fire is blocked while looking around. After elimination use the arrows beside the name or [ and ] to cycle living teammates. Other teams become available once the whole squad is out.

Open **Pause** to choose your on-foot camera, graphics preset and frame rate limit. N switches between first person (FPP) and third person (TPP). Auto adjusts resolution to frame times. Custom lets you limit resolution, turn adaptation on or off and toggle wet-road reflections. The 30 and 60 FPS choices are limits. Actual performance depends on the device.

Choose **Bot training → Squad → Start training** to play alone with three AI teammates against 50 labelled opponents. The opposition has 12 full squads and one pair. Pick Easy, Medium or Hard. Your squad jumps with you, searches for loot, fights and can revive nearby knocked teammates. Solo training still offers 11 opponents. Training never changes your online records. A lone Squad host can use **Leave and play with bots** to leave matchmaking and open training.

The white circle shows the next safe area. Follow the dotted line to its edge. The blue area causes damage. The timer alternates between waiting and closing, with a warning ten seconds before each closure. The four waits last 75, 50, 35 and 20 seconds. On a 2 km map, the closures last 85, 60, 40 and 30 seconds, reaching radii of 540, 245, 88 and 14 metres. After 18 seconds in the final circle, all survivors take damage until one team remains.

There are no bots in online matchmaking. **Game server** is the default for hosted play. Clients send controls and discrete actions over HTTPS. The server advances the simulation as requests arrive and stores short-lived room checkpoints in D1. On a temporary disconnect or reload, the original tab tries to restore your seat. There is a 24-second grace period from the last server update. Leaving the match clears this checkpoint. If clipboard access fails, select the link displayed below the invitation button. A real 4v4 field test remains outstanding. Squad members on the server can send four preset messages.

**Direct · WebRTC** is optional for private games. Direct WebRTC connections use PeerJS signalling and STUN. Other participants may learn your network address. Restrictive networks may fail without TURN. The host simulates movement, shots, zone changes and loot and sends snapshots. Leaving removes the player. Closing the host ends the room. This peer-hosted version is not a trusted competitive server. No hosted voice relay or 100-player service is included.

## Coverage

79 separate two-kilometre sectors cover parts of all 36 states and union territories. Choose a state and district or search for a city, village or landmark. Select Gujarat to see five Ahmedabad sectors, including Kankaria Lake. Ground shapes use real map coordinates. The Sabarmati, Atal Bridge centre line, SG Highway and named BRTS ways appear in their respective sectors. Buildings use sampled OSM outlines, simplified collision, estimated heights when necessary and illustrative façade textures. Vehicle positions, number plates and storefronts are fictional. Water slows movement. The interior ground plane is level. Elevation informs the outer terrain. NASA imagery is for regional context. This is neither a continuous map of India nor a road navigation product.

See [geographic sources and rebuild steps](data/SOURCES.md). Artwork and the texture atlas use project assets. The radio, controls, weapons and profile storage continue from version 6. Existing local save keys are kept for compatibility. Three legacy test environments are inaccessible in the menu. The Git history retains the original six revisions. No credentials for hosting, databases or private relays belong in the client or Git.

## Code

See [development progress](PROGRESS.md) for completed work, test boundaries and next steps.

- `dist/wardrobe.js`, `clothes.js`, `faces.webp` build the shared outfit and 3D preview.
- `dist/vehicles.js` handles driving, teammate seats, collision checks, vehicle damage and checkpoint data.
- `dist/controls.js` and `dist/controls.css` provide the HUD editor and sensitivity profiles.
- `dist/training.js` implements the local bot controller.

- `dist/brand.js`, `game.webmanifest`, `index.html`, `setup.js`, `locale.js`, `india.css` handle branding, selection and controls.
- `dist/locations.js`, `maps/`, `india.js`, `island.js` load sector data, place cover and supplies and resolve collision.
- `dist/cities.js`, `render.js`, `scenery.js`, `actors.js`, `overlay.js` draw buildings, roads, water, signs, combatants and HUD.
- `dist/game.js`, `match.js`, `network.js` run the client and match protocol.

## Server

- `server/arena.mjs` runs the shared game logic. The public API accepts controls and validates the seat, readiness, team size, interaction range and action sequence. Anonymous seat tokens are browser-generated. Only hashes are stored in room records. Expired rooms are purged on later room creation.
- `drizzle/0000_match_rooms.sql` is the initial schema for binding `DB`. The site manifest stays in the linked hosting repository. Use a Worker build with a D1 binding called DB, no static hosting flag and the ordered migrations in drizzle.
- `tools/build-server.mjs` packs static responses and game logic into the generated Worker entry. Only requested map data is decompressed. `server/local.mjs` implements the local SQLite adapter. `dist/online.js` handles user input, snapshot reconciliation, invitations and reconnect attempts.
- This request-driven transport is intended for small matches. It can incur substantial database latency and per-match writes. It does not run a continuous dedicated game process. The application does not verify identity beyond the anonymous seat, and online records remain local.

## Checks

Run `npm test` from the project root with Node.js 24. It rebuilds the Worker and checks legacy gameplay, all sectors, the direct protocol, training, SQL-backed room state, concurrency, two automated client lifecycles and packaged routes. It does not measure physical-device frame rates or certify real 4v4 matches.

## Runner · v21

**Clothes → Model → Runner** is the default player. Select **Custom** to reuse the saved clothing pieces. Both use the saved face and hairstyle. The yellow pack follows the spine and has no inventory capacity of its own. Loot still controls carry limits. The mobile and browser clients ship the model and loader locally.

- The binary at `dist/models/runner.glb` has a 17-bone skin, a Spine-mounted pack and a looping Idle clip. Rebuild this original asset with `python3 tools/runner.py` using NumPy.
- `dist/runner.js` samples the Three.js animation and leg and arm poses for the existing renderers. The in-game Head socket displays the saved portrait. The traditional camera, physics and collision code still own the actor. Every GLB mesh has castShadow enabled. The renderers implement soft ground contact with a depth-aware blob.
- If loading fails, the player box remains and the message gives the model URL and reason. Restore the packaged asset or fix the server route, then reload. Run `npm test` to check the real GLB, placement, motion, fallback, server response and offline packaging.

To rebuild the offline Three.js bundle, run these commands from a clean development checkout. The shipped game requires no npm install.

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.10
echo 'export {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";export {AnimationMixer, Box3,Vector3,Quaternion,Matrix4} from "three";' | node_modules/.bin/esbuild --bundle --minify --format=iife --global-name=RunnerKit --footer:js="globalThis.RunnerKit=RunnerKit;" --outfile=dist/vendor/rig.js
sed -i 's/[[:blank:]]*$//' dist/vendor/rig.js
cp node_modules/three/LICENSE dist/vendor/three-license.txt
```
