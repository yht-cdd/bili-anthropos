import {T,group,mat,box,cyl,ball,rod,mesh,plane,tube,light,exportScene,rng} from './kit.mjs';
const study=process.argv.includes('--study');
const {desks}=study?{desks(){}}:await import('./desks.mjs');
import {cameraPath} from './take.mjs';
const sc=new T.Scene(),r=rng(78341),pi=Math.PI,H=3.64;
const plaster=mat('old limewash','#f2efe8',.91,0,{tex:'plaster.jpg',mode:'wall'}),ceiling=mat('flat white','#f6f4ef',.94,0,{tex:'plaster.jpg',mode:'wall'}),tile=mat('glazed wall','#d8ded9',.34,0,{mirror:.54}),joint=mat('grout','#a9afa8'),skirt=mat('skirting','#5b5b55',.34),floor=mat('stone','#b1a8a0',.4,0,{mode:'floor',tex:'floor.jpg',mirror:.53}),hallfloor=mat('polished stone','#bdc0be',.3,0,{mode:'floor',tex:'floor.jpg',mirror:.81});
const iron=mat('aluminium','#8b9a9d',.29,.54,{mirror:.22}),white=mat('enamel','#e3e3dd',.39),dark=mat('rubber','#21252c',.55),rub=mat('shadow','#393e3f',.59),cream=mat('ivory paint','#d6c9aa',.39),trim=mat('window paint','#a8b4b3',.32,.19),glass=mat('glass','#e1eff6',.08,0,{pass:2}),steel=mat('brushed chrome','#c6c8c8',.24,.8,{mirror:.62}),brass=mat('brass','#eeb65d',.25,.68,{mirror:.48});
const red=mat('scarlet','#b6191c',.45),verm=mat('cinnabar','#e53b21',.43),gold=mat('foil','#ffbd51',.25,.5,{mirror:.55}),thread=mat('cord','#523638'),cloth=mat('dove grey','#a8abb2',.86,0,{tex:'plaster.jpg',mode:'wall'}),wood=mat('maple','#bc834d',.45,0,{mode:'wood',tex:'wood.jpg'}),teal=mat('deep green','#183e36',.63);
function glow(name,c,e){return mat(name,c,.4,0,{em:e,pass:1})}
const led=glow('rice lights','#ffb241',12),sun=glow('ivory light','#ffe3a3',11),ruby=glow('red diode','#ff4a1b',6),tubeLight=glow('tubes','#f1f6ff',6),warm=glow('ceiling lights','#ffe4b4',5),lanternM=mat('lit silk',0xffffff,.55,0,{tex:'silk.jpg',pass:1,em:1.84}),lacquer=mat('oxide red','#741915',.24,.23,{mirror:.26}),cordGold=mat('braid','#f6b034',.37,.16,{em:.18}),lining=mat('pillars','#e2e4dc',.67,0,{tex:'plaster.jpg',mode:'wall'});
const pic={};function art(name,em=0){if(study&&['board','ink','gala','notice'].includes(name))return name==='board'?teal:cream;return pic[name]??=mat(name,0xffffff,.67,0,{tex:name+'.jpg',em})}
function picture(p,name,x,y,z,w,h,angle=0,frame=iron){let b=group(p,x,y,z,angle);box(b,frame,0,0,-.008,w+.036,h+.036,.028);plane(b,art(name),0,0,.008,w,h);return b}
function ribbon(p,x,y,z,color,scale=1){let pts=[];for(let j=0;j<25;j++){let a=j*.58;pts.push([x+scale*.023*Math.cos(a),y-j*.018*scale,z+scale*.024*Math.sin(a)])}tube(p,color,pts,.003*scale,26,3)}
function string(p,a,b,sag,n,glitter=true){const pts=[];for(let k=0;k<=n;k++){let t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),z=a[2]+(b[2]-a[2])*t;pts.push([x,y,z]);if(k<n&&k>0){let h=.024+r()*.034;rod(p,thread,[x,y,z],[x,y-h,z],.003,4);let m=glitter?[led,sun,led,led,ruby,sun][k%6]:led;ball(p,m,x,y-h-.011,z,.013,.019,.013,7)}}tube(p,thread,pts,.005,n,5)}
function lantern(p,x,y,z,size,top,lit=true){
 const b=group(p,x,y,z);b.scale.setScalar(size);rod(p,thread,[x,y+.21*size,z],[x,top,z],.007*size,6);
 const profile=[];for(let j=0;j<=30;j++){let a=(.085+.83*j/30)*pi;profile.push(new T.Vector2(.247*Math.pow(Math.sin(a),.71)*(1+(j%2)*.021),-.199*Math.cos(a)))}
 let geom=new T.LatheGeometry(profile,48);const v=geom.attributes.position;for(let i=0;i<v.count;i++){let a=Math.atan2(v.getX(i),v.getZ(i));let k=1+.015*Math.cos(a*24);v.setX(i,v.getX(i)*k);v.setZ(i,v.getZ(i)*k)}geom.computeVertexNormals();mesh(b,lanternM,geom);
 for(let sign of [-1,1]){cyl(b,lacquer,0,.202*sign,0,.104,.104,.038,28);for(let j of [.183,.212])cyl(b,cordGold,0,j*sign,0,.107,.107,.007,28)}
 for(let k=0;k<12;k++){let a=k*pi/6;let pts=profile.filter((v,i)=>i%3===0).map(q=>[Math.cos(a)*q.x*1.016,q.y,Math.sin(a)*q.x*1.016]);tube(b,cordGold,pts,.0016,10,3)}
 cyl(b,gold,0,-.248,0,.012,.012,.06,8);ball(b,verm,0,-.276,0,.032,.039,.032,10);cyl(b,gold,0,-.31,0,.022,.021,.022);cyl(b,verm,0,-.406,0,.019,.033,.181,12);
 for(let k=0;k<12;k++){let a=k*pi/6;rod(b,k%4===0?cordGold:red,[.019*Math.cos(a),-.317,.019*Math.sin(a)],[.036*Math.cos(a)+.008,-.492-r()*.042,.036*Math.sin(a)],.0025,4)}
 if(lit)light(p,x,y,z,'#ff7540',.33*size*size,.34*size,.28*size,.32*size);
}
const balloonM=['#c41623','#ec3625','#edb253','#f5dba4','#92132c','#fff1d6'].map((c,i)=>mat('latex'+i,c,i===2?.19:.26,i===2?.48:.1,{mirror:.66}));
function bunch(p,x,y,z,scale=1){let b=group(p,x,y,z,r()*2);b.scale.setScalar(scale);for(let i=0;i<6;i++){let a=i*1.55;let v=i===4?[.05,.31,.02]:i===5?[-.02,-.193,0]:[Math.cos(a)*.198,.09*r(),Math.sin(a)*.198];let g=group(b,...v);g.rotation.z=-v[0]*1.78;g.rotation.x=v[2]*1.82;let m=balloonM[(i+Math.floor(r()*4))%6];let ballGeo=new T.SphereGeometry(.147,20,13),pos=ballGeo.attributes.position;for(let j=0;j<pos.count;j++){let t=pos.getY(j);pos.setXYZ(j,pos.getX(j)*(1+1.6*t),t*1.27,pos.getZ(j)*(1+1.6*t))}ballGeo.computeVertexNormals();mesh(g,m,ballGeo);cyl(g,m,0,-.198,0,.006,.02,.03,7);rod(g,cordGold,[0,-.21,0],[-v[0]*.42,-.56-v[1],-v[2]*.42],.0018,4)}ribbon(b,0,-.5,0,gold,1.22);ribbon(b,.07,-.54,-.08,verm,.86)}
function drape(p,x,y,z,w,h,folds,side){let geo=new T.PlaneGeometry(w,h,folds*10,14),pos=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<pos.count;i++){let a=uv.getX(i),v=1-uv.getY(i),k=(a*folds+Math.sin(a*32)*.061+.052*Math.sin(a*18+v*2))*pi*2;pos.setX(i,pos.getX(i)+v*.023*Math.sin(12*a)+side*.048*Math.sin(v*pi));pos.setY(i,pos.getY(i)-(.01+.017*v)*Math.sin(14*a)-v*v*.018*Math.cos(k));pos.setZ(i,(.042+.026*v)*Math.sin(k)+.017*Math.sin(k*2)+.014*Math.cos(11*a+v*4))}geo.computeVertexNormals();mesh(p,cloth,geo,x,y,z);
 for(let i=0;i<folds;i++){let b=x-w/2+(i+.5)*w/folds;rod(p,iron,[b,y+h/2-.033,z],[b,y+h/2+.079,z-.05],.009,6)}
}
function dado(p,x,w,z=0){box(p,tile,x,.608,z,w,1.216,.039);box(p,skirt,x,.057,z+.022,w,.114,.017);box(p,trim,x,1.216,z+.011,w,.022,.039);
 for(let j=.31;j<1.2;j+=.30)box(p,joint,x,j,z+.020,w,.0028,.002);for(let j=x-w/2+.44;j<x+w/2;j+=.45)box(p,joint,j,.66,z+.020,.003,1.1,.002)}
