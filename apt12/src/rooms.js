import {box,cyl,group,layer,ball,grid,rod,tube,lathe,PI,rand} from './kit.js';
import {vase,books,lamp,chair,art,rug,plant,storage,pillow} from './decor.js';

function living(root){
  const g=group(root,'Salon');
  rug(g,6.33,7.89,2.91,3.26);
  const s=group(g,'Sectional',5.65,0,7.83,PI/2);
  for(const i of [-1,1])for(const j of [-1,1])cyl(s,'walnut',i*1.206,.076,j*.34,.038,.15);
  box(s,'bisque',0,.199,0,2.74,.202,.943,.073);
  box(s,'linen',0,.535,-.419,2.702,.641,.226,.095);
  for(let i=-1;i<=1;i++){
    const chaise=i===-1;
    if(chaise){box(s,'bisque',-.872,.2,.75,.955,.204,.84,.065);cyl(s,'walnut',-1.21,.08,1.02,.034,.16)}
    box(s,'linen',.805*i,.372,chaise?.422:.069,.794,.204,chaise?1.48:.797,.084);
    pillow(s,'linen',i*.804,.694,-.192,.82,.61,.28,-.13,i*.04,i*.035);
  }
  for(const i of [-1,1])box(s,'linen',1.286*i,.416,.026,.204,.454,.934,.097);
  pillow(s,'moss',.92,.658,.029,.503,.478,.197,-.3,-.38,.15);
  pillow(s,'ivory',.614,.651,.141,.451,.446,.169,-.34,-.19,-.23);
  pillow(s,'rust',-.986,.654,.035,.517,.51,.2,-.34,.45,.16);
  pillow(s,'taupe',-.785,.593,.21,.449,.34,.158,-.4,.12,-.14);
  const table=group(g,'Travertine low table',6.84,0,7.53);
  for(const j of [-1,1])box(table,'walnut',0,.192,j*.421,.598,.332,.097,.036);
  box(table,'walnut',0,.35,0,.69,.074,1.357,.035);box(table,'marble',0,.395,0,.706,.026,1.374,.012);
  books(table,.07,.41,.297,1.03);vase(table,.066,.408,-.231,1.09,'coal');vase(table,-.103,.408,-.11,.75,'sand');
  lathe(table,'walnut',-.087,.41,-.452,[[0,0],[.058,0],[.107,.054],[.105,.06],[.053,.021],[0,.021]]);
  storage(g,8.409,7.785,-PI/2,3.24,.358,.365,'ash',6);
  const media=group(g,'Media wall',8.586,0,7.73,-PI/2);
  box(media,'marble',0,1.366,0,2.44,2.714,.068);
  for(let i=0;i<14;i++)box(media,'oak',1.25+i*.049,1.325,.021,.034,2.65,.055);
  const tv=layer(group(media,'OLED'),'high');
  box(tv,'black',0,1.232,.105,1.853,1.066,.085,.025);box(tv,'screen',0,1.232,.15,1.823,1.032,.014,.006);
  box(media,'coal',0,.419,.233,1.143,.067,.103,.03);
  books(media,1.12,.362,.203);vase(media,-1.293,.358,.221,1.46,'ceramic');vase(media,-1.087,.358,.213,.87,'coal');
  art(g,4.304,1.551,7.79,PI/2,1.27,1.334,0);
  storage(g,4.462,7.77,PI/2,2.94,.591,.337,'oak',6);
  plant(g,4.47,.599,6.63,.69);books(g,4.484,.596,8.702);vase(g,4.45,.594,8.389,1.32,'sand');
  cyl(g,'brass',4.897,.04,9.189,.165,.07);cyl(g,'walnut',4.897,.754,9.189,.025,1.44);
  cyl(g,'glow',4.897,1.456,9.189,.158,.311,.227);
  plant(g,8.041,0,9.348,1.22,'ceramic',true);
  plant(g,4.585,.01,10.46,1.15,'sand',true);plant(g,4.96,.01,10.646,.63,'cream');
  plant(g,8.221,.01,10.384,1.29,'cream',true);plant(g,7.821,.01,10.636,.94,'clay');plant(g,7.39,.01,10.553,.59,'ceramic');
}

