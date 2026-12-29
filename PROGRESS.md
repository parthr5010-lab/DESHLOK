# DESHLOK · Development log

## Playable baseline

Continues the private GitHub history at 4302299 and production version 7. The existing origin, local profile, stats, saved keys and 78 OSM sectors were retained. Online matches are human-only Battle Royale. No Explore India or Free Roam.

## Characters and combat

- The shared character builder uses the supplied tactical references for silhouette and clothing and the project's Indian face texture atlas for facial colour. Three levels of detail, articulated joints, two-link limb IK, breathing, stride, punch and parachute poses. The figures are procedural, with visible geometric simplifications.
- Clothes offers ten settings including character, face, hairstyle, jacket, trousers, shoes and accessories. Rotate, drag, zoom, reset or save on this device. The room protocol sends selected appearances.
- Each participant starts with fists. No weapons, rounds, armour, helmet, backpack or supplies. The armory is a catalogue. Ground loot, landing cases, periodic supply crates, equipment visibility, melee, knockdown, timed revive, elimination, death loot and squad victory use the shared simulation.
- Solo training has eleven explicitly labelled bots. Difficulty changes response, sight and accuracy. Bots jump, steer, scavenge, seek cover, move towards safety, heal and fight. They do not drive. Training never enters matchmaking or updates online results.
- Rendering now adapts internal resolution to recent frame times. The HUD shows measured FPS. No device-specific frame rate is guaranteed.

## Map expansion

The original 78 map files are byte-identical to version 8. Added Ahmedabad · Kankaria Lake with an OSM shoreline, BRTS and the lakeside walkway, 488 road sections, 1,734 building footprints and new elevation and satellite data. Nagina Wadi garden props and paving are reconstructed. Select a district or search for a city, village or landmark. The 79 sectors cover parts of 36 states and union territories. The filter includes 34 Gujarat districts. The cache holds at most four sector data files and refreshes recently viewed entries.

## Verification

Node 24 checks cover 12 legacy configurations, 79 geographic sectors with day and night, seven simulated rooms with 2–16 clients, three training difficulties, unarmed inventory, melee, revive, result handling and snapshots. Chrome preview exercised a female outfit, aircraft jump, gliding to Atal Bridge, zero gear, opening the crate and equipping its contents. The new renderer still needs physical phone measurements.

## Open work

1. Improve facial motion and skinning, fabric and hair shading, pose blending, impact reactions and collision. Full skeletal deformation and photorealism are outstanding.
2. Verify eight real players on different networks before increasing limits. In the earlier live WebRTC check signalling worked but a direct connection timed out. Peer hosting needs a reliable fallback on restrictive networks. Dedicated authority, lag compensation, reconnects, anti-cheat, account saves, friends, voice and chat remain open. Do not treat protocol tests as human matches.
3. Extend verified geographic coverage. Reconstructed details include heights, façades, shops, signs and parked vehicles. Terrain is level in the play area. Outside terrain and regional satellite images provide context. Sectors load individually, without cross-border streaming.
4. Add vehicle driving and seats for humans and bots, advanced navigation, pedestrians, richer interiors, prone movement, swimming, climbing, grenades, attachments, first-person view, gyro, expanded weather and directional audio.
5. Improve squad lobby and profiles, cloud progression, ranked play and missions, remaining translations, control layout and quality settings. Verify on Samsung Galaxy A35 and PC with real players.
