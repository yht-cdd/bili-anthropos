import * as T from 'three';

const V=(...a)=>new T.Vector3(...a), {sin,cos,PI,sqrt,pow}=Math;
const up=V(0,1,0), unit=new T.SphereGeometry(1,56,40);
function add(g,m,p=[0,0,0]){g.add(m);m.position.set(...p);return m}
function mesh(g,geo,mat,p){const m=add(g,new T.Mesh(geo,mat),p);m.castShadow=m.receiveShadow=true;return m}
function oval(g,mat,p,s){const m=mesh(g,unit,mat,p);m.scale.set(...s);return m}
const paint=(color,roughness=.46,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
function strand(g,mat,points,r,segments=22){
  const c=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  return mesh(g,new T.TubeGeometry(c,segments,r,12,false),mat);
}
function tube(g,mat,r){
  const m=mesh(g,new T.CylinderGeometry(r,r*.9,1,24),mat);
  return (a,b)=>{m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())};
}

// Each down fibre is a bent, tapered ribbon. Its width is projected onto the
// camera plane while its root, bend and shading stay locked to the follicles.
const vertex=`
attribute vec3 fibre;
attribute vec3 guide;
uniform vec3 sun;
varying vec3 rgb;
void main(){
 vec4 p = modelViewMatrix * vec4(position,1.);
 vec3 t = normalize(normalMatrix*guide);
 p.xy += normalize(t.yx*vec2(-1.,1.)+vec2(.0001))*fibre.y;
 gl_Position = projectionMatrix * p;
 vec3 N=normalize(normalMatrix*normal);
 vec3 V=normalize(-p.xyz), L=normalize((viewMatrix*vec4(sun,0.)).xyz);
 float direct=dot(N,L), up=dot(N,viewMatrix[1].xyz);
 float edge=pow(1.-abs(dot(N,V)),3.);
 float front=pow(max(.0,(direct+.3)/1.3),1.55);
 float sheen=pow(1.-abs(dot(t,normalize(L+V))),7.0);
 vec3 bounced=mix(vec3(.86,.427,.154),vec3(.51,.575,.83),smoothstep(-1.,.88,up));
 vec3 col=bounced*(.81+.14*up)+vec3(2.6,1.73,.78)*front;
 col+=vec3(1.,.68,.35)*(.24*sheen+edge*1.7)*smoothstep(-.45,.6,direct);
 rgb=col*fibre.z*mix(.74,1.19,fibre.x);
}`;
const fragment=`varying vec3 rgb;
void main(){gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function down(parent,place,radii,count,length,kind,material,under,seed){
  const g=add(parent,new T.Group(),place);
  oval(g,under,[0,0,0],radii);
  const pos=new Float32Array(count*15), normals=new Float32Array(count*15), guides=new Float32Array(count*15), attr=new Float32Array(count*15), ix=new Uint32Array(count*9);
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const [rx,ry,rz]=radii;
  for(let i=0;i<count;i++){
    const az=rng()*PI*2, y=2*rng()-1, x=sqrt(1-y*y)*cos(az), z=sqrt(1-y*y)*sin(az);
    const n=V(x/rx,y/ry,z/rz).normalize(), root=V(x*rx,y*ry,z*rz);
    const k=sin(x*27+y*11+sin(16*z))+sin(23*y+z*32);
    let dir=kind==='head'?V(.33+.2*k,-.86+.22*sin(x*21),.28*z+.15*k):kind==='wing'?V(-1,-.19+.12*k,.16*k):V(1,-.32+.19*k,.15*k);
    dir.addScaledVector(n,-n.dot(dir)).add(V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(.59)).normalize();
    const mag=length*(.61+.72*rng()+.14*k+.58*pow(rng(),14)), width=(kind==='head'?.00154:.00205)*(.6+.78*rng());
    let ambient=1;
    if(kind==='head'){
      const radius=(root.x+.115)**2+(root.y-.103)**2;
      ambient-=.48*Math.exp(-radius/.015)*Math.abs(z);
      ambient-=.28*Math.exp(-((root.y+.15)**2+root.z**2)/.08)*Math.max(-x,0);
    }else if(kind==='body')ambient-=.4*Math.exp(-((x+.74)**2+(y-.71)**2+z*z)/.33);
    const tone=ambient*(.72+.48*rng()+.04*k), curl=V().crossVectors(dir,n).multiplyScalar((rng()-.5)*.42);
    const tangent=dir.clone().addScaledVector(n,.39).normalize();
    for(let j=0;j<5;j++){
      const h=j<2?0:j<4?.46:1, index=5*i+j;
      root.clone().addScaledVector(n,mag*(.75*h-.42*h*h)-.001).addScaledVector(dir,mag*(.94*h)).addScaledVector(curl,mag*h*h).toArray(pos,3*index);
      n.toArray(normals,3*index);tangent.toArray(guides,3*index);
      attr.set([h,(j%2?1:-1)*width*(1-h*h),tone],3*index);
    }
    let q=i*5;ix.set([q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4],i*9);
  }
  const geo=new T.BufferGeometry();geo.setIndex(new T.BufferAttribute(ix,1));
  for(const [name,array] of Object.entries({position:pos,normal:normals,guide:guides,fibre:attr}))geo.setAttribute(name,new T.BufferAttribute(array,3));
  add(g,new T.Mesh(geo,material));return g;
}

// Loft separate upper and lower mandibles along the bill's slightly curved seam.
function bill(g,material,lower){
  const sections=[[.225,.181,.209,-.200],[.31,.188,.237,-.207],[.39,.175,.221,-.214],[.47,.155,.194,-.221],[.66,.144,.143,-.234],[.844,.136,.098,-.245],[.939,.103,.071,-.248],[.98,.056,.04,-.246],[.991,.002,.004,-.24]];
  const pos=[],ix=[],n=56;
  for(let i=0;i<sections.length;i++){
    const [d,w,h,base]=sections[i];
    for(let j=0;j<=n;j++){
      const a=j*2*PI/n, c=cos(a), s=sin(a),f=lower?-.32:1;
      const height=s>=0?pow(s,.78)*h:-.004;
      pos.push(-d+(lower?.008:0),base+f*height+(lower?-.011:.001)+.007*c*c,w*c*(lower?.99:1));
      const k=i*(n+1)+j;if(j<n&&i>0)ix.push(k-n-1,k,k+1,k+1,k-n,k-n-1);
    }
  }
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setIndex(lower?ix:ix.reverse());b.computeVertexNormals();
  return mesh(g,b,material);
}

export function makeBird(parent,sun){
  const flock=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,uniforms:{sun:{value:sun}}});
  const cream=paint(0xffebd7,.88), orange=paint(0xf99113,.39), top=paint(0xff9d0a,.41,{side:T.DoubleSide}), bottom=paint(0xe77908,.51,{side:T.DoubleSide});
  const dark=paint(0x3c130b,.63), shell=paint(0x130e0c,.18,{envMapIntensity:.38}), glint=new T.MeshBasicMaterial({color:0xfff5db});
  const trunk=add(parent,new T.Group());
  const body=down(trunk,[.235,2.13,0],[.925,.506,.506],64000,.061,'body',flock,cream,912);
  body.rotation.z=-.042;
  down(trunk,[-.366,2.565,0],[.167,.34,.17],7800,.045,'body',flock,cream,29).rotation.z=.205;
  const head=add(trunk,new T.Group());
  down(head,[0,0,0],[.435,.401,.404],89000,.047,'head',flock,cream,350);
  const lid=[],limbs=[];
  const jaw=add(head,new T.Group());bill(head,top,false);bill(jaw,bottom,true);
  oval(head,dark,[-.62,-.234,0],[.357,.01,.135]).rotation.z=.06;
  for(const s of [-1,1]){
    const eye=add(head,new T.Group(),[-.115,.104,s*.372]);
    eye.rotation.y=-s*.24;lid.push(eye);
    oval(eye,shell,[0,0,0],[.096,.094,.058]);
    oval(eye,glint,[-.038,.039,s*.048],[.009,.009,.007]);
    oval(eye,glint,[-.017,.052,s*.047],[.0034,.0034,.003]);
    oval(head,paint(0x9e4609),[-.542,-.108,s*.122],[.032,.009,.01]).rotation.z=.23;
    const wing=down(parent,[-.312,2.075,s*.487],[.54,.152,.113],12800,.04,'wing',flock,cream,278+3*s);
    wing.rotation.z=.402;
    const thigh=tube(parent,orange,.052),shin=tube(parent,orange,.045),knee=oval(parent,orange,[0,0,0],[.055,.058,.054]);
    const foot=add(parent,new T.Group());oval(foot,orange,[0,.04,0],[.144,.044,.088]);
    for(let i=-1;i<=1;i++){
      const toe=[-.253+Math.abs(i)*.055,.009,.151*i];
      strand(foot,orange,[[.038,.048,0],[-.077,.043,i*.064],[-.17,.035,i*.132],toe],.033);
      oval(foot,orange,toe,[.034,.032,.032]);
    }
    limbs.push((phase,bob)=>{
      const a=phase+(s===1?0:PI);foot.position.set(.1+.265*cos(a),.712+.265*sin(a),s*.36);
      foot.rotation.z=.13*sin(a-.6);
      const hip=V(.254,1.858+bob,s*.322),heel=V(.039,.053,0).applyQuaternion(foot.quaternion).add(foot.position);
      const line=heel.clone().sub(hip),perp=V(line.y,-line.x,0).normalize();
      const bend=sqrt(Math.max(.006,.755**2-line.lengthSq()/4));
      knee.position.lerpVectors(hip,heel,.5).addScaledVector(perp,bend);knee.position.z+=.046*s;
      thigh(hip,knee.position);shin(knee.position,heel);
      wing.position.y=2.068+bob*.56;wing.rotation.z=.404+bob*.78+.014*sin(a);
    });
  }
  const feelers=[-1,1].map(side=>{
    const end=oval(head,cream,[0,0,0],[.043,.046,.042]);const curve=strand(head,cream,[[0,.3,0],[0,.6,0],[1,.7,0]],.028,44);
    return (t,wind)=>{
      const p=[V(.065,.344,side*.042),V(.101,.518,side*.06)];
      if(side<0)p.push(V(.16+.07*wind,.718,-.074),V(.205+.106*wind+.029*cos(t*4),.827+.031*sin(t*5),-.115));
      else {const s0=V(.185,.567,.072),s1=V(.28,.68,.045),s2=V(.76,.65,.105),s3=V(1.25,.663,.119),s4=V(1.258,.696,.124);
        for(let i=0;i<=27;i++){const u=i/27, v=1-u, a=(.072+.057*wind)*sin(7.4*u-5.6*t)*sin(PI*u), k=v*v*v;
          p.push(V(k*s0.x+3*v*v*u*s1.x+3*v*u*u*s2.x+u*u*u*s3.x+s4.x*u*u*u, k*s0.y+3*v*v*u*s1.y+3*v*u*u*s2.y+u*u*u*s3.y+(s4.y-s3.y)*u*u*u+a+.018*sin(t*3-u*6)*sin(PI*u), k*s0.z+3*v*v*u*s1.z+3*v*u*u*s2.z+u*u*u*s3.z));}}
      end.position.copy(p[p.length-1]);curve.geometry.dispose();curve.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(p),56,.03,14,false);
    };
  });
  return (t,phase,wind,look)=>{
    const bob=.011+.015*sin(2*phase-.56)+.008*cos(t*4);
    trunk.position.set(.007*sin(phase),bob,.021*sin(phase));
    head.position.set(-.465-.09*wind+.016*cos(phase),2.978-.114*wind+.013*sin(phase),.026*sin(phase-.81));
    head.rotation.set(.038*sin(t*2.5)+.14*look,.025*sin(t*1.68)+look*.264,-.07+.038*cos(t*2.8)-.22*wind-.075*look,'YXZ');
    let blink=1;for(const at of [2.86,4.56,7.1,9.72,12.86,16.33,18.89])blink=Math.min(blink,1-.965*Math.exp(-(((at-t)/.068)**2)));
    for(const e of lid)e.scale.y=blink;
    jaw.rotation.z=.014+.024*wind+.032*look;
    for(const update of limbs)update(phase,bob);
    for(const update of feelers)update(t,wind);
  };
}