function dining(root){
  const g=group(root,'Dining',6.44,0,4.383);
  for(const s of [-1,1]){
    box(g,'walnut',s*.717,.382,0,.118,.732,.638,.034);
    for(let i=-1;i<=1;i++)chair(g,i*.646,s*.684,s>0?PI:0,'bisque');
    chair(g,1.324*s,0,-s*PI/2,'linen');
  }
  box(g,'oak',0,.753,0,2.11,.073,.952,.034);
  for(const j of [-1,1])for(let i=-1;i<=1;i++){
    const x=i*.641,z=j*.302;
    cyl(g,'taupe',x,.793,z,.156,.006,.156,36);
    lathe(g,'white',x,.797,z,[[0,0],[.071,0],[.135,.019],[.134,.023],[.072,.009],[0,.009]]);
    cyl(g,'ceramic',x,.821,z,.071,.031,.063);cyl(g,'white',x,.84,z,.062,.008);
    for(const offset of [-1,1])rod(g,'brass',[x+offset*.18,.798,z-.093],[x+offset*.18,.798,z+.093],.006);
    cyl(g,'glass',x+.194,.855,z-j*.17,.034,.112,.029);
  }
  plant(g,-.153,.79,.019,.54,'ceramic');vase(g,.122,.79,-.015,.78,'coal');
  const pend=layer(group(g,'Pendant'),'high');
  for(const d of [-1,1])cyl(pend,'frame',d*.53,2.35,0,.005,.93);
  box(pend,'brass',0,1.943,0,1.626,.04,.05,.012);
  for(let i=-2;i<=2;i++)ball(pend,'glow',i*.344,1.877,0,.102,.091,.102);
  storage(root,10.754,4.369,0,1.939,.883,.407,'ash');
  art(root,10.62,1.625,4.163,0,1.43,.907,2);vase(root,10.148,.884,4.398,1.18,'clay');lamp(root,11.312,.884,4.371);
}

