# DESHLOK · Development log

## Playable baseline

Continues the private GitHub history at 4302299 and production version 7. The existing origin, local profile, stats, saved keys and 78 OSM sectors were retained. Online matches are human-only Battle Royale. No Explore India or Free Roam.

## Characters and combat

- The shared character builder uses the supplied tactical references for silhouette and clothing and the project's Indian face texture atlas for facial colour. Three levels of detail, articulated joints, two-link limb IK, breathing, stride, punch and parachute poses. The figures are procedural, with visible geometric simplifications.
- Clothes offers ten settings including character, face, hairstyle, jacket, trousers, shoes and accessories. Rotate, drag, zoom, reset or save on this device. The room protocol sends selected appearances.
- Each participant starts with fists. No weapons, rounds, armour, helmet, backpack or supplies. The armory is a catalogue. Ground loot, landing cases, periodic supply crates, equipment visibility, melee, knockdown, timed revive, elimination, death loot and squad victory use the shared simulation.
- Solo training has eleven explicitly labelled bots. Difficulty changes response, sight and accuracy. Bots jump, steer, scavenge, seek cover, move towards safety, heal and fight. They can drive to distant objectives. Training never enters matchmaking or updates online results.
- Rendering now adapts internal resolution to recent frame times. The HUD shows measured FPS. No device-specific frame rate is guaranteed.

## Character motion and preview

The Clothes preview now has an independent Walk toggle alongside Face and 360°. The updated head uses the same texture atlas sampled at the visible surface in the preview. Hair follows a curved mesh. The character uses weighted torso twist, foot lift, arm swing and hit reactions in addition to joint IK. The scarf, straps, cuffs and boots have new geometry. This remains an original procedural rig. Photorealism and full skinning are still in progress.

## Map expansion

The original 78 map files are byte-identical to version 8. Added Ahmedabad · Kankaria Lake with an OSM shoreline, BRTS and the lakeside walkway, 488 road sections, 1,734 building footprints and new elevation and satellite data. Nagina Wadi garden props and paving are reconstructed. Select a district or search for a city, village or landmark. The 79 sectors cover parts of 36 states and union territories. The filter includes 34 Gujarat districts. The cache holds at most four sector data files and refreshes recently viewed entries.

## Server-backed play

HTTPS matchmaking and private rooms now use a Worker with D1 checkpoints, server-side simulation, a per-room revision check, anonymous session tokens, input bounds, duplicate input rejection and a 24-second reconnect window. The server advances in fixed steps when requests arrive. Added link invitations, measured request time and four preset squad messages. Optional direct rooms still use PeerJS. The next network milestone is testing real devices under load and reducing latency.

## Multiplayer stability update

A live two-client protocol check reached victory. Eight concurrent clients exposed a 503 during the seventh simultaneous join. Private room entry and readiness now each use a single conditional database write. Live input is queued per room, processed in batches and acknowledged only after the checkpoint is committed. The lobby now displays selectable invitation URLs, keeps close buttons above headings and restores a seat on same-tab reload during the reconnect window. Leaving explicitly discards the room reference.

## Verification

After the concurrent-join fix, eight scripted clients joined one private Kankaria room on the live v11 deployment. All became ready, dropped unarmed on the same flight, and saw the surviving squad win after the other squad left. This was a protocol test. Requests took several seconds from the test environment. It does not establish competitive latency or a match with eight real people.

Chrome preview checked both faces and the walking toggle. The character regression test checks both rigs with three hairstyles, crouching, knockdown, gear, the elbow solve, finite mesh coordinates, level of detail and preservation of the simulation state.

Node 24 checks cover 12 legacy configurations, 79 geographic sectors with day and night, seven simulated rooms with 2–16 clients, three training difficulties, unarmed inventory, melee, revive, result handling and snapshots. Chrome preview exercised a female outfit, aircraft jump, gliding to Atal Bridge, zero gear, opening the crate and equipping its contents. Chrome also selected Ahmedabad district and Kankaria Lake, opened a private server room and copied the invitation. Local SQL tests cover concurrent joins, readiness, 1v1, 2v2 and 4v4 protocol seats, retries, equipment, victory and session expiry. Two automated client instances played a local match. All 79 packaged maps were fetched in the Worker test. Chrome preview restored the same host and room on reload and returned to the lobby after leaving. Tests also covered eight concurrent inputs, repeated jumps, private squad callouts, a reload in flight and victory. Physical phone measurements are pending.

