import {T,group,mat,box,cyl,ball,rod,mesh,plane,tube} from './kit.mjs';

// Local +Z is the open side of the book tray. All prop origins sit on the laminate.
export function desks(root){
  let seed=270120; const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)], pi=Math.PI;
  const paint=(c,r=.54,t=0)=>mat('desk-'+c,c,r,t), paper=paint('#fff6df',.79), white=paint('#fffcf2',.45),
    metal=paint('#b1b8bb',.32,.58), rim=paint('#e5e7e3',.24,.66), dark=paint('#343638'),
    steel=paint('#939c9d',.42,.18), steel2=paint('#a6a9a5',.44,.2), iron=paint('#737d80',.48,.26),
    shadow=paint('#515c60'), edge=paint('#b48150'), orange=paint('#ed821c',.4), leaf=paint('#64753e'),
    ink=paint('#28394d'), kraft=paint('#d29d61',.72), gum=paint('#ccba97'), cherry=paint('#d23833',.39),
    honey=mat('honey','#e9b975',.36,0,{tex:'wood.jpg',mode:'wood'}),
    stool=mat('varnished','#c97436',.33,0,{tex:'wood.jpg',mode:'wood'});
  const covers=['#336f83','#9e4438','#e4b668','#97a487','#4b6580','#c38483','#b3b9b7'].map(c=>paint(c,.66));
  const foil=['#e4444b','#eeb848','#3eaaa0','#cc80ad','#6487c4'].map(c=>paint(c,.31,.26));
  const tex=(id,r=.55,m=0)=>mat('desk-'+id,'#ffffff',r,m,{tex:`desk_${id}.jpg`,mode:'uv'});
  const cups=[tex('cup',.39),tex('tea',.43)], cans=[tex('soda',.28,.27),tex('lime',.29,.24)],
    packs=[tex('crisps',.32),tex('cookie',.4)], bookArt=tex('book',.79), bagArt=tex('bag',.76), noteArt=tex('note',.83);
  // Profiles are [radius, elevation], counterclockwise around the wall, seam facing away.
  function lathe(g,m,path,n){return mesh(g,m,new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),n,pi,2*pi))}
  function disk(g,m,h,r,n,th=.001){return cyl(g,m,0,h,0,r,r,th,n)}
  function screw(g,x,y,z,m=metal){const v=cyl(g,m,x,y,z,.004,.004,.002,7);v.rotation.x=pi/2}
  function book(g,x,y,z,a,w,d,h,art=false){
    const b=group(g,x,y,z,a), cover=art?ink:pick(covers);
    box(b,paper,0,h/2,0,w-.004,h-.002,d-.004);
    for(const dy of [.0006,h-.0006])box(b,cover,0,dy,0,w,.0012,d);
    box(b,cover,-w/2+.001,h/2,0,.003,h,d);
    if(art){plane(b,bookArt,0,h+.0002,0,w-.001,d-.001,0,-pi/2);
      box(b,cherry,.045,h*.46,d/2+.009,.008,.0006,.024);
      for(const t of [.23,.37,.78])box(b,gum,0,h*t,d/2-.0018,w-.009,.0003,.0006);
    }
  }
  function frame(g,detail){
    const grey=rand()<.77?steel:steel2;
    box(g,honey,0,.744,0,.665,.032,.455,.012);
    box(g,edge,0,.727,0,.65,.003,.44);
    for(const s of [-1,1]){
      const x=s*.273;
      for(const z of [-.156,.156]){
        box(g,grey,x,.371,z,.031,.704,.033);
        box(g,dark,x,.015,z,.035,.03,.038);
        box(g,iron,x,.033,z,.032,.007,.034);
        if(detail){box(g,steel2,x,.453,z,.033,.107,.035);screw(g,x,.431,z+.018,shadow);screw(g,x,.475,z+.018)}
      }
      box(g,grey,x,.164,0,.026,.029,.326);
      box(g,iron,x,.711,0,.04,.03,.415);
      box(g,grey,x-s*.019,.64,-.004,.006,.153,.379);
      box(g,iron,x-s*.02,.647,.187,.009,.14,.009);
      if(detail)for(let k=0;k<4;k++)box(g,shadow,x-s*.015,.66,-.104+.046*k,.0013,.009,.029);
      screw(g,x,.692,.173);
    }
    box(g,grey,0,.365,-.154,.531,.026,.025);
    box(g,grey,0,.562,0,.518,.01,.381);
    box(g,iron,0,.56,.19,.524,.014,.007);
    box(g,grey,0,.64,-.19,.51,.156,.007);
    box(g,grey,0,.715,.163,.574,.024,.027);
    box(g,iron,0,.7,.164,.536,.006,.026);
    for(const s of [-1,1]){
      let y=.567;const count=Math.floor(range(1,6));
      for(let k=0;k<count;k++){
        const h=range(.013,.024);book(g,s*.119+range(-.009,.009),y,range(.006,.055),range(-.084,.084),range(.171,.201),range(.229,.281),h);y+=h;
      }
    }
    // Missing lacquer and fine worn streaks along the front lip.
    for(let j=0;j<(detail?10:3);j++){
      const x=range(-.304,.304),y=range(.7405,.747);
      box(g,j%3?edge:gum,x,y,.22755,range(.002,.018),range(.00034,.0011),.0002).rotation.z=range(-.19,.19);
    }
  }
  function seat(g,x,z,angle){
    const s=group(g,x,0,z,angle), top=rand()<.72?stool:greySeat;
    box(s,top,0,.431,0,.312,.025,.295);
    box(s,iron,0,.41,0,.271,.018,.253);
    for(const a of [-1,1]){
      for(const b of [-1,1]){
        const v=box(s,steel,.12*a,.218,.112*b,.023,.396,.023);v.rotation.z=.053*a;v.rotation.x=-.049*b;
        box(s,dark,.13*a,.014,.122*b,.027,.028,.028);
        cyl(s,iron,.113*a,.444,.104*b,.004,.004,.0012,6);
      }
      box(s,steel,.124*a,.145,0,.018,.019,.235);box(s,iron,0,.159,.114*a,.241,.018,.019);
    }
  }
  const greySeat=paint('#929995',.39);
  function cup(p,x,z,a,type,hi){
    const g=group(p,x,0,z,a), n=hi?36:18;
    lathe(g,cups[type],[[.031,.003],[.044,.125]],n);
    lathe(g,white,[[.029,0],[.032,.001],[.032,.004],[.031,.005]],n);
    lathe(g,white,[[.044,.122],[.0455,.123],[.046,.126],[.045,.128],[.042,.129],[.041,.134],[.038,.135]],n);
    disk(g,white,.134,.038,n,.002);disk(g,greySeat,.1352,.004,n,.0005);
    const end=[.028,.209,-.017], bend=[.005,.185,-.004];
    rod(g,white,[0,.135,0],bend,.0033,9);rod(g,type?ink:cherry,bend,end,.0033,9);
    if(hi){for(let j=0;j<5;j++)rod(g,cherry,[.00095*j,.141+j*.009,-j*.00077],[.00095*j+.00028,.1436+j*.009,-j*.00077-.0002],.0035,10);
      rod(g,dark,end,[.0282,.2092,-.0171],.0025,8)}
  }
  function can(p,x,z,a,type,hi){
    const g=group(p,x,0,z,a),n=hi?36:18;
    lathe(g,metal,[[.023,0],[.027,.001],[.028,.005],[.0328,.01]],n);
    lathe(g,cans[type],[[.0328,.01],[.0328,.108]],n);
    lathe(g,metal,[[.0328,.108],[.032,.112],[.028,.117],[.027,.121],[.028,.122],[.028,.124],[.026,.124],[.025,.121]],n);
    disk(g,metal,.1206,.0255,n);
    ball(g,dark,0,.1214,.011,.008,.0004,.009,hi?14:8);
    const tab=group(g,.0005,.122,-.005,.17);
    ball(tab,rim,0,0,0,.0065,.0008,.011,10);ball(tab,iron,0,.0008,-.0038,.004,.0002,.0046,8);
    if(hi){disk(g,rim,.123,.0019,8);lathe(g,iron,[[.022,.121],[.023,.1213],[.024,.121]],n);
      for(let j=0;j<17;j++){const q=range(-1.2,1.2),r=range(.00038,.0013);ball(g,metal,.0327*Math.sin(q),range(.019,.099),.0327*Math.cos(q),r,r*1.23,r,6)}
    }
  }
  function plate(p,x,z,hi,count){
    const g=group(p,x,0,z,range(-.7,.7)),n=hi?40:20;
    disk(g,paper,.001,.079,n,.002);
    lathe(g,paper,[[.078,.001],[.084,.003],[.096,.015],[.103,.016],[.105,.014]],n);
    lathe(g,covers[0],[[.098,.01555],[.1,.01585]],n);
    if(hi)for(let i=0;i<32;i++){const b=group(g,0,0,0,i*pi/16);box(b,white,0,.009,.090,.0016,.0008,.016).rotation.x=-.78}
    for(let k=0;k<count;k++){
      const ang=pi*2*k/3, r=count===1?0:.041, f=group(g,Math.sin(ang)*r,.032,Math.cos(ang)*r,ang);
      f.rotation.x=range(-.32,.32);f.rotation.z=range(-.24,.24);
      ball(f,orange,0,0,0,.035,.0305,.035,hi?20:10);
      ball(f,leaf,0,.0301,0,.0045,.0016,.0045,8);
      if(k===0){rod(f,leaf,[0,.03,0],[.004,.037,0],.0016,6);ball(f,leaf,.016,.038,0,.015,.0015,.006,9).rotation.z=.26}
      if(hi)for(let q=0;q<16;q++){
        const a=range(0,pi*2), b=range(.24,1.52);ball(f,edge,.0347*Math.sin(a)*Math.sin(b),.0304*Math.cos(b),.0347*Math.cos(a)*Math.sin(b),.00048,.00042,.00048,5);
      }
    }
  }
  // Pillow-sealed wrappers: bowed foil faces pinch together at the crimped ends.
  function snack(p,x,z,a,t,hi){
    const g=group(p,x,0,z,a), cols=hi?14:7, rows=hi?19:10;
    const pos=[],uv=[],idx=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,b=Math.sin(pi*v), f=Math.pow(Math.max(0,Math.sin(pi*u)*b),.53);
      pos.push((u-.5)*(.12-.012*b),.004+.044*f+range(-.002,.002),(.5-v)*.168+range(-.001,.001));uv.push(u,v);
      const k=j*(cols+1)+i;if(i&&j)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(g,packs[t],geo);
    box(g,t?kraft:cherry,0,.002,0,.112,.004,.164);
    for(const b of [-1,1]){box(g,t?kraft:cherry,0,.004,.086*b,.12,.002,.006);if(hi)for(let j=0;j<4;j++)box(g,t?gum:foil[0],0,.0052,(.084+j*.0014)*b,.119,.0005,.00045)}
  }
  function bag(p,x,z,a){
    const g=group(p,x,0,z,a);
    box(g,kraft,0,.002,0,.165,.004,.084);
    for(const b of [-1,1]){
      box(g,kraft,0,.101,.042*b,.165,.2,.0016);
      plane(g,bagArt,0,.101,.043*b,.164,.199,b===1?0:pi);
      for(const s of [-1,1]){
        box(g,kraft,b*.0765,.101,s*.021,.0017,.2,.044).rotation.y=b*s*.275;
        screw(g,.04*s,.182,b*.0445,iron);
      }
      tube(g,paper,[[-.04,.179,b*.046],[-.037,.227,b*.041],[-.021,.252,b*.032],[.01,.258,b*.032],[.036,.235,b*.04],[.04,.179,b*.046]],.0024,16,5);
    }
    for(let i=-1;i<=1;i++){const t=box(g,i?paper:foil[0],i*.038,.19,0,.075,.061,.002);t.rotation.z=i*-.43;t.rotation.x=.27*i}
  }
  function napkin(p,x,z,a){const g=group(p,x,0,z,a);for(let i=0;i<3;i++)box(g,i===1?paper:white,0,.0008+.0014*i,0,.104,.00155,.095).rotation.y=i*.048;
    for(let j=0;j<3;j++)box(g,paper,.038-j*.002,.0045,0,.0008,.0005,.082)}
  function ribbon(g,x,z,a){
    const b=group(g,x,0,z,a), m=pick(foil);
    for(let j=0;j<6;j++){const q=j*.68;box(b,m,j*.017,.002+.001*Math.sin(q),Math.sin(q)*.012,.02,.0005,.005).rotation.y=-.45*Math.cos(q)}
  }
  function notebook(g,x,z,a){
    const b=group(g,x,0,z,a);book(b,0,0,0,.054,.167,.22,.013);book(b,.003,.013,-.004,0,.158,.216,.016,true);
    plane(b,noteArt,.045,.0295,.06,.076,.071,-.14,-pi/2);
    rod(b,ink,[-.063,.033,.084],[-.023,.033,-.061],.004,9);rod(b,rim,[-.063,.033,.084],[-.065,.033,.092],.0031,8);
  }
  function dress(g,id){
    const t=group(g,0,.76,0),a=()=>range(-.53,.53),s=()=>range(-.018,.018),k=id%2;
    if(id===0){
      cup(t,-.204,-.091,.17,0,true);plate(t,.012,.023,true,3);snack(t,.208,-.035,-.31,0,true);
      napkin(t,-.202,.089,.21);ribbon(t,.101,.151,-.21);
    }else if(id===1){
      bag(t,.179,-.114,-.21);can(t,.16,.075,.24,0,true);notebook(t,-.121,-.012,.15);ribbon(t,-.03,.172,.21);
    }else switch(id%9){
      case 0:cup(t,-.19+s(),-.08,a(),k,false);snack(t,.098,.035,a(),1,false);break;
      case 1:plate(t,-.08,s(),false,2);can(t,.187,.06,a(),k,false);break;
      case 2:can(t,.205+s(),-.085,a(),k,false);napkin(t,.067,-.037,a());break;
      case 3:bag(t,-.15,-.118,a());snack(t,.106,-.002,a(),k,false);cup(t,.25,.098,a(),k,false);break;
      case 4:napkin(t,-.16,.06,a());cup(t,-.219+s(),-.082,a(),k,false);break;
      case 5:notebook(t,.146,s(),a());can(t,-.138,.075,a(),k,false);break;
      case 6:snack(t,-.124,s(),a(),k,false);break;
      case 7:plate(t,.116,.01,false,3);cup(t,-.192,s(),a(),k,false);break;
      case 8:can(t,-.221,-.082,a(),k,false);snack(t,.006,.01,a(),1-k,false);napkin(t,.19,.065,a());break;
    }
    if(id>1&&rand()<.48)ribbon(t,-.245,.161,a()*.5);
    for(let j=0;j<(id<2?11:Math.floor(range(0,6)));j++){
      const q=box(t,pick(foil),range(-.3,.3),.0006,range(.142,.209),range(.005,.015),.0006,.004);q.rotation.y=range(0,pi);
    }
  }
  function desk(id,x,z,angle,seatSide){
    const g=group(root,x,0,z,angle);frame(g,id<2);dress(g,id);
    if(seatSide)seat(g,range(-.082,.082),seatSide*range(.433,.545),range(-.31,.31));
  }
  // End clearances include the rotated tops, outward stools and front-left tracking gap.
  for(let i=0;i<9;i++)desk(i,i===0?-2.92:i===1?-2.897:-2.92+range(-.025,.025),i===1?-1.146:-1.85+.70*i,pi/2+range(-.037,.037),i===4||i===7?1:i===3?0:-1);
  for(let i=0;i<11;i++)desk(9+i,2.92+range(-.024,.024),-3.52+.721*i,-pi/2+range(-.044,.044),i===3||i===8?1:i===5?0:-1);
  for(let i=0;i<6;i++)desk(20+i,-1.38+.719*i,-3.50+range(-.024,.024),range(-.04,.04),i===3?0:-1);
}
