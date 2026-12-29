# DESHLOK · દેશલોક

**The Indian Open World**  
28 States • 8 Union Territories • One World  
Aarambh Interactive · Gujarat, India  
Every World Begins Here.  
Made in India. Built for the World.

## Play

Serve the contents of `dist/` together over HTTPS or localhost. The map loader fetches JSON on demand, so opening a file directly will not work. No build step is required. The Android package identifier in the brand configuration is a proposal. This repository publishes a landscape browser game.

1. Choose a sector, team size and lighting. Choose **Clothes** to rotate and customize your character. Save the outfit to carry it into matches.
2. **Find match** uses a shared queue for the same location and team size. The first player hosts. It starts with two complete opposing teams of one, two or four people.
3. For **Private room**, the host shares a seven-character code and keeps the game open. Others join with that code. A room accepts at most 16 players. Seats fill in join order. Wait until every device has loaded the map and both sides have complete teams.
4. Mark your landing on the minimap, jump, steer, collect supplies and stay inside the ring. Day, rainy night and automatic time use the same clock for all players.

Everyone lands with **fists**. Open nearby loot with G, use I for inventory and press T near a knocked teammate for a four-second rescue. The armory is a reference catalogue. Find weapons in play.

**Bot training** is separate solo practice with 11 labelled opponents and three difficulty levels. It needs the selected map. Training results do not affect online records.

There are no bots in online matchmaking. Direct WebRTC connections use PeerJS signalling and STUN. Other participants may learn your network address. Restrictive networks may fail without TURN. The host simulates movement, shots, zone changes and loot and sends snapshots. Leaving removes the player. Closing the host ends the room. This peer-hosted version is not a trusted competitive server. No hosted voice relay or 100-player service is included.

## Coverage

79 separate two-kilometre sectors cover parts of all 36 states and union territories. Choose a state and district or search for a city, village or landmark. Select Gujarat to see five Ahmedabad sectors, including Kankaria Lake. Ground shapes use real map coordinates. The Sabarmati, Atal Bridge centre line, SG Highway and named BRTS ways appear in their respective sectors. Buildings use sampled OSM outlines, simplified collision, estimated heights when necessary and illustrative façade textures. Cars are parked scenery, plates and storefronts are fictional. Water slows movement. The interior ground plane is level. Elevation informs the outer terrain. NASA imagery is for regional context. This is neither a continuous map of India nor a road navigation product.

See [geographic sources and rebuild steps](data/SOURCES.md). Artwork and the texture atlas use project assets. The radio, controls, weapons and profile storage continue from version 6. Existing local save keys are kept for compatibility. Three legacy test environments are inaccessible in the menu. The private Git history retains the original six revisions. No credentials for hosting, databases or private relays belong in the client or Git.

## Code

See [development progress](PROGRESS.md) for completed work, test boundaries and next steps.

- `dist/wardrobe.js`, `clothes.js`, `faces.webp` build the shared outfit and 3D preview.
- `dist/training.js` implements the local bot controller.

- `dist/brand.js`, `game.webmanifest`, `index.html`, `setup.js`, `locale.js`, `india.css` handle branding, selection and controls.
- `dist/locations.js`, `maps/`, `india.js`, `island.js` load sector data, place cover and supplies and resolve collision.
- `dist/cities.js`, `render.js`, `scenery.js`, `actors.js`, `overlay.js` draw buildings, roads, water, signs, combatants and HUD.
- `dist/game.js`, `match.js`, `network.js` run the client and match protocol.

## Checks

Run from the project root with Node.js 24.

```sh
node tests/smoke.cjs
node tests/geography.cjs
node tests/world.cjs
node tests/rooms.cjs
node tests/training.cjs
```

These cover the v6 regression harness, map inputs, meshes, drop logic and the host and client protocol with in-process transport. They do not measure frame rates or certify inter-device connectivity.