## Driving and mobile controls

Version 13 moves the existing car mesh into the dynamic scene. Every sector has at least 14 cars. Cyan symbols on the full map snap a landing pin to a nearby clear spot. Joystick and keyboard controls, an engine sound, a follow camera, working number plates, fuel and damage are active. One teammate can ride along. Only the simulation assigns seats, moves cars or accepts damage. Each match has its own collision state. Only changed cars travel in snapshots and server checkpoints.

Chrome preview on Kankaria verified a marked jump, boarding, acceleration to 33 km/h and exit. Cloud Chrome showed 12–14 FPS in this check. The Node suite covers 79 sectors, blocked boarding, driver handoff, vehicle destruction, dismounting, movement, bot driving and HTTP checkpoint recovery between clients. The live version 12 test repeated the eight-client flight and victory with several seconds per response.

## High-latency input fix

On live v13 a player could board a car but the second client did not see the expected movement. The room clock advanced past the entire valid input interval when a request arrived more than three seconds late. The server now simulates the first three seconds of the gap and expires controls after 475 ms. A 4.3-second SQL regression case checks both movement and automatic braking. This preserves a short input during a stall. Network latency remains an open issue.

The v14 production retest passed with two scripted HTTPS clients in Kankaria. The peer observed the same occupied car changing position and using fuel. The driver exited and the peer saw the empty seat. Requests in that run still took roughly 3–5 seconds.

## Camera and rendering controls

Version 15 adds first-person and third-person views on foot. The menu and N key switch perspective. Camera selection reaches the HTTPS simulation and direct host for aiming. Hands match the saved clothing and lower while using an optic. Aircraft, parachutes, knockdowns and vehicles retain external cameras. Enter now jumps even with the map button focused.

The pause menu saves the graphics preset, 30 or 60 FPS limit and camera to the existing local profile. Auto scales the internal image with recent frame times. Low trims secondary detail, reflections and bloom. Custom separates scale, adaptation and reflections. Day and night, controls and hit testing use the same underlying simulation at each setting.

Node checks cover the presets, adaptive bounds, camera transitions, fists, all twelve weapons, zoom and restoring a snapshot. Chrome preview at Kankaria verified selecting 30 FPS, first person, custom 50% resolution and reflections off, then landing unarmed, picking up the Ranger, and returning to third person. This preview still showed 12–13 FPS. Neither limit is a guaranteed frame rate.

## Character motion and landscape map selection · v16

- Players and training bots now use one articulated body through free fall, parachuting and combat. Two-link arm and leg IK, curved mesh sections at joints, a weighted spine, stride blending, breathing and recoil run locally. The existing face atlas supplies skin in the wardrobe and in nearby gameplay through UVs on WebGL and individual samplers on the software path. Hair, clothing seams, gloves and boots follow the pose.
- The renderer caches up to twelve head shapes, culls actors outside the view and selects detail by distance, zoom and graphics settings. It keeps the existing texture unit budget. Maps, profile keys, match rules and server state are unchanged.
- State and district filters open inside the landscape stage. Preview loads are guarded against stale completions. Done saves a ready selection and Close discards the preview. Viewport changes update the stage, camera and touch layout together.
- Verification included the Node suite across 79 sectors, character attributes, camera centring, pose isolation, protocol clients and training. Chrome checks covered the desktop wardrobe, switching Surat and Ahmedabad, cancelling a search, and a training jump through touchdown at 844 × 390, rotated 390 × 844 and 720 × 320. These were browser viewports. Physical Android hardware and multi-device real-player sessions remain unverified.

## Streets and character animation · v17

