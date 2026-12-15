import {box,cyl,group,layer,ball,rod,tube,lathe,PI} from './kit.js';
import {storage,plant,vase} from './decor.js';

function tap(g,x,y,z){
  cyl(g,'steel',x,y+.065,z,.023,.13);
  tube(g,'steel',[[x,y+.112,z],[x,y+.292,z],[x,y+.331,z+.082],[x,y+.29,z+.164],[x,y+.228,z+.17]],.014);
  rod(g,'steel',[x,y+.11,z],[x+.09,y+.168,z],.009);
}
function kitchen(p){
  for(const side of [-1,1]){
    const g=group(p,'Galley',4.7+side*1.131,0,1.472,-side*PI/2);
    storage(g,0,0,0,2.495,.871,.543,'ash',5);
    box(g,'marble',0,.9,0,2.515,.052,.606,.013);
    const high=layer(group(g,'Wall units'),'high');
    for(let i=-2;i<=2;i++)box(high,'cream',i*.498,2.101,-.098,.49,.986,.38,.012);
    box(high,'glow',0,1.584,.052,2.407,.012,.014);
    if(side<0){
      box(g,'screen',0,.944,0,.873,.035,.497,.012);
      for(const s of [-1,1]){
        cyl(g,'steel',s*.202,.967,0,.157,.012);cyl(g,'black',s*.202,.976,0,.15,.012);
        for(let i=-1;i<=1;i+=2)box(g,'frame',s*.202,.994,0,.35,.026,.017).rotation.y=i*.785;
      }
      cyl(g,'steel',.202,1.09,0,.153,.163,.134);cyl(g,'frame',.202,1.182,0,.162,.022);ball(g,'walnut',.202,1.224,0,.044,.034,.044);
      box(high,'frame',0,1.591,-.001,.9,.13,.543,.021);
      box(g,'black',.006,.477,.309,.947,.624,.04);box(g,'screen',0,.432,.339,.855,.422,.024);
      rod(g,'steel',[-.39,.724,.394],[.39,.724,.394],.015);
      for(const x of [-.351,.351])cyl(g,'steel',x,.732,.341,.043,.042).rotation.x=PI/2;
      for(let i=0;i<3;i++)cyl(g,i===2?'clay':'white',-.656-.146*i,1.028,-.157,.062,.197);
    }else{
      box(g,'steel',0,.938,.043,.884,.03,.432,.013);
      for(const s of [-1,1]){box(g,'coal',.207*s,.957,.052,.392,.014,.345,.006);cyl(g,'steel',.207*s,.967,.052,.036,.003)}
      tap(g,0,.952,-.218);plant(g,-.944,.93,-.052,.57,'clay');
      box(g,'oak',.773,.943,0,.407,.033,.281,.016);vase(g,.926,.963,-.022,.761,'ceramic');
    }
  }
}
function vanity(p,x,z,r,w){
  const g=group(p,'Vanity',x,0,z,r);
  storage(g,0,0,0,w,.743,.458,'oak',2);
  box(g,'marble',0,.767,0,w+.034,.048,.495,.012);
  lathe(g,'white',0,.789,.03,[[0,0],[.117,.01],[.187,.093],[.195,.127],[.183,.132],[.158,.089],[.113,.048],[0,.043]]);
  tap(g,0,.799,-.193);
  const hi=layer(group(g,'Mirror'),'high');
  for(const [m,z,r] of [['brass',-.186,.367],['mirror',-.162,.348]])cyl(hi,m,0,1.61,z,r,.039,r,40).rotation.x=PI/2;
  cyl(g,'ceramic',-.313,.879,.127,.04,.171);cyl(g,'frame',-.313,.992,.127,.015,.055);
}
function toilet(p,x,z,r){
  const g=group(p,'WC',x,0,z,r);
  box(g,'white',0,.433,.082,.39,.84,.151,.057);cyl(g,'steel',0,.859,.074,.034,.01);
  cyl(g,'white',0,.102,.337,.161,.201,.144,36).scale.z=1.47;
  ball(g,'white',0,.242,.367,.191,.208,.288,36);ball(g,'white',0,.389,.399,.196,.065,.283,36);
  ball(g,'white',0,.45,.393,.199,.029,.286);
}
function shower(p,x,z,r){
  const g=group(p,'Shower',x,0,z,r);
  box(g,'stone',0,.025,.503,1.04,.039,.962);box(g,'steel',0,.048,.14,.691,.003,.06);
  rod(g,'steel',[0,.8,.12],[0,2.164,.12],.016);rod(g,'steel',[0,2.151,.12],[0,2.151,.467],.016);
  cyl(g,'frame',0,2.131,.47,.153,.036);rod(g,'steel',[-.174,.981,.117],[.174,.981,.117],.028);
  tube(g,'steel',[[-.113,.986,.118],[-.09,.508,.197],[.135,.36,.19],[.24,.888,.081],[.22,1.53,.116]],.01);
  rod(g,'steel',[.22,1.42,.116],[.22,1.714,.178],.025);
  const h=layer(group(g,'Shower screen'),'high');
  box(h,'glass',.508,1.084,.465,.014,2.126,.911);box(h,'frame',.508,2.164,.465,.026,.031,.92);
  box(g,'frame',.508,.067,.465,.026,.052,.92);box(g,'frame',.508,1.103,.915,.019,2.17,.023);
}
export function service(p){
  kitchen(p);shower(p,6.826,.211,0);toilet(p,8.899,.927,-PI/2);vanity(p,8.666,2.085,-PI/2,.995);
  shower(p,.759,4.145,0);toilet(p,.235,5.647,PI/2);vanity(p,2.009,4.393,0,.948);
}
