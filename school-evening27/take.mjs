import {T} from './kit.mjs';
const pi=Math.PI,vec=(...args)=>new T.Vector3(...args);
// Columns: seconds, position, yaw towards the gallery, upwards pitch, vertical
// field, focus distance, optical radius, exposure. Time is never accumulated.
const path=[
 [4,1.49,1.394,3.93,16,-2.61,54,6,.0032,1.015],
 [5.5,1.006,1.461,3.007,14.4,-1.78,53,5.9,.0032,1.015],
 [7.2,.136,1.55,1.001,8.55,-1.106,51.48,5.25,.003,1.01],
 [8.45,-.584,1.56,-.469,8.1,-1.35,52.5,4.3,.003,1.005],
 [9.58,-1.269,1.547,-1.749,19,-1.79,55,3.22,.0036,1.0],
 [10.78,-1.981,1.49,-2.918,45.91,-2.406,57,2.501,.0038,.99],
 [11.89,-2.808,1.484,-3.542,75.29,-1.91,57,2.44,.004,.99],
 [12.88,-3.693,1.508,-3.727,90.5,-1.15,56,3.22,.0035,1.035],
 [13.64,-4.402,1.525,-3.664,103.1,-.48,55,3.6,.0035,1.092],
 [14.75,-5.368,1.505,-3.259,126.26,-1.35,54.8,3.85,.0035,1.13],
 [16.51,-5.974,1.456,-1.72,164.73,-2.13,52.1,5,.0035,1.13],
 [17.97,-5.969,1.473,-.128,173.41,-1.085,50,5.82,.0038,1.11],
 [19.43,-6.022,1.547,1.309,159.1,1.63,49.172,5.5,.004,1.094],
 [20.98,-6.369,1.58,2.469,128.62,5.223,48,7.8,.0035,1.037],
 [22.59,-6.91,1.612,3.03,101.2,8.13,44.8,17,.004,.965],
 [23.99,-7.18,1.65,3.135,94.45,9.202,42.05,38,.004,.955],
];
function interpolate(t){let i=0;while(i<path.length-2&&path[i+1][0]<t)i++;let a=path[Math.max(i-1,0)],b=path[i],c=path[i+1],d=path[Math.min(i+2,path.length-1)];let span=c[0]-b[0],u=(t-b[0])/span;return b.map((v,k)=>{let m=(c[k]-a[k])/(c[0]-a[0])*span,l=(d[k]-b[k])/(d[0]-b[0])*span;if(i===path.length-2)l*=.17;return v+(m+((3*(c[k]-v)-2*m-l)+(2*(v-c[k])+m+l)*u)*u)*u})}
export function cameraPath(){const cam=new T.PerspectiveCamera(49,16/9,.02,200);return Array.from({length:576},(_,i)=>{
 let t=i/24,p,dir,fov,focus,aperture,ev;
 if(i<96){let u=i/96;p=vec(-1.996-.256*u,1.151-.018*u,-.646-.637*u);let tip=vec(-2.92,.906+.041*u,-1.664-.174*u);dir=tip.clone().sub(p).normalize();fov=33.3+u*2;focus=tip.distanceTo(p)-.037;aperture=.019;ev=1.07}
 else{let [_,x,y,z,yaw,pitch,f,fd,ap,e]=interpolate(t);p=vec(x,y,z);let a=yaw*pi/180,h=pitch*pi/180;dir=vec(-Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h));fov=f;focus=fd;aperture=ap;ev=e}
 cam.position.copy(p);cam.lookAt(p.clone().add(dir));cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();let right=vec(1,0,0).applyQuaternion(cam.quaternion),up=vec(0,1,0).applyQuaternion(cam.quaternion);
 return [...cam.position,...cam.getWorldDirection(vec()),...right,...up,cam.fov,focus,aperture,ev,t]
})}
