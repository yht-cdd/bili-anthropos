import * as T from 'three';
import {makeBird} from './bird.js';
import {makeBike} from './bike.js';

const {sin,cos,PI,exp}=Math, v=(...a)=>new T.Vector3(...a);
export const mix=(a,b,k)=>a+(b-a)*k;
export const smooth=(a,b,t)=>{const q=Math.min(1,Math.max(0,(t-a)/(b-a)));return q*q*(3-2*q)};
const gauss=(t,m,s)=>exp(-(((t-m)/s)**2));
export function shot(t){
  const wind=smooth(3.65,6.72,t)-smooth(8.48,10.75,t), look=smooth(17.52,19.46,t);
  const phase=PI*2*(.19+t*1.038+1.48*smooth(2.7,8.8,t)-.64*smooth(9.2,14.3,t)-.47*smooth(16,21,t));
  const tilt=.033*sin(t*2.16)+.88*wind-.139*gauss(t,10.69,.86)-.105*gauss(t,3.28,.65);
  let yaw,elev,dist,focus,roll,plate,scale,x,y,angle,defocus,zoom;
  if(t<5){
    const a=smooth(-.55,4.83,t), fall=smooth(3.54,5.4,t);
    yaw=mix(-.61,.09,a);elev=.055+.055*sin(t*.85);dist=10.2-3.56*a+.65*fall;
    focus=[mix(-1.74,-.24,a)-.46*fall,1.83+.087*sin(t*1.3)+.19*fall,0];roll=-.033+.051*a;
    plate='dawn';scale=1.27-.092*a+.18*fall;x=.088-.156*t/5;y=.105+fall*.06;angle=-.012+.037*fall;defocus=1.25;
  }else if(t<10){
    const a=(t-5)/5,b=smooth(5,9.58,t);
    yaw=.56-1.32*b;elev=.61-.46*b;dist=9.32+2.45*sin(a*PI)-3.32*a;
    focus=[-1.83+1.72*b,1.23+.85*b,0];roll=.116-.224*b;
    plate='descent';scale=1.36+.93*a*a;x=.072-.158*b;y=-.06+.254*b;angle=-.069+.146*b;defocus=1.88+3*b;
  }else if(t<14){
    const a=(t-10)/4,b=smooth(10.66,13.93,t);
    yaw=-.28+.344*sin(PI*a);elev=-.177+.2*b;dist=2.44+.422*a+3.47*b;
    focus=[.038-.46*b,.68+1.157*b,0];roll=.079-.128*b;
    plate='after';scale=1.78-.39*b;x=.22-.349*a;y=-.14+.226*b;angle=.029-.04*b;defocus=5-3.2*b;
  }else{
    const a=(t-14)/6,b=smooth(14.48,19.91,t),s=smooth(14,18.28,t);
    yaw=-1.32+.598*b+.052*sin(2.38*t);elev=.116-.068*b;
    dist=1/(mix(1/10.63,1/1.94,.078*a+.922*smooth(14.05,20.11,t)**1.61));
    focus=[-.32-.273*b,1.855+1.158*s+.021*sin(2.96*t),.57*(1-s)-.027*b];roll=.043*cos(t*1.48)*(1-b)-.014;
    plate='after';scale=1.42+.616*b;x=.125-.35*b;y=.037+.11*b;angle=-.038+.075*b;defocus=1.9+8.7*b;
  }
  const cloud=gauss(t,10,.304)*.978+.056*gauss(t,6.35,.27)+.08*gauss(t,16.83,.2);
  return {t,phase,tilt,wind,look,yaw,elev,dist,focus,roll,plate,scale,x,y,angle,defocus,cloud};
}

function environment(renderer){
  const data=new Float32Array(256*128*4),sun=v(-.8,.4,-.43).normalize();
  const sky=new T.Color(0x709ad1),horizon=new T.Color(0xffe8ce),ground=new T.Color(0xb17b69);
  for(let j=0;j<128;j++)for(let i=0;i<256;i++){
    const a=(i/256-.5)*2*PI,b=(j/128-.5)*PI,dir=v(cos(a)*cos(b),sin(b),sin(a)*cos(b));
    const c=horizon.clone().lerp(b>0?sky:ground,Math.min(1,Math.abs(sin(b))*1.8));
    const dot=Math.max(0,sun.dot(dir)),bright=2.4*dot**12+30*dot**540;
    data.set([c.r+bright,c.g+bright*.68,c.b+bright*.35,1],4*(256*j+i));
  }
  const tex=new T.DataTexture(data,256,128,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  const pm=new T.PMREMGenerator(renderer),env=pm.fromEquirectangular(tex);pm.dispose();tex.dispose();return env;
}
export function build(canvas,w,h){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,preserveDrawingBuffer:true,antialias:true,powerPreference:'high-performance'});
  renderer.setSize(w,h,false);renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,w/h,.035,80),env=environment(renderer);
  scene.environment=env.texture;scene.environmentIntensity=.47;
  const key=new T.DirectionalLight(0xffd498,4.05);scene.add(key,key.target);key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{top:2.8,bottom:-2.8,left:-2.8,right:2.8,near:1,far:16});
  key.shadow.bias=-.0003;key.shadow.normalBias=.009;
  const edge=new T.DirectionalLight(0xffdda4,2.35);scene.add(edge,edge.target);
  scene.add(new T.HemisphereLight(0xfffaff,0xffb86b,1.26));
  const rig=new T.Group(),anchor=new T.Group();scene.add(anchor);anchor.add(rig);rig.position.y=-1.8;
  const sun=v(),bird=makeBird(rig,sun),bike=makeBike(rig);
  return {draw(q){
    const {t,phase,look,wind,tilt,focus,roll,yaw,elev,dist}=q;
    bike(phase,t);bird(t,phase,wind,look);
    anchor.rotation.set(.024*sin(phase)+.113*wind*sin(3*t),.04*sin(t*2.4),tilt,'ZXY');
    anchor.position.set(.035*sin(2.3*t),1.8+.065*cos(3.5*t)+.028*sin(phase),.065*sin(t*2.4));
    const target=v(...focus);camera.position.copy(target).addScaledVector(v(sin(yaw)*cos(elev),sin(elev),cos(yaw)*cos(elev)),dist);
    camera.lookAt(target);camera.rotateZ(roll);camera.updateMatrixWorld();
    sun.set(-.9,.55,-.32).normalize().applyQuaternion(camera.quaternion);
    const root=v(0,2.48,0).applyQuaternion(anchor.quaternion).add(anchor.position);key.target.position.copy(root);key.position.copy(root).addScaledVector(sun,7);
    edge.target.position.copy(root);edge.position.copy(root).add(v(.27,.67,-1).applyQuaternion(camera.quaternion));
    renderer.render(scene,camera);
  },dispose(){scene.traverse(m=>{m.geometry?.dispose();if(m.material&&!Array.isArray(m.material))m.material.dispose()});env.dispose();renderer.dispose()}};
}