- Replaced the repeated balcony on mapped buildings with a 16-tile original texture atlas. Bay widths, floor counts, finish and plain wall sections vary. Interior walls, floors, ceilings and door-sized trim replace exterior wallpaper, long floating beams and solid shadow strips. The façades are reconstructed, not street-level surveys.
- Wall collision now follows each angled footprint. The lintel blocks the camera and shots above the doorway. Landing and roadside placement avoid roofs. Practice bots use a bounded local search to get around blocked paths. Complex dead ends can still require another route.
- The shared character rig has separate walk and run phases, heel and toe roll, planted support, hip shift, arm swing, facial contours and cloth folds. Packs and secondary weapons follow the torso. Clothes has Walk and Run previews. The player profile and save keys are unchanged.
- Touch Auto limits the initial render target and adapts faster. Lean rendering reduces unscoped scenery range while keeping cover beyond actor visibility. A repeatable comparison sampled the first of each 15th of the safe-road list at eye height on Atal Bridge, Kankaria, SG Highway and Maninagar. The 60 lean GPU meshes totalled 550,184 triangles versus 904,518 on v16. This is a geometry comparison, not a device FPS benchmark.
- All 12 Node suites passed, including 79 sectors, door and wall collision, a bot detour, gear, training, simulated 4v4, and Worker assets. Mesa linked both shader programs with and without derivatives. Browser checks covered day and night building samples, wardrobe controls, 1366 × 768 and 844 × 390 layouts, rotation to 390 × 844, and a Hard training jump through touchdown with fists. Chrome used software rendering and displayed 10–13 FPS during the training sample. Physical Galaxy A35 performance and hardware WebGL remain unverified.

## Android app and opening sequence · v18

- Added the Android WebView preview package `com.aarambhinteractive.deshlok.preview` with immersive sensor landscape, adaptive icon, Android Back, local game assets and 79 bundled sectors. Training uses local files. Public rooms still use the live HTTPS service and direct rooms use PeerJS. Browser saves are unchanged. The preview has its own local storage.
- The studio mark leads into a banked flight over the riverfront and a title reveal. Tap or press a key to skip. How to play lets you replay it or turn interface animations off. Reduced motion, invite links and seat recovery skip the opening. Short transitions cover the lobby, panels, map, match search, training, inventory, HUD and results.
- Run `node tools/test.mjs` for all 13 suites. For an SDK build, set `ANDROID_HOME` and `DESHLOK_KEYSTORE` to absolute paths, install SDK Platform 35 and Build Tools 35.0.0, JDK 17, Node 22+ and zip, then run `bash android/build.sh`. Keep the keystore outside the checkout. Use a retained release key and the intended production package before store distribution.
- This preview was built with ECJ 17 language mode, Android 14 API resources, D8, AAPT2 and apksig, targeting API 35 with API 26 minimum. APK v2/v3 verification passed with zero warnings. The package matched 119 staged files. All 13 suites passed, including simulated multiplayer, local-only map loading, empty-handed landing at Kankaria and two rendered flyover frames. Chrome tested the packaged page at 844 × 390, rotated the map picker, replayed the intro, toggled motion and exercised Back during training. Native installation, system callbacks, real-device networking, A35 frame rate and Play distribution remain unverified.

## Solo entry for squad training and four safe zones · v19

- Added Squad to local training. The player and three labelled bots face 50 enemy bots in 13 teams. The last team is a pair. Mode selection follows the lobby or the training toggle. A lone Squad host can leave the online room for a bot match. The real-player queue and online records stay separate.
- Added team jumps and marker changes, nearby loot, formation movement, combat support, and a four-second teammate rescue. Staggered distant simulation and capped local path searches. Solo practice still has 11 opponents.
- Shared four moving safe zones across practice, hosted and direct matches. The map shows the white target, route to safety and damaging blue area. The HUD shows the round, timer, bearing, distance and a ten-second warning. Active older checkpoints keep their schedule.
- All 14 Node suites passed. Checked 316 map and seed combinations for zone placement, plus completed squad simulations at Atal Bridge, Kankaria and Maninagar. Chrome exercised the lone-host exit, Solo/Squad switch, 54 participants, jump, map, empty-handed landing and pause on the bundled client. The preview displayed 12–13 FPS during the sampled drop. This is not a phone benchmark.
- Android preview version 19 keeps the v18 package and signing certificate. Verified v2/v3 signatures, all 119 bundled assets and the 79 unchanged map files. Physical A35 installation, frame rate and human multiplayer field testing remain pending.

## Free look, controls and driving · v20

