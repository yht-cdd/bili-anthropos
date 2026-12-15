import * as T from 'three';
import {paint} from './kit.js';

function print(n){
  const paper=document.createElement('canvas');paper.width=512;paper.height=640;
  const c=paper.getContext('2d');c.fillStyle='#f4ecdd';c.fillRect(0,0,512,640);
  let seed=11+n;const r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const hues=[['#d8c4ac','#928677','#343d37','#18221e'],['#debe9d','#b16949','#9d8d7c','#303432'],['#e1dcd1','#a69983','#81796e','#3e4942']][n%3];
  c.fillStyle=hues[0];c.beginPath();c.arc(n===1?331:168,188,113,0,7);c.fill();
  for(let i=0;i<4;i++){
    c.fillStyle=hues[i];c.beginPath();c.moveTo(0,640);
    for(let j=0;j<=512;j++)c.lineTo(j,306+84*i+Math.sin(j*.009+i+n)*81+Math.cos(j*.024+i*4)*12+r()*12);
    c.lineTo(512,640);c.fill();
  }
  for(let i=0;i<69000;i++){c.fillStyle=r()>.32?'#ffffff20':'#312d2414';c.fillRect(r()*512,r()*640,r()*5,r()*3)}
  const tex=new T.CanvasTexture(paper);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export async function materials(scene,model,renderer){
  const loader=new T.TextureLoader(),textures={};
  await Promise.all(Object.keys(MEDIA).filter(k=>k!=='light').map(async k=>{
    const t=await loader.loadAsync(MEDIA[k]);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
    if(!k.endsWith('_n'))t.colorSpace=T.SRGBColorSpace;textures[k]=t;
  }));
  const pano=textures.greenwich_park;pano.mapping=T.EquirectangularReflectionMapping;
  scene.environment=pano;scene.backgroundRotation.y=Math.PI/2;scene.environmentRotation.y=Math.PI/2;
  scene.backgroundBlurriness=.026;
  for(const m of Object.values(paint)){
    const key=m.userData.tex;
    if(key){
      m.map=key.startsWith('print')?print(+key.slice(-1)):textures[key];
      if(textures[key+'_n']){m.normalMap=textures[key+'_n'];m.normalScale.setScalar(key==='rough_linen'?.31:.47)}
    }
    m.vertexColors=true;
  }
  const bake=MEDIA.light?atob(MEDIA.light):null;
  const valid=bake&&bake.length===model.children.reduce((s,o)=>s+o.geometry.attributes.position.count*2,0);let k=0;
  for(const m of model.children){
    const g=m.geometry,pos=g.attributes.position,color=new Float32Array(pos.count*3);
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
      const ao=valid?bake.charCodeAt(k++)/255:1,trans=valid?bake.charCodeAt(k++)/255:.2;
      const light=.76+.71*trans+.26*Math.exp(-Math.min(Math.abs(10-z),z)*.83);
      const socket=(a,b,c,power)=>power*Math.exp(-2.7*((x-a)**2+(z-c)**2+(y-b)**2));
      const warm=socket(6.44,1.88,4.38,.48)+socket(.62,.76,9.39,.62)+socket(.62,.76,6.91,.62)+socket(4.92,1.44,9.2,.6)+socket(10,1.08,7.34,.62)+socket(3.7,1.4,1.56,.32)+socket(5.71,1.4,1.36,.31);
      const ambient=(.17+.83*ao**1.45)*light;
      color[j*3]=ambient+warm;color[j*3+1]=ambient*.982+warm*.56;color[j*3+2]=ambient*.953+warm*.27;
    }
    g.setAttribute('color',new T.BufferAttribute(color,3));
  }
  scene.userData.baked=!!valid;
  const shade=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++){
    const x=Math.abs(i%64-31.5)/32,z=Math.abs(Math.floor(i/64)-31.5)/32;
    shade[4*i+3]=Math.round(255*Math.max(0,1-x**3)**2*Math.max(0,1-z**3)**2);
  }
  const soft=new T.DataTexture(shade,64,64);soft.magFilter=T.LinearFilter;soft.needsUpdate=true;
  function contact(x,y,z,w,d,opacity){
    const s=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:soft,opacity}));
    s.position.set(x,y,z);s.rotation.x=-Math.PI/2;s.renderOrder=-1;scene.add(s);
  }
  for(const [x,z,w,d] of [[5.65,7.83,1.67,3.63],[6.84,7.53,1.25,1.99],[6.07,8.72,1.45,1.46],[10.19,7.86,1.43,2.44],[1.41,8.145,2.99,2.74],[1.4,1.77,2.85,2.23],[10.57,1.77,2.85,2.23]])contact(x,.026,z,w,d,.35);
  for(const [x,z,w,d] of [[6.44,4.383,3.46,2.23],[8.39,7.78,.97,3.92],[4.46,7.77,.97,3.57],[8.04,9.35,.66,.67],[4.9,9.19,.61,.61],[1.45,6.49,3.26,1.25],[11.55,7.56,.94,4.04],[1.39,3.72,2.86,1.3],[10.64,3.72,2.77,1.3]])contact(x,.005,z,w,d,.28);
  for(const [x,z,w,d] of [[6.91,7.3,.32,.32],[6.738,7.419,.21,.22],[6.91,7.838,.43,.42],[6.748,7.08,.27,.27]])contact(x,.411,z,w,d,.35);
  const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(0xfffbf5,0xd2c2b2),bounce=new T.DirectionalLight(0xdceafd,1);
  bounce.position.set(-2,3,-6);sun.target.position.set(6,0,5.5);sun.castShadow=true;
  const sc=sun.shadow.camera;Object.assign(sc,{left:-8.5,right:8.5,bottom:-8.5,top:8.5,near:1,far:52});sc.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(innerWidth<700?2048:3072);sun.shadow.bias=-.00008;sun.shadow.normalBias=.012;sun.shadow.radius=3;
  scene.add(sun.target,sun,fill,bounce);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  return function illuminate(inside,late){
    scene.background=inside?pano:null;scene.backgroundIntensity=late?1.11:1.72;
    renderer.toneMappingExposure=inside?1.12:1.035;
    fill.intensity=inside?1.49:1.32;bounce.intensity=inside?.54:.47;scene.environmentIntensity=inside?.58:.54;
    sun.color.set(late?0xffbc7a:0xffecd1);sun.position.set(...(late?[-6,9,23]:inside?[13,13,23]:[.3,16,12]));
    sun.intensity=inside?(late?5.4:4.4):(late?2.16:1.91);
    if(late){fill.intensity*=.83;bounce.intensity*=.65}
    renderer.shadowMap.needsUpdate=true;
  };
}
