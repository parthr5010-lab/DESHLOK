// No browser or third-party packages required. This checks simulation and serialization only.
const assert = require('node:assert/strict');
require('../dist/island.js');
require('../dist/vehicles.js');
require('../dist/match.js');
require('../dist/network.js');
const D = globalThis.Drop;
assert.equal(D.weapons.length, 12);
let n = 0;
for (const map of [0, 1, 2]) for (const km of [2, 4]) for (const squad of [false, true]) {
  const options = {map, km, squad, guns: [n], lighting: 'auto'};
  const g = new D.Match(420 + n, squad, options);
  assert.equal(g.map.size, km * 1000);
  assert.equal(g.map.id, map);
  assert.equal(g.me.wep,-1);assert.deepEqual(g.me.slots,[]);
  assert.equal(g.me.air, 3);
  for (const [time, night] of [[0,false], [33,true], [63,false], [93,true], [123,false]]) {
    g.skyTime = time;
    g.syncLight();
    assert.equal(g.map.night, night);
    assert.equal(g.darkness, Number(night));
  }
  g.setLighting('night');
  assert.equal(g.darkness, 1);
  g.setLighting('day');
  assert.equal(g.darkness, 0);
  g.setLighting('auto');
  g.exit();
  assert.equal(g.me.air, 2);
  if (squad) {
    g.exit();
    assert.equal(g.me.air, 1);
  }
  for (let step = 0; step < 9000 && g.me.air; step++) g.descend(g.me, 1 / 60);
  assert.equal(g.me.air, 0);
  assert.equal(g.me.y, 0);
  assert.ok([g.me.x,g.me.z].every(v => Number.isFinite(v) && Math.abs(v) < g.map.edge));
  assert.ok(g.map.pickups.some(p => p.live && p.items));
  assert.ok(g.events.some(event => Object.values(event).includes('land')));
  n++;
}
const settings = {lighting:'auto', map:1, guns:[1,6], km:4, squad:true};
const host = new D.Match(77, false, settings);
const peer = new D.Match(77, true, {...settings, me:1});
for (const t of [1,32,65,93]) {
  host.skyTime = t;
  host.syncLight();
  host.actors[1].hp = 95 - t;
  const frame = JSON.parse(JSON.stringify(D.snapshot(host,1,[])));
  D.restore(peer,frame);
  assert.equal(peer.skyTime,host.skyTime);
  assert.equal(peer.map.night,host.map.night);
  assert.equal(peer.me.hp,host.actors[1].hp);
  assert.equal(peer.me.wep,-1);
}
assert.throws(() => D.restore(peer,{}), /Bad frame/);
console.log(n + ' gameplay combinations, 4 network state round trips and malformed frame rejection passed.');