- Continued from GitHub 1ac26a6 and hosted v19. Hold and drag the eye to orbit independently while moving, falling, knocked, riding or watching. Release restores aim. FPP and scope selection are preserved. Spectator arrows prioritise living squad members and skip eliminated players. Knockdown closes inventory and clears held inputs.
- Added separate on-foot and vehicle layouts with position, size, opacity, reset, cancel and save. The sliders icon opens Controls from the lobby or pause menu. Layouts and sensitivity use a separate device-local key. Existing stats, maps and outfits remain unchanged.
- Added camera axes, free look, steering, firing and five scope sensitivities. Each of the 12 guns has vertical pull sensitivity for manual recoil correction and a separate training-only kick slider. Server and direct matches retain standard weapon kick.
- Added independent steering, accelerator, reverse, brake, entry, exit, seated firing and reload. The brake overrides throttle without exiting. Exit still brakes before dismount. Both seats use a simplified above-roof firing origin. Existing car damage and seat handover remain in place.
- All 15 Node suites passed including 79 sector checks, 54-person squad training, room protocol, SQL controls, camera isolation and seat tests. Chrome tested the packaged page at 844 × 390 and 720 × 320, rotation, desktop mode, settings persistence across editor openings and Back. Local test fixtures exercised car entry, shots, braking, exit, knockdown and teammate switching. The remote preview ran at about 12–13 FPS in this test. This does not measure Samsung performance.
- Android preview v20 has the v19 signing certificate, package ID and DEX. APK v2 and v3 verification had no warnings. All 121 client files matched staging, including all 79 unchanged map files. Physical phone installation, multi-finger feel, A35 FPS and live human matches still need field testing.

## Rigged Runner · v21

- Continued from GitHub 2dff015 and hosted v21 with the full-viewport intro. The default player now wears a black hoodie, dark jeans, yellow trainers and a cosmetic yellow backpack. The pack is a direct child of Spine. Existing face and hair choices work on the new head socket. Clothes → Model → Custom restores the earlier clothing controls.
- Added the original 1.75 m GLB, 17-bone skin, Three.js GLTFLoader and AnimationMixer with looping Idle. Walk, run, crouch, jump, dive, parachute, melee and weapon poses use the game motion state. No simulation, hit tests, map files, profile keys or starting equipment were replaced. A missing or invalid model produces a box with an on-screen reason.
- Cast shadows are enabled on every loaded mesh. WebGL and Canvas draw a soft contact shadow and sample the local walking surface. These renderers do not yet produce full skeletal shadow maps.
- All 16 Node suites passed. The Khronos glTF validator returned zero errors and warnings. Four shader variants linked. Chrome previews covered the 844 × 390 and desktop wardrobe, outfit switch, movement, jump, glide and empty-handed landing in Ahmedabad. Remote browser training showed roughly 12–13 FPS. Physical A35 performance, installation and real human match testing remain open.
- Android preview v21 uses the v20 package ID and signing certificate. The APK passed v2/v3 signature checks without warnings. All 125 bundled client files and the new DEX matched staging. All 79 map resources matched v20.

## Open work

1. Improve shoulder, facial and hand deformation, equipment contact and collision. The Runner and procedural Custom outfits still need more detailed skinning, expression control and motion capture for photorealism.
2. Verify eight real players on different networks before increasing limits. In the earlier live WebRTC check signalling worked but a direct connection timed out. The new HTTPS path bypasses direct negotiation. Continuous dedicated servers, lag compensation, account authentication, stronger anti-cheat, cloud saves, friends, voice and free text chat remain open. Do not treat protocol tests as human matches.
3. Extend verified geographic coverage. Reconstructed details include heights, façades, shops, signs and parked vehicles. Terrain is level in the play area. Outside terrain and regional satellite images provide context. Sectors load individually, without cross-border streaming.
4. Improve steering around obstacles, suspension, cabin details and road navigation, pedestrians, richer interiors, prone movement, swimming, climbing, grenades, attachments, gyro, expanded weather and directional audio.
5. Improve squad lobby and profiles, cloud progression, ranked play and missions, remaining translations, extra HUD presets and profiling on slower GPUs. Verify on Samsung Galaxy A35 and PC with real players.
