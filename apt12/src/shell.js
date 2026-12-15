import {box,group,layer,grid,rod,cyl,PI} from './kit.js';
import {H,CUT,walls} from './plan.js';

function drape(p,x,w,z,side,veil=false){
  const o=grid(p,veil?'veil':'bisque',64,14,(u,v)=>{
    const wave=u*PI*(veil?14:10)+.32*Math.sin(v*4+u*9);
    return [x+side*w*(u-.5)*(1+v*.23),2.67-v*(2.644+.014*Math.sin(wave)),z+.041*Math.sin(wave)+.013*Math.sin(wave*2)+.006*Math.sin(v*12)];
  });if(side<0)o.scale.y=1;
}
function shellWall(root,[axis,at,start,end,t,holes]){
  const horiz=axis==='x';
  const g=group(root,'wall',horiz?0:at,0,horiz?at:0,horiz?0:-PI/2);
  const high=layer(group(g,'above cut'),'high'), cap=layer(group(g,'poche'),'cap');
  function span(a,b,lo,hi){
    if(b-a<.001)return;
    const c=(a+b)/2,w=b-a;
    if(lo<CUT)box(g,'wall',c,(lo+Math.min(hi,CUT))/2,0,w,Math.min(hi,CUT)-lo,t);
    if(hi>CUT)box(high,'wall',c,(Math.max(lo,CUT)+hi)/2,0,w,hi-Math.max(lo,CUT),t);
    if(lo<CUT&&hi>CUT)box(cap,'edge',c,CUT+.006,0,w+.001,.015,t+.002);
    if(lo===0)for(const s of [-1,1])box(g,'plinth',c,.047,s*(t/2+.006),w,.094,.012);
  }
  let prev=start;
  for(const [a,b,type,hinge,swing] of holes){
    span(prev,a,0,H);prev=b;
    const x=(a+b)/2,w=b-a,win=type==='window',frost=type==='frost',slider=type==='slider',k=type==='kitchen';
    const low=win?.43:frost?.99:0,top=win||frost||slider?2.54:2.31;
    if(low>0){span(a,b,0,low);box(g,'marble',x,low,0,w+.04,.04,t+.09)}span(a,b,top,H);
    if(win||slider||frost||k){
      const count=slider?4:win?3:2,frame=k?'walnut':'frame';
      for(let j=0;j<=count;j++){
        const u=a+j*w/count;
        box(g,frame,u,(low+CUT)*.5,0,.041,CUT-low,.061);
        box(high,frame,u,(top+CUT)*.5,0,.041,top-CUT,.061);
      }
      box(g,frame,x,low+.022,0,w,.044,.054);box(high,frame,x,top-.022,0,w,.044,.054);
      if(win)box(g,'frame',x,1.001,0,w,.026,.035);
      if(!k)box(high,frost?'frost':'glass',x,(top+low)/2,0,w,top-low,.006);
      if(k){box(high,'glass',b-w*.24,top/2,0,w*.47,top,.01);box(g,frame,x+.078,1.05,.042,.022,.34,.045)}
      if((win&&!(at<1&&x>3.2&&x<6.2))||slider){
        const s=at<1?1:-1;
        box(high,'plinth',x,2.71,.18*s,w+.38,.04,.064);
        for(const d of [-1,1]){
          drape(high,x+d*(w*.5-.19),slider?.65:.49,.184*s,d,true);
          drape(high,x+d*(w*.5+.012),slider?.46:.33,.298*s,d);
        }
      }
    }else{
      const jamb=type==='entry'?'walnut':'oak';
      for(const u of [a,b]){box(g,jamb,u,CUT/2,0,.064,CUT,t+.048);box(high,jamb,u,(top+CUT)/2,0,.064,top-CUT,t+.048)}
      box(high,jamb,x,top-.02,0,w,.072,t+.048);
      const sign=hinge?-1:1,angle=type==='entry'?0:-swing*sign*(horiz?1:-1)*1.49;
      const door=group(g,'door',hinge?b-.046:a+.046,0,0,angle);
      const hi=layer(group(door,'leaf'),'high');
      box(door,jamb,sign*(w-.09)/2,CUT/2+.008,0,w-.09,CUT-.016,.048);
      box(hi,jamb,sign*(w-.09)/2,(top+CUT-.06)/2,0,w-.09,top-CUT-.06,.048);
      for(const s of [1,-1]){
        box(door,'frame',sign*(w-.18),1.01,s*.034,.061,.12,.026);
        rod(door,'brass',[sign*(w-.18),1.03,s*.064],[sign*(w-.30),1.03,s*.064],.014);
      }
    }
  }span(prev,end,0,H);
}

export function shell(root){
  const g=group(root,'Structure');
  box(g,'base',6,-.143,5.05,12,.21,10.1);box(g,'base',6.45,-.149,10.55,4.5,.198,.9);
  const slab=(m,a,b,c,d,y=0)=>box(g,m,(a+c)/2,y-.023,(b+d)/2,c-a,.046,d-b);
  slab('marble',0,0,12,10.1,-.003);
  for(const a of [[.17,.17,3.2,4.06],[9,.17,11.82,4.06],[.17,6.17,4.2,9.96],[2.66,4.06,4.2,6.17],[8.7,5.7,11.84,9.97]])slab('plank',...a);
  for(const [a,b,c,d] of [[.18,4.06,2.66,6.17],[6.2,.17,9,2.83],[3.2,.17,6.2,2.83],[4.2,9.92,8.7,11]]){
    slab('lut',a,b,c,d,.0005);
    for(let x=a;x<c-.001;x+=.6)for(let z=b;z<d-.001;z+=.6)slab('tile',x,z,Math.min(c,x+.596),Math.min(d,z+.596),.003);
  }
  for(const w of walls)shellWall(g,w);
  for(const [x,z,w,d] of [[6.45,10.94,4.45,.035],[4.25,10.49,.035,.9],[8.65,10.49,.035,.9]]){
    box(g,'glass',x,.58,z,w,1.05,d);box(g,'frame',x,1.12,z,w,.044,d);box(g,'frame',x,.08,z,w,.09,d);
  }
  for(let i=0;i<=4;i++)box(g,'frame',4.25+i*1.1,.58,10.94,.034,1.1,.04);
  const ceiling=layer(group(g,'Ceiling'),'roof');
  box(ceiling,'cream',6,H+.07,5.05,12,.14,10.1);
  for(const [x,z,w,d] of [[6.46,7.68,4.36,4.35],[2.16,8.05,3.9,3.72],[10.28,7.84,3,4.1],[6.61,4.3,4.67,2.69]]){
    for(const s of [-1,1])for(const i of [0,1]){
      const b=group(ceiling,'Cove',x+(i?s*(w/2-.14):0),2.734,z+(i?0:s*(d/2-.14)),i?-PI/2:0);
      box(b,'cream',0,0,0,(i?d:w)-.02,.115,.28);box(b,'glow',0,.018,.14*(i?s:-s),(i?d:w)-.12,.015,.012);
    }
  }
  for(const [x,z] of [[4.98,6.23],[7.94,6.23],[4.98,9.05],[7.94,9.05],[11.04,4.86],[1.03,6.94],[1.03,9.16],[10,6.36],[11.19,9],[4.79,1.57],[7.6,1.6],[1.65,2.1],[10.46,2.1],[1.42,5.03]]){
    cyl(ceiling,'brass',x,2.813,z,.058,.015);cyl(ceiling,'glow',x,2.802,z,.044,.008);
  }
}
