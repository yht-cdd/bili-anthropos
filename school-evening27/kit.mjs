import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import fs from 'node:fs';
export {T};
export function rng(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
export function group(p,x=0,y=0,z=0,a=0){const v=new T.Group();v.position.set(x,y,z);v.rotation.y=a;p.add(v);return v}
export function mat(name,color,roughness=.55,metalness=0,o={}){const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});m.name=name;m.userData=o;if(o.em){m.emissive.copy(m.color);m.emissiveIntensity=o.em}return m}
export function mesh(p,m,g,x=0,y=0,z=0){const v=new T.Mesh(g,m);v.position.set(x,y,z);p.add(v);return v}
let cube=new T.BoxGeometry(),quad=new T.PlaneGeometry();
export function box(p,m,x,y,z,w,h,d,r=0){if(r)return mesh(p,m,new RoundedBoxGeometry(w,h,d,1,r),x,y,z);let v=mesh(p,m,cube,x,y,z);v.scale.set(w,h,d);return v}
export function cyl(p,m,x,y,z,a,b,h,n=16){return mesh(p,m,new T.CylinderGeometry(a,b,h,n),x,y,z)}
export function ball(p,m,x,y,z,a,b,c,n=16){let v=mesh(p,m,new T.SphereGeometry(1,n,Math.max(4,n>>1)),x,y,z);v.scale.set(a,b,c);return v}
export function plane(p,m,x,y,z,w,h,a=0,b=0){let v=mesh(p,m,quad,x,y,z);v.scale.set(w,h,1);v.rotation.set(b,a,0,'YXZ');return v}
export function rod(p,m,a,b,r,n=8){let A=new T.Vector3(...a),B=new T.Vector3(...b),u=A.clone().lerp(B,.5),v=cyl(p,m,...u,r,r,A.distanceTo(B),n);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return v}
export function tube(p,m,points,r,n=12,s=5){return mesh(p,m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),n,r,s))}
export function light(p,x,y,z,color,power,rx=.1,ry=.1,rz=.1,down=0){const v=new T.PointLight(color,power);v.position.set(x,y,z);v.userData={rx,ry,rz,down};p.add(v);return v}
const arr=v=>v.toArray();
export function exportScene(scene,frames){
 scene.updateMatrixWorld(true);const mlist=new Map(),lights=[],meta=[];let nf=0,nm=0;
 const fd=fs.openSync('model.bin','w'),buf=new Float32Array(25*8192);let at=0;
 const flush=()=>{if(at)fs.writeSync(fd,buf.subarray(0,at));at=0};
 scene.traverseVisible(o=>{
  if(o.isPointLight){let {rx,ry,rz,down}=o.userData;lights.push([...arr(o.getWorldPosition(new T.Vector3())),...arr(o.color.clone().multiplyScalar(o.intensity)),rx,ry,rz,down]);return}
  if(!o.isMesh)return;nm++;let m=o.material,g=o.geometry,idx=g.index?.array;
  if(!mlist.has(m)){const {mode='uv',tex='-',em=0,pass=0,mirror=0}=m.userData;mlist.set(m,mlist.size);meta.push([...arr(m.color),m.roughness,m.metalness,em,pass,mirror,mode,tex]);}
  let id=mlist.get(m),norm=new T.Matrix3().getNormalMatrix(o.matrixWorld),pos=g.attributes.position;if(!g.attributes.normal)g.computeVertexNormals();let n=g.attributes.normal,uv=g.attributes.uv;
  const vert=new Float32Array(pos.count*8); let p=new T.Vector3();for(let k=0;k<pos.count;k++){
   p.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld).toArray(vert,k*8);p.fromBufferAttribute(n,k).applyNormalMatrix(norm).toArray(vert,k*8+3);if(uv){vert[k*8+6]=uv.getX(k);vert[k*8+7]=uv.getY(k)}
  }
  for(let k=0;k<(idx?idx.length:pos.count);k+=3){buf[at++]=id;for(let j=k;j<k+3;j++){let l=(idx?idx[j]:j)*8;for(let b=0;b<8;b++)buf[at++]=vert[l+b]};nf++;if(at===buf.length)flush()}
 });flush();fs.closeSync(fd);
 fs.writeFileSync('scene.txt',[[nf,meta.length,lights.length,frames.length],...meta,...lights,...frames].map(a=>a.join(' ')).join('\n')+'\n');console.log({meshes:nm,triangles:nf,lights:lights.length,materials:meta.length});
}