// Recessed steel slider with inset rubbers, transom and masonry sill. Local normal +Z.
function windowBay(p,x,w,sill=1.02,inner=true){let top=2.93,h=top-sill,y=sill+h/2;
 box(p,plaster,x,sill/2,-.08,w,sill,.16);box(p,plaster,x,(top+H)/2,-.08,w,H-top,.16);box(p,skirt,x,.06,.016,w,.12,.032);box(p,white,x,sill-.012,-.06,w+.05,.055,.263,.007);
 const cols=w>2.55?4:2;
 for(let j=0;j<cols;j++){let b=x-w/2+(j+.5)*w/cols,k=j%2*.027;for(let [lo,hi] of [[sill,top-.44],[top-.44,top]]){
  plane(p,glass,b,(lo+hi)/2,-.075+k,w/cols-.03,hi-lo-.03);for(let e of [-1,1]){box(p,trim,b+e*(w/cols/2-.018),(lo+hi)/2,-.077+k,.037,hi-lo,.051);box(p,dark,b+e*(w/cols/2-.04),(lo+hi)/2,-.055+k,.007,hi-lo,.009)}
  for(let u of [lo+.017,hi-.017])box(p,trim,b,u,-.077+k,w/cols,.038,.049)
 }if(j%2===0)box(p,rub,b+w/cols/2-.018,1.62,-.037,.023,.12,.032)}
 for(let b of [x-w/2+.017,x+w/2-.017])box(p,iron,b,y,-.077,.039,h,.112);
 if(inner){rod(p,iron,[x-w/2-.057,3.045,.125],[x+w/2+.057,3.045,.125],.017,10);for(let e of [-1,1]){let width=w*(e===1?.275:.221);drape(p,x+e*(w/2-width/2+.025),1.835,.152,width,2.26,Math.ceil(width*6),e)}}
}
function doorLeaf(p,x,y,z,angle){let d=group(p,x,y,z,angle);let span=1.225;
 box(d,cream,0,.57,0,span,1.12,.054);box(d,cream,0,2.086,0,span,.248,.054);for(let q of [-1,1])box(d,cream,.38*q,1.546,0,.465,.832,.054);
 plane(d,glass,0,1.55,0,.296,.832);for(let s of [-1,1]){for(let u of [1.123,1.974])box(d,trim,0,u,s*.037,.35,.034,.023);for(let k of [-1,1])box(d,trim,.162*k,1.549,s*.037,.03,.855,.023);box(d,steel,.479,.991,s*.035,.075,.243,.016,.005);rod(d,steel,[.479,1.057,s*.037],[.479,1.057,s*.10],.019);rod(d,steel,[.479,1.057,s*.1],[.341,1.057,s*.1],.016);box(d,iron,0,.131,s*.029,span-.013,.208,.007);}
 for(let u of [.355,1.88])cyl(d,iron,-.609,u,0,.022,.021,.127);}
