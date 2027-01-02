# DESHLOK · The Indian Open World

## Continue the existing game

Read this file and the latest entries in [PROGRESS.md](PROGRESS.md) before each increment. Start at the latest GitHub commit, retain V20 and later work, and back up the source before migration. Preserve working features, all 79+ sectors, assets, player progress, saved outfits, controls, keys, Android identity and signing continuity. Track verified results and open work separately in the progress log. These requirements are targets.

## Platform and migration

- Ship landscape, full-screen Battle Royale on Android and PC. Prioritize Samsung Galaxy A35. Keep menus closed during map changes. Default to English and retain language options.
- Keep the JS/WebGL client playable and optimize it while adding UE5 in a separate development branch. Prove one playable Ahmedabad sector first. Replace systems incrementally after gameplay parity and performance checks.
- Use UE5 Mobile Renderer, C++ gameplay, Blueprints, UMG, native Android SDK/NDK, Chaos physics and vehicles, Niagara, Animation Blueprints, Control Rig, World Partition, AI Behavior Trees and Perception. Retain Python geography tools. Use PostgreSQL/Supabase for persistent player data.

## Performance

- Target stable 30 FPS on A35, enable 45/60 after device verification and target 60+ on suitable PCs. Offer Smooth, Balanced, HD, HDR, Ultra, Custom and Auto. Prioritize touch response, consistent frame pacing, memory, load time, heat and battery life.
- Profile CPU, GPU and network separately. Use instancing, batching, pooling, LOD/HLOD, frustum and occlusion culling, ASTC textures, asynchronous streaming, dynamic resolution, geometry caching and appropriate threading. Reduce shader, collision, physics and distant AI costs. Scale reflections, shadows, Lumen and Nanite to tested device capabilities.

## Characters and world

- Original Indian characters and names, weighted skeletal rigs, skin, hair, blinking, expressions, clothing customization, foot IK and attached gear. Blend idle, walk, sprint, crouch, jump, crawl, climb, swim, parachute, landing, aim, recoil, reload, knockout, rescue and elimination.
- Retain the 1.75 m Runner, black hoodie, dark jeans, yellow shoes and spine-mounted yellow pack. Preserve position, hitbox, foot contact, idle mixer and soft shadow. Keep the web GLTFLoader path `/models/runner.glb`, visible error and box fallback. Preserve Custom outfits.
- Cover 28 states and 8 union territories with state, district, city, village and landmark selection. Prioritize Gujarat, Ahmedabad, Sabarmati Riverfront, Atal Bridge, SG Highway and BRTS. Support 2×2 and 4×4 km battlefields and seamless streaming. Retain GPS, OSM, elevation and licensed imagery with [attribution](data/SOURCES.md). Mark missing data and reconstructed details.
- Vary Indian buildings, interiors, streets, shops, signs, number plates, vegetation, water, cars, cabins and suspension. Use PBR materials, lighting, shadows, reflections, dynamic weather and day/night cycles.

## Matches and services

- Battle Royale only, Solo/Duo/Squad, aircraft path, landing markers, parachuting, unarmed landing, randomized loot, limited bags, guns, optics, attachments, healing, supply drops, four shrinking zones, knockdown, revive, elimination, spectating and team victory.
- Preserve FPP/TPP, independent free look while knocked, teammate switching, driver/passenger controls, brake, reverse, enter/exit and vehicle combat. Include editable HUD, per-gun recoil and scope sensitivity, gyro, minimap, team/enemy indicators and directional footsteps and shots.
- Keep training separate from online records. Retain Solo practice and Squad practice with three AI allies and 50 enemies. Bots loot, fight, take cover, drive, rotate and revive.
- Move hosted play to real-time authoritative dedicated servers with prediction, lag compensation, reconnect and anti-cheat. Keep matchmaking, private rooms and invites. Add accounts, friends, team voice/chat, cloud saves, ranks and missions. Validate 8 → 16 → 32 → 50 → 100 players under load, distinguishing simulated clients from real devices.

## Delivery

Use modular code and original or licensed assets. Keep secrets and signing keys outside Git. Test, fix regressions, commit small changes, push and deploy verified releases. Record build status, device, scene, FPS, frame times, memory, load times and remaining gaps. Provide source, backup, APK and benchmarks when verified. If a tool is missing, record the gap and continue independent work. Keep updates short.
