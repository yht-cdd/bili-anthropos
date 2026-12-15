import {box,cyl,group,layer,ball,mesh,grid,rod,tube,lathe,PI,rand,paint,surface} from './kit.js';
import * as T from 'three';
for(const m of ['leaf','leaf2','leaf3','bisque','ivory','taupe','linen','rust','moss','slate'])paint[m].side=T.DoubleSide;
export function plant(p,x,y,z,size=1,color='cream',tree=false){
  const g=group(p,'Foliage',x,y,z);g.scale.setScalar(size);
  lathe(g,color,0,0,0,[[0,0],[.111,0],[.126,.02],[.155,.226],[.15,.243],[.131,.243],[.125,.173]]);
  cyl(g,'earth',0,.209,0,.134,.01);
  for(let i=0;i<(tree?7:4);i++){
    const a=i*2.41,dx=Math.cos(a)*(.09+rand()*.24),dz=Math.sin(a)*(.09+rand()*.24),h=(tree?.87:.31)+rand()*(tree?.72:.36);
    const start=[dx*.12,.223,dz*.12],end=[dx,h,dz];
    rod(g,tree?'bark':'leaf',start,end,.004,tree?.014:.007,6);
    for(let j=0;j<(tree?15:7);j++){
      const t=.43+rand()*.54,b=j*2.4+i,A=rand()*.1+.098,B=.022+rand()*.03,
        X=dx*t,Y=.22+(h-.22)*t,Z=dz*t,up=rand()*.13+.016;
      grid(g,['leaf','leaf2','leaf3'][Math.floor(rand()*3)],5,2,(u,v)=>{
        const l=A*u,s=(2*v-1)*B*Math.sin(PI*u)**.7;
        return [X+l*Math.cos(b)-s*Math.sin(b),Y+up*u+.047*Math.sin(u*PI)+Math.abs(s)*.41,Z+l*Math.sin(b)+s*Math.cos(b)];
      });
    }
  }
}
export function vase(p,x,y,z,s=1,m='ceramic'){
  const g=group(p,'Thrown stoneware',x,y,z);g.scale.setScalar(s);
  lathe(g,m,0,0,0,[[0,0],[.067,0],[.084,.017],[.097,.075],[.092,.122],[.068,.17],[.041,.19],[.04,.254],[.031,.254],[.03,.224]]);
  cyl(g,'coal',0,.23,0,.03,.01);
}
export function lamp(p,x,y,z,s=1){
  const g=group(p,'Opal lamp',x,y,z);g.scale.setScalar(s);
  cyl(g,'brass',0,.012,0,.103,.023);cyl(g,'walnut',0,.099,0,.045,.16,.062);
  cyl(g,'brass',0,.192,0,.023,.065);ball(g,'glow',0,.242,0,.15,.084,.15,24);
}
export function books(p,x,y,z,s=1){
  const g=group(p,'Monographs',x,y,z,rand()*.3-.15);g.scale.setScalar(s);
  for(let i=0;i<3;i++){
    const b=group(g,'Book',0,.033*i,0,i*.086);
    box(b,['ink','paper','honey'][i],0,.016,0,.227,.032,.286);box(b,'paper',.006,.016,.002,.222,.022,.285);
  }
}
export function art(p,x,y,z,rotation,w,h,id=0){
  const g=layer(group(p,'Edition',x,y,z,rotation),'high');
  const key='print'+id;
  if(!paint[key])surface(key,0xffffff,.9,0,key);
  box(g,'walnut',0,0,0,w,h,.035);box(g,'paper',0,0,.018,w-.024,h-.024,.008);
  mesh(g,new T.PlaneGeometry(w-.097,h-.097,10,10),key,0,0,.023);
}
export function rug(p,x,z,w,d){
  box(p,'carpet',x,.012,z,w,.023,d,.011);
  for(const side of [-1,1]){
    for(const off of [.042,.074,.085])box(p,'taupe',x,.0235,z+side*(d/2-off),w-.05,.002,off===.042?.008:.003);
    for(let i=1;i<90;i++)box(p,'linen',x-w/2+i*w/90,.009,z+side*d/2,.014,.009,.076+rand()*.04);
  }
}
// Superellipsoid upholstery with pinched welts and local tension folds.
export function pillow(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const pow=t=>Math.sign(t)*Math.pow(Math.abs(t),.43);
  const g=group(p,'Cushion',x,y,z,ry);g.rotation.set(rx,ry,rz,'YXZ');
  const phase=rand()*7;
  const vertex=(u,v)=>{
    const a=u*PI*2,b=(v-.5)*PI,t=pow(Math.cos(b)),xx=t*pow(Math.cos(a)),yy=t*pow(Math.sin(a));
    const n=.022*Math.sin(a*16+phase+b*2)*Math.cos(b)**5+.017*Math.sin(yy*18+xx*14)*Math.cos(b)**4;
    return [w*.5*xx*(1+n),h*.5*yy*(1+n),d*.5*(pow(Math.sin(b))*(1+n*3)-.13*Math.sin(b)*(1-Math.hypot(xx,yy)))];
  };
  grid(g,m,40,18,vertex);tube(g,m,Array.from({length:49},(_,i)=>vertex(i/48,.5)),.0036);
  return g;
}
export function chair(p,x,z,angle,m='linen'){
  const g=group(p,'Bentwood chair',x,0,z,angle);
  for(const s of [-1,1])for(const j of [-1,1])rod(g,'walnut',[s*.222,.016,j*.211],[s*.166,.431,j*.156],.024,.016);
  box(g,'walnut',0,.405,0,.469,.069,.444,.033);box(g,m,0,.465,0,.482,.09,.459,.04);
  for(const s of [-1,1])rod(g,'walnut',[s*.187,.404,-.177],[s*.213,.788,-.237],.018,.024);
  for(let i=-5;i<=5;i++){
    const a=.111*i;
    const o=box(g,m,.436*Math.sin(a),.742,.183-.436*Math.cos(a),.059,.235,.055,.017);
    o.rotation.set(-.102,-a,0);
  }
  tube(g,'walnut',Array.from({length:11},(_,i)=>{const a=(i-5)*.117;return [.436*Math.sin(a),.856,.183-.436*Math.cos(a)]}),.017);
}
export function storage(p,x,z,rot,w,h,d,mat='oak',n=4){
  const g=group(p,'Joinery',x,0,z,rot);
  box(g,'walnut',0,.054,0,w-.09,.103,d-.08);box(g,mat,0,h/2+.046,0,w,h-.092,d);
  for(let i=0;i<n;i++){
    const a=-w/2+(i+.5)*w/n;
    box(g,mat,a,h/2+.054,d/2+.013,w/n-.006,h-.117,.026,.003);
    const X=a+(i%2?-1:1)*(w/n/2-.05),Y=Math.min(h*.55,1.11);
    box(g,'brass',X,Y,d/2+.042,.012,Math.min(h*.23,.32),.033);
  }return g;
}