function door(p,x,opened){for(let j of [-1,1])box(p,trim,x+j*.647,1.474,-.078,.062,2.948,.205);for(let h of [2.25,2.92])box(p,trim,x,h,-.076,1.322,.059,.199);box(p,plaster,x,(2.95+H)/2,-.08,1.36,H-2.95,.16);plane(p,glass,x,2.574,-.077,1.235,.62);box(p,iron,x,.007,-.075,1.32,.014,.194);
 for(let i=-5;i<=5;i++){let b=x+i*.108;rod(p,white,[b,2.28,.022],[b,2.626,.022],.009);for(let s of [-1,1])rod(p,white,[b,2.626,.022],[b+s*.105,2.89,.022],.008,5)}
 if(opened)doorLeaf(p,x+.645,0,.65,-pi/2);else doorLeaf(p,x,0,-.08,0);
}
function flatWall(p,x,w,dadoed=true){box(p,plaster,x,H/2,-.08,w,H,.16);if(dadoed)dado(p,x,w,.014)}
function tubeLamp(x,z,angle,power){let b=group(sc,x,3.102,z,angle);for(let e of [-1,1]){cyl(b,iron,e*.495,.263,0,.005,.005,.532,5);box(b,white,e*.59,-.029,0,.034,.068,.145)}box(b,white,0,.007,0,1.25,.055,.144,.009);for(let s of [-1,1])rod(b,tubeLight,[-.58,-.041,.039*s],[.58,-.041,.039*s],.021,10);light(sc,x,3.011,z,'#fff3df',power,angle?.14:1.22,.061,angle?1.22:.14,1)}
function fan(x,z){let b=group(sc,x,3.01,z,r()*5);cyl(b,iron,0,.354,0,.018,.018,.58);cyl(b,white,0,.526,0,.086,.062,.104);cyl(b,trim,0,.046,0,.126,.102,.112,24);cyl(b,iron,0,-.01,0,.093,.083,.035,24);ball(b,white,0,-.015,0,.077,.036,.077);for(let i=0;i<3;i++){let a=group(b,0,0,0,i*2*pi/3);box(a,iron,.153,.038,0,.162,.022,.054);box(a,trim,.451,.048,0,.576,.014,.122,.006).rotation.x=.178}}
function hvac(x,z){let b=group(sc,x,3.47,z);box(b,white,0,0,0,1,.21,1,.042);box(b,dark,0,-.111,0,.672,.014,.672);for(let i=0;i<40;i++)box(b,trim,i*.016-.312,-.124,0,.006,.012,.66);for(let j=0;j<4;j++){let a=group(b,0,0,0,j*pi/2);box(a,rub,0,-.107,.417,.747,.017,.081);box(a,white,0,-.13,.417,.75,.013,.069).rotation.x=-.27}}
// Classroom: the front wall and the lateral row of four corridor doors.
box(sc,floor,0,-.075,0,8.24,.15,10.3);box(sc,ceiling,0,H+.09,0,8.46,.18,10.23);let front=group(sc,0,0,-5.1);flatWall(front,0,8.2);flatWall(group(sc,0,0,5.1,pi),0,8.2);
for(let s of [-1,1]){box(sc,ceiling,1.87*s,3.454,0,.234,.371,10.2);for(let z of [-3.02,.19,3.13])tubeLamp(2.36*s,z,0,2.57);hvac(s*1.43,1.12);fan(s*1.2,-1.94);fan(s*1.2,2.74)}
const right=group(sc,4.1,0,0,-pi/2);for(let x of [-3.4,0,3.4]){windowBay(right,x,2.84,.97);flatWall(right,x-1.56,.28);flatWall(right,x+1.56,.28)}
const left=group(sc,-4.1,0,0,pi/2);for(let s of [-1,1]){flatWall(left,4.75*s,.70);door(left,3.72*s,s===1);flatWall(left,2.7325*s,.615);windowBay(left,1.3525*s,2.145,1.147)}flatWall(left,0,.56);drape(left,-.9,1.835,.216,2,2.265,12,-1);
for(let s of [-1,1]){picture(left,s<0?'notice':'ink',s*2.735,1.87,.042,.475,.68);box(left,white,s*2.68,1.35,.036,.14,.092,.026,.005);for(let j=-1;j<=1;j++)box(left,cream,s*2.68+j*.033,1.35,.055,.03,.058,.01)}
box(left,white,.015,2.76,.116,.479,.35,.22,.031);for(let j=0;j<13;j++)box(left,rub,.015,2.675+j*.014,.23,.325,.003,.004);
box(front,rub,0,1.633,.076,5.906,1.513,.088);box(front,iron,0,1.633,.129,5.866,1.482,.029);plane(front,art('board'),0,1.636,.146,5.798,1.42);box(front,iron,0,.886,.177,5.879,.049,.157,.008);box(front,wood,1.48,.934,.175,.166,.046,.08);for(let j=0;j<18;j++){let x=r()*5.44-2.72;rod(front,[white,gold,verm][j%3],[x,.922,.212],[x+.062*r()+.022,.92,.202],.006,7)}
for(let s of [-1,1]){picture(front,s===1?'ink':'notice',s*3.47,1.756,.053,.625,.91);bunch(front,2.94*s,2.372,.36,1.02);string(front,[0,2.688,.222],[s*2.97,2.684,.22],.353,29);light(front,2.45*s,2.509,.38,'#ffad54',.25,.26,.22,.2);lantern(front,s*3.564,2.75,.42,.717,3.64)}
let clock=group(front,0,2.984,.097);cyl(clock,rub,0,0,0,.222,.222,.075,54).rotation.x=pi/2;cyl(clock,steel,0,0,.04,.213,.213,.014,54).rotation.x=pi/2;let face=mesh(clock,art('clock'),new T.CircleGeometry(.202,60),0,0,.05);
for(let s of [-1,1]){string(sc,[s*3.95,3.2,-4.68],[s*3.95,2.9,-.12],.43,38);string(sc,[s*3.95,2.9,-.12],[s*3.95,3.21,4.62],.42,37);bunch(sc,s*3.65,2.51,.12,.82)}
// A pair of classroom PA cabinets and the rolled projection screen.
for(let s of [-1,1]){let p=group(sc,s*3.54,.34,-4.68,-s*.28);box(p,dark,0,0,0,.425,.68,.356,.021);box(p,rub,0,.014,.18,.389,.592,.015);for(let [y,rad] of [[-.081,.154],[.163,.075]]){cyl(p,dark,0,y,.191,rad,rad,.018,32).rotation.x=pi/2;ball(p,rub,0,y,.201,rad*.4,rad*.4,.029)}for(let j=0;j<16;j++)box(p,dark,0,j*.034-.235,.221,.354,.005,.006)}
desks(sc);
// Open-air gallery, facing the quadrangle. The neighbouring bays continue behind it.
const gallery=group(sc,-4.26,0,0,-pi/2);
box(sc,hallfloor,-6.005,-.113,2,3.75,.224,35);box(sc,plaster,-6.02,3.64,2,3.66,.286,35);
for(let [x,d] of [[0,6.08],[-4.75,.7],[4.75,.7]])dado(gallery,x,d,.017);
for(let s of [-1,1]){
 let a=group(sc,-4.1,0,s*10.2,pi/2);flatWall(a,4.75,.7);flatWall(a,-4.75,.7);door(a,3.72,false);door(a,-3.72,false);flatWall(a,2.81,.46);flatWall(a,-2.81,.46);windowBay(a,1.45,2.26,1.14,true);windowBay(a,-1.45,2.26,1.14,true);flatWall(a,0,.64);dado(gallery,10.2*s,6.08,.017);
 box(sc,floor,0,-.1,10.2*s,8.26,.2,10.2);box(sc,lining,.1,1.8,10.2*s,.2,3.6,10.2);box(sc,ceiling,-2,3.7,10.2*s,4.2,.16,10.2);light(sc,-2.3,2.93,10.2*s,'#ffe4bf',3.4,1,.1,1,1);tubeLamp(-2.1,s*8.62,0,2);
}
for(let i=0;i<3;i++){
 const z=i*10.2;let x=z+4.515;let b=group(gallery,x,2.461,.37);box(b,iron,0,0,0,.05,.278,.678,.013);box(b,white,0,.142,0,.064,.025,.707);box(b,iron,0,0,-.32,.1,.42,.034);
 for(let s of [-1,1])plane(b,art('class'+i),s*.026,0,.01,.638,.239,pi/2*s);
}
for(let x of [-3.72,3.72,6.48,13.92]){plane(gallery,art('couple'),x,2.363,.054,.974,.243);for(let t of [-1,1])box(gallery,red,x+t*.691,1.17,.021,.062,2.27,.007)}
for(let x of [-2.74,0,2.74,5.14,7.42,10.2,12.93]){let n=Math.abs(x)<.1||x===5.14?'gala':x===2.74?'ink':'notice';let w=x===5.14?.742:.503;picture(gallery,n,x,1.855,.045,w,w*1.415,0,steel)}
for(let q of [-1.405,1.405,8.795,11.605]){let c=group(gallery,q+.312,1.86,-.087);plane(c,art('paper'),0,0,.044,.27,.27).rotation.z=.785398}
// A notice case, fire hose cabinet, conduits, switches and wayfinding.
for(let z of [5.105,-5.105,14.82]){let a=group(gallery,z,.692,.122);box(a,lacquer,0,0,0,.679,1.149,.244,.016);box(a,red,0,0,.123,.633,1.09,.033);box(a,steel,.255,.06,.15,.048,.169,.043);box(a,white,-.028,.388,.145,.39,.047,.016);for(let i=-2;i<=2;i++)box(a,rub,0,-.429+i*.021,.141,.46,.006,.009)}
for(let x of [-4.51,-4.61,-4.67])rod(sc,trim,[x,3.308,-14],[x,3.308,17],x===-4.51?.05:.019,9);
const gate=mat('aged blue railing','#425b68',.34,.46,{mirror:.3});
for(let j=-3;j<=4;j++){
 const z=j*4.94-.63;box(sc,lining,-7.593,1.79,z,.397,3.58,.414);box(sc,tile,-7.59,.62,z,.424,1.24,.431);box(sc,skirt,-7.59,.07,z,.435,.14,.442);box(sc,plaster,-6.015,3.381,z,3.596,.287,.275);
 box(sc,tile,-7.616,.314,z+2.47,.218,.628,4.566);box(sc,skirt,-7.613,.09,z+2.47,.23,.18,4.556);box(sc,iron,-7.604,.637,z+2.47,.276,.035,4.57);
 for(let k=0;k<23;k++){let z1=z+.24+k*.202;box(sc,gate,-7.596,.89,z1,.021,.508,.021)}
 for(let h of [.734,1.068,1.14])rod(sc,h===1.14?steel:gate,[-7.596,h,z+.18],[-7.596,h,z+4.76],h===1.14?.033:.012,12);
 let center=z+2.47;box(sc,white,-5.66,3.418,center,.189,.174,1.222,.026);box(sc,warm,-5.66,3.319,center,.156,.061,1.179,.027);
 light(sc,-5.66,3.235,center,'#ffe6c3',1.72,.17,.061,1.24,1);
 lantern(sc,-7.075,2.548,z+.19,1.01,3.368);lantern(sc,-4.994,2.787,z+.19,.777,3.368);
 string(sc,[-7.342,2.87,z],[-7.342,2.87,z+4.94],.482,32);string(sc,[-4.614,3.186,z],[-4.614,3.186,z+4.94],.347,28);string(sc,[-7.52,3.209,z-.29],[-4.357,3.209,z-.29],.166,21);
 if(j===1||j===-1||j===3){let pp=group(sc,-5.818,2.707,z+.39,pi);box(pp,red,0,0,0,2.861,.34,.019);plane(pp,art('banner'),0,0,.012,2.856,.333);for(let q of [-1,1])rod(pp,thread,[q*1.35,.17,0],[q*1.35,.8,0],.006)}
 if(j===2||j===0){let a=group(sc,-5.235,2.658,z-.088,pi);box(a,rub,0,0,0,.525,.191,.053);plane(a,art('exit',.64),0,0,.03,.508,.17);for(let t of [-1,1])rod(a,iron,[t*.196,.09,0],[t*.196,.64,0],.008)}
}
// End of gallery, with a further wing behind the last crossbeam.
box(sc,plaster,-5.91,1.756,16.4,3.7,3.52,.17);box(sc,plaster,-5.91,1.756,-12.4,3.7,3.52,.17);
let end=group(sc,-5.928,0,16.279,pi);
box(end,teal,0,1.68,0,2.92,1.597,.032);for(let i=-1;i<=1;i++)picture(end,['notice','gala','ink'][i+1],i*.91,1.68,.05,.821,1.198,0,brass);string(end,[-1.55,2.711,.152],[1.55,2.711,.152],.272,19);bunch(end,-1.229,2.361,.295);bunch(end,1.229,2.361,.295);
for(let z of [-10.21,-.65,4.36,9.24,14.19]){bunch(sc,-4.718,2.452,z,.846)}
let leafColor=[teal,mat('leaf olive','#49663e',.53),mat('leaf jade','#2e5a43',.4),mat('leaf fresh','#737f50',.42)];
for(let z of [-10,-4.9,.15,5.08,10.16]){let p=group(sc,-7.235,0,z);cyl(p,lacquer,0,.177,0,.168,.117,.34);cyl(p,red,0,.33,0,.189,.183,.058);cyl(p,dark,0,.362,0,.158,.158,.028);for(let i=0;i<29;i++){let u=i*2.4;let v=.18+r()*.217,h=.25+r()*.515;let pts=[];for(let k=0;k<7;k++){let t=k/6;pts.push([Math.cos(u)*v*t,.36+h*(1.62*t-t*t),Math.sin(u)*v*t])}let g=new T.PlaneGeometry(1,1,2,6),attr=g.attributes.position;for(let j=0;j<7;j++)for(let k=0;k<3;k++){let pt=pts[j],w=(k-1)*(.004+.025*Math.sin(j/6*pi));let angle=u+.05*j;attr.setXYZ(j*3+k,pt[0]+w*Math.sin(angle),pt[1]+Math.abs(w)*.44,pt[2]-w*Math.cos(angle))}g.computeVertexNormals();mesh(p,leafColor[i%4],g)}}
// Opposite classroom blocks: repeated floor bands, warm pockets of light and dark glazing.
const facade=mat('evening brick','#625951',.94,0,{em:.23}),slab=mat('sill concrete','#938e85',.82,0,{em:.32}),nightWall=mat('cool fill','#344055',.89,0,{em:.31});
const windows=Array.from({length:12},(_,k)=>mat('inner reflection'+k,'#ffffff',.89,0,{tex:'window'+k+'.jpg',em:k<8?.93+(k%4)*.28:.69,pass:1}));
const distant=Array.from({length:4},(_,j)=>mat('flats'+j,'#ccd6f3',.92,0,{tex:`distant${j}.jpg`,em:.91,pass:1}));
function wing(x,z,a,num=14,roof=4.65){let base=group(sc,x,roof,z,a);box(base,facade,0,-9.5,-2.583,num*3.84,18.94,4.4);box(base,slab,0,.063,-.72,num*3.84+.64,.126,1.95);
 for(let i=0;i<num;i++){
  let cx=(i-(num-1)*.5)*3.84;box(base,slab,cx-1.84,-9.52,-.113,.179,19,.721);
  for(let j=0;j<5;j++){
   let cy=-1.92-j*3.72;let on=r()>.39;let m=windows[on?Math.floor(8*r()):8+Math.floor(4*r())];box(base,nightWall,cx,cy,-.241,3.24,2.36,.16);for(let l=-1;l<=1;l++){let x1=cx+l*.984;plane(base,l===1&&r()<.186?windows[10]:m,x1,cy,-.148,.913,1.635);plane(base,m,x1,cy+1.035,-.148,.92,.318);box(base,iron,x1,cy+.153,-.095,.029,1.329,.03);if(r()<.48)box(base,nightWall,x1+.205,cy,-.08,.076,1.663,.067)}
   for(let y of [-.58,-.94])box(base,gate,cx,cy+y,.635,3.881,.036,.033);for(let k=0;k<11;k++)box(base,gate,cx-1.75+k*.348,cy-.971,.635,.022,.756,.029);
   if(j<2&&i%2===1){rod(base,dark,[cx+.69,cy+1.79,.58],[cx+.69,cy+1.06,.58],.012,4);ball(base,lanternM,cx+.69,cy+.865,.58,.213,.218,.213,10);cyl(base,cordGold,cx+.69,cy+.532,.58,.026,.034,.21,5)}
   box(base,slab,cx,cy-1.325,.092,3.84,.119,.883);box(base,slab,cx,cy-1.58,.452,3.84,.428,.129);if(on){box(base,warm,cx-.246,cy+1.32,.082,1.01,.044,.126);}
  }
 }
}
wing(-37,2,pi/2,19,3.122);wing(-20,27,pi,9,6.64);wing(-19,-26,0,9,3.28);wing(36,2,-pi/2,13,4.1);
// Water tanks, secluded rooftop pinnacles, far skyline, courtyard trees and pool lights.
for(let j=0;j<46;j++){
 let x=-63-r()*23,z=-75+j*3.58,h=r()*8.54;box(sc,distant[j%4],x,h*.5-3.6,z,4.16,h+8.7,3.41);if(r()>.76)ball(sc,ruby,x,h+.84,z,.086,.09,.084,6);
}
for(let j=0;j<8;j++){let z=-29+j*7.922;box(sc,slab,-39.2,3.702,z,2.1,1.358,1.682);rod(sc,iron,[-38,3.22,z],[-38,5.51,z],.033);}
box(sc,nightWall,-21,-11.64,0,40,.16,58);
const crowns=Array.from({length:5},(_,k)=>mat('canopy'+k,'#d4e2f0',.9,0,{mode:'crown',tex:`crown${k}.jpg`,em:1.08,pass:1}));
for(let j=0;j<25;j++){let x=-13.72-r()*18,z=r()*53-26,y=-4.65+r()*2.72;let w=5.48+r()*4.55;for(let k=0;k<2;k++)plane(sc,crowns[(j+k)%5],x-k*.467,y+.44*k,z+.37*k,w*(.87+r()*.29),w,pi/2+(k===0?-.66:.71)+r()*.31);if(j%3===0){rod(sc,iron,[x,-11,z],[x,-3.992,z],.075);ball(sc,sun,x,-3.84,z,.242,.254,.242)}}
// Cross-cuttings of foil left on the tile.
for(let i=0;i<380;i++){let x=r()*11.12-7.35,z=r()*8.74-4.16;if(x< -4.19)z+=r()*6;if(x> -2.1&&x<1.47&&r()<.65)continue;let o=box(sc,[red,gold,verm,white,brass][i%5],x,.002,z,.009+r()*.01,.0025,.022+r()*.023);o.rotation.y=r()*pi}
exportScene(sc,cameraPath());