function bed(root,x,z,dir,w,m,id,master=false){
  const g=group(root,'Bed '+id,x,0,z,dir);
  rug(g,0,1.438,w+.616,1.855);
  box(g,'walnut',0,.149,1.093,w-.12,.209,1.98,.041);
  box(g,'bisque',0,.27,1.113,w+.137,.265,2.117,.062);
  box(g,'ivory',0,.436,1.153,w+.03,.231,2.025,.089);
  box(g,'oak',0,.633,.058,w+1.206,1.266,.094,.02);
  for(const s of [-1,1]){
    box(g,master?'taupe':'bisque',s*(w+.214)/4,.633,.137,(w+.203)/2,1.156,.149,.057);
    const a=s*(w/2+.351);
    storage(g,a,.38,0,.469,.487,.437,'oak',1);
    if(s===1||master)lamp(g,a,.489,.371,1.035);else books(g,a,.489,.387,.78);
    pillow(g,'ivory',s*w*.237,.708,.381,w*.47,.49,.21,-.324,s*.039,s*.06);
    pillow(g,'linen',s*w*.221,.683,.558,w*.423,.431,.219,-.44,s*.067,-s*.047);
  }
  pillow(g,m,0,.68,.743,w*.435,.332,.217,-.46,.052,-.066);
  function duvet(mat,z0,z1,lh,dr){
    grid(g,mat,80,48,(u,v)=>{
      const t=2*u-1,s=Math.sign(t),a=Math.abs(t),over=Math.max(0,a-.75)/.25,end=dr?Math.max(0,v-.8125)/.1875:0;
      const reach=dr?Math.min(v/.8125,1):v,depth=z0+(z1-z0)*reach;
      const r=.009*Math.sin(36*u+depth*4)+.006*Math.sin(61*u-depth*4)+.004*Math.sin(17*depth+13*u);
      const ripple=.013*Math.cos(u*23+depth*4)+.006*Math.sin(32*u+depth*8);
      const dx=(w/2+.014)*Math.min(a/.75,1)+(dr?.096:.121)*Math.sin(over*1.65)+r*over*.48;
      const zz=depth+end*.099+(dr?.009:.015)*Math.cos(u*12.8)+r*.37;
      return [s*dx,lh+r+ripple-Math.max(over**1.5,end**1.5)*.342,zz];
    });
  }
  duvet('ivory',.67,2.155,.609,true);duvet('linen',.722,1.049,.627,false);duvet(m,1.524,2.062,.624,false);
  if(master){art(g,-.464,1.954,.131,0,.76,.86,1);art(g,.411,1.964,.131,0,.825,.877,2)}
  else art(g,0,1.879,.123,0,1.031,.805,id);
}
function bedrooms(root){
  bed(root,.22,8.145,PI/2,1.805,'taupe',2,true);
  bed(root,.218,1.767,PI/2,1.484,'slate',0);bed(root,11.782,1.759,-PI/2,1.475,'moss',1);
  for(const [x,z,angle,w] of [[1.489,6.504,0,2.443],[1.36,3.721,PI,2.234],[10.728,3.722,PI,2.016]])storage(root,x,z,angle,w,2.61,.511,'ash',4);
  storage(root,3.914,8.081,-PI/2,2.28,.725,.36,'oak');
  art(root,4.105,1.518,8.038,-PI/2,1.094,1.084,1);vase(root,3.878,.732,8.751,1.33);books(root,3.865,.734,7.575);
  for(const [x,r] of [[2.985,-PI/2],[9.215,PI/2]]){
    storage(root,x,1.79,r,1.621,.487,.252,'oak',3);
    art(root,x-.103*Math.sin(r),1.55,1.801,r,.963,1.09,2);vase(root,x,.49,1.27,.966,'clay');
  }
}
function study(root){
  const g=group(root,'Library');rug(g,10.235,8.066,2.104,2.742);
  const b=group(g,'Bookshelves',11.567,0,7.602,-PI/2);
  storage(b,0,0,0,3.439,.705,.399,'oak',8);
  box(b,'walnut',0,1.646,-.194,3.43,2.002,.036);
  for(let j=0;j<5;j++)box(b,'oak',j*.849-1.698,1.696,0,.035,2.003,.392);
  for(let j=0;j<=5;j++)box(b,'oak',0,.72+j*.392,0,3.43,.035,.393);
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
    const x=-1.273+i*.849,y=.74+j*.392;
    if((i+2*j)%5===1){vase(b,x-.209,y,.014,1.074,j%2?'sand':'ceramic');books(b,x+.116,y,.025,.8);continue}
    let start=x-.359;
    for(let k=0;k<13&&start<x+.31;k++){
      const w=.026+rand()*.047,h=.165+rand()*.153;
      const m=['paper','petrol','sand','lut','cream','walnut','clay','olive'][Math.floor(rand()*8)];
      box(b,m,start+w/2,y+h/2,0,w-.003,h,.18);if(k%3!==0)box(b,'brass',start+w/2,y+h*.787,.094,w*.676,.007,.008);
      start+=w;
    }
  }
  storage(g,10.711,6.013,0,1.144,2.35,.398,'ash',2);
  art(g,8.803,1.494,7.883,PI/2,1.225,1.153,1);
  for(const i of [-1,1])box(g,'walnut',10.176,.375,7.856+i*.719,.625,.74,.078,.034);
  box(g,'oak',10.176,.759,7.856,.825,.075,1.701,.033);chair(g,10.917,7.853,-PI/2,'taupe');
  books(g,10.213,.801,7.298);lamp(g,9.966,.8,7.34,1.08);plant(g,10.02,.81,8.48,.519,'clay');
  box(g,'ink',10.253,.811,7.884,.304,.019,.418,.007);box(g,'paper',10.248,.823,7.884,.278,.004,.392);
  rod(g,'brass',[10.32,.833,7.78],[10.211,.833,7.962],.006);
  plant(g,9.19,.01,9.264,.905,'ceramic',true);
}
export function furnish(root){living(root);dining(root);bedrooms(root);study(root)}
