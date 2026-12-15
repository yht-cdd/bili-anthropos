import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI=Math.PI, V=T.Vector3;
let seed=8312;
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const paint={};
export function surface(id,hex,roughness=.8,metalness=0,map='',extra={}){
  const m=new T.MeshStandardMaterial({color:hex,roughness,metalness,...extra});
  m.name=id; m.userData.tex=map; paint[id]=m;return m;
}
for(const [id,c] of Object.entries({wall:0xf1ede6,cream:0xf7f2e8,plinth:0xcfc4b6,edge:0x494641,base:0xb7aea1,
  lut:0x8d8377,sand:0xc2ad99,stone:0xb6aca2,coal:0x282927,black:0x151515,paper:0xfdf8ed,
  olive:0x69714e,sage:0x7a8778,clay:0x9f5637,forest:0x384c3a,honey:0xc3955e,petrol:0x394a50,
  bark:0x57372c,earth:0x302720,leaf:0x446029,leaf2:0x7f903f,leaf3:0x264533,ink:0x333335}))surface(id,c);
surface('oak',0xffffff,.45,0,'white_oak_veneer').color.multiplyScalar(1.33);
surface('walnut',0xffd1ae,.42,0,'american_walnut_veneer');
surface('ash',0xfff9f1,.59,0,'white_oak_veneer').color.multiplyScalar(1.72);
surface('plank',0xffedff,.49,0,'rectangular_parquet').color.multiply(new T.Color(1.91,2.07,3.71));
surface('marble',0xd4e0ff,.38,0,'marble_01').color.multiplyScalar(1.62);
surface('tile',0xe4eeff,.53,0,'marble_01').color.multiplyScalar(1.05);
for(const [id,col] of Object.entries({linen:0xe1d2bd,ivory:0xfff9ef,moss:0x949a83,taupe:0xa08b7c,rust:0xb26e4b,slate:0x505f64,bisque:0xc6b6aa,carpet:0xcdbda7})){
  surface(id,col,.91,0,'rough_linen').color.multiply(new T.Color(3.12,2.34,1.65));
}
surface('brass',0xc1965c,.32,.74);surface('steel',0x9b9b94,.24,.86);surface('frame',0x383836,.4,.53);
surface('screen',0x15181c,.16,.46);surface('white',0xfbf8f1,.21);surface('ceramic',0xa9aca3,.33);
surface('mirror',0xbbc3c4,.09,.85);
surface('glass',0x93b5bc,.14,.32,'',{opacity:.17,transparent:true,depthWrite:false,side:T.DoubleSide});
surface('frost',0xd9e8ec,.69,.03,'',{opacity:.78,transparent:true,depthWrite:false,side:T.DoubleSide});
surface('glow',0xfff1da,.33,0,'',{emissive:0xffd89f,emissiveIntensity:2.5});
surface('veil',0xf4f1eb,.92,0,'',{transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false});
export function group(p,name,x=0,y=0,z=0,rot=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=rot;p?.add(g);return g}
export function layer(g,id){g.userData.layer=id;return g}
export function mesh(p,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,typeof mat==='string'?paint[mat]:mat);m.position.set(x,y,z);p.add(m);return m;
}
const cuts=(n)=>n>.22?Math.ceil(n/.105):1;
export function box(p,m,x,y,z,w,h,d,r=0){
  const geo=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d,cuts(w),cuts(h),cuts(d));
  const tex=paint[m]?.userData.tex;
  if(tex){
    const {uv,normal:n,position:v}=geo.attributes;
    const scale=tex==='rough_linen'?.53:m==='plank'?2.6:1.48;
    for(let i=0;i<v.count;i++){
      const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i));
      let u=a>.6?v.getZ(i):v.getX(i),t=b>.6?v.getZ(i):v.getY(i);
      if((m==='oak'||m==='ash'||m==='walnut')&&w>h&&w>d)[u,t]=[t,u];
      uv.setXY(i,(u+.36*x)/scale,(t+.47*z)/scale);
    }
  }
  return mesh(p,geo,m,x,y,z);
}
export function cyl(p,m,x,y,z,r,h,rb=r,n=24){return mesh(p,new T.CylinderGeometry(r,rb,h,n,Math.ceil(h/.27)),m,x,y,z)}
export function ball(p,m,x,y,z,a,b=a,c=a,n=16){return mesh(p,new T.SphereGeometry(1,n,Math.ceil(n*.66)).scale(a,b,c),m,x,y,z)}
export function rod(p,m,a,b,r,rb=r,n=10){
  const u=new V(...a),v=new V(...b),c=u.clone().lerp(v,.5),o=cyl(p,m,...c.toArray(),r,u.distanceTo(v),rb,n);
  o.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize());return o;
}
export function lathe(p,m,x,y,z,profile,n=32){return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z)}
export function grid(p,m,u,v,fn){
  const g=new T.PlaneGeometry(1,1,u,v),a=g.attributes.position;
  for(let j=0;j<=v;j++)for(let i=0;i<=u;i++)a.setXYZ(j*(u+1)+i,...fn(i/u,j/v));
  g.computeVertexNormals();return mesh(p,g,m);
}
export function tube(p,m,path,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>new V(...a))),path.length*4,r,8),m)}

// Freeze local transforms and batch opaque objects by material and cutaway layer.
export function batch(root){
  const sets=new Map();root.updateMatrixWorld();
  root.traverse(o=>{
    if(!o.isMesh)return;
    let parent=o;while(parent&&!parent.userData.layer)parent=parent.parent;
    const mode=parent?.userData.layer||'common',id=mode+':'+o.material.name;
    if(!sets.has(id))sets.set(id,{mode,material:o.material,items:[]});
    let geo=o.geometry; if(!geo.index)geo=mergeVertices(geo,.00001);
    geo.applyMatrix4(o.matrixWorld);sets.get(id).items.push(geo);
  });
  const result=group(null,'Residence 12');
  for(const [id,{items,mode,material}] of sets){
    const o=mesh(result,mergeGeometries(items),material);o.name=id;o.userData.layer=mode;
    o.castShadow=!material.transparent&&mode!=='cap';o.receiveShadow=!material.transparent;
  }
  return result;
}
