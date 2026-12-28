# DESHLOK · દેશલોક

**The Indian Open World**  
Aarambh Interactive · Gujarat, India

## Original browser game backup

The archived game still opens under its historical name, Dropline. The six recoverable versions are preserved in order, ending with v6. The working source and all of its runtime assets are in `dist/`. This is a buildless HTML, CSS and JavaScript game. It does not require a package install.

From the repository root, run the following for a local session.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8080/> in a WebGL-capable browser. Use landscape orientation on a phone. Existing player preferences and progress stay in the browser on the original origin. They are not included in this backup.

## Check the simulation

Run `node tests/smoke.cjs` with Node.js 20 or newer. The tests cover map sizes, weapon choice, solo and squad settings, lighting transitions, manual and automatic parachutes, landing and network state serialization. They do not measure mobile frame rates or test live multiplayer.

## Version history and privacy

Each imported snapshot records its original source commit ID. The backup commit IDs differ because hosting metadata and the bundled PeerJS TURN relay credentials are excluded. The original server and player data are unchanged. The existing peer rooms still use external signaling and STUN. Connections on restrictive networks may require a separately configured TURN service. Do not place long-lived credentials in client files.

The ZIP edition includes a Git bundle with six archive tags and a standalone HTML copy of v6. To restore the full sanitized history, run `git clone DESHLOK.bundle DESHLOK` from the extracted ZIP folder. To verify the extracted files, run `sha256sum -c SHA256SUMS`. Keep the original bundle separate from the restored working tree.

The hosted source ends at v6. It contains the existing browser simulation and peer-hosted rooms with AI participants. A subsequent unsaved experimental build, a dedicated multiplayer server and a nationwide world are outside this archive.
