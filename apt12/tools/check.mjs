import {model} from '../src/model.js';
import {walls,rooms} from '../src/plan.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const objects=model().children;
let triangles=0,vertices=0;
const bytes=[];
for(const o of objects){
  const g=o.geometry,v=g.attributes.position,n=g.attributes.normal;
  assert(v.array.every(Number.isFinite)&&n.array.every(Number.isFinite));
  vertices+=v.count;triangles+=g.index.count/3;
  const header=new Uint32Array([v.count,g.index.count,Number(!o.material.transparent&&o.userData.layer!=='cap'&&o.userData.layer!=='roof')]);
  for(const a of [header,v.array,n.array,Uint32Array.from(g.index.array)])bytes.push(Buffer.from(a.buffer));
}
for(const [,at,start,end,thick,holes] of walls){let cursor=start;for(const [a,b] of holes){assert(a>=cursor&&b>a&&b<=end);cursor=b}}
assert(rooms.length===10);assert(new Set(rooms.map(r=>r[0])).size===rooms.length);
if(process.argv.includes('--geometry'))fs.writeFileSync('geom.bin',Buffer.concat(bytes));
console.log({walls:walls.length,openings:walls.reduce((s,w)=>s+w[5].length,0),vertices,triangles,draws:objects.length});
