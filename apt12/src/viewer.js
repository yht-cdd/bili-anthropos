import * as T from 'three';
import {Box,Scan,Eye,Plus,Minus,RotateCcw,Sunset,Camera,Tags,Armchair,BedDouble,BookOpen,Trees,Utensils,ShowerHead,CookingPot,House,Maximize,Minimize} from 'lucide';
import {model} from './model.js';
import {rooms} from './plan.js';
import {materials} from './light.js';

const $=id=>document.getElementById(id),canvas=$('stage');
const clamp=T.MathUtils.clamp;
function icon(data){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
  for(const [tag,props] of data){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(props))el.setAttribute(k,v);svg.append(el)}return svg;
}
function btn(parent,id,title,data,fn,text=false){
  const b=document.createElement('button');b.id=id;b.title=title;b.setAttribute('aria-label',title);
  if(data)b.append(icon(data));if(text)b.append(title);b.onclick=fn;$(parent).append(b);return b;
}
function select(b,value){b.setAttribute('aria-pressed',String(value))}
async function start(){
  const scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  const building=model();scene.add(building);
  const floor=new T.Mesh(new T.PlaneGeometry(48,48),new T.ShadowMaterial({color:0x252820,opacity:.19}));
  floor.rotation.x=-Math.PI/2;floor.position.set(6,-.253,5);floor.receiveShadow=true;scene.add(floor);
  $('message').textContent='正在加载光照与材质';
  const light=await materials(scene,building,renderer);
  const ortho=new T.OrthographicCamera(-1,1,1,-1,.01,100),persp=new T.PerspectiveCamera(62,1,.025,170);
  let camera=ortho,mode='axo',inside=false,late=false,labels=false,last='living',zoom=1,yaw=-.26,pitch=.94,frustum=1,fov=61;
  const center=new T.Vector3(),dir=new T.Vector3(),mapIcons=[Armchair,Utensils,BedDouble,BookOpen,BedDouble,BedDouble,CookingPot,ShowerHead,ShowerHead,Trees];
  const roomButtons=[btn('rail','all','全屋',House,()=>go('axo'),true)],markers=[];
  const modes=[btn('modes','axo','轴测',Box,()=>go('axo'),true),btn('modes','plan','俯视',Scan,()=>go('plan'),true),btn('modes','in','室内',Eye,()=>go(last),true)];
  for(const [i,[id,name]] of rooms.entries()){
    roomButtons.push(btn('rail',id,name,mapIcons[i],()=>go(id),true));
    markers.push(btn('markers','mark-'+id,name,null,()=>go(id),true));
  }
  const label=btn('tools','tags','房间标注',Tags,()=>{labels=!labels;select(label,labels);draw()});
  const sun=btn('tools','sun','切换午后与斜阳',Sunset,()=>{late=!late;select(sun,late);light(inside,late);draw()});
  btn('tools','photo','导出当前画面',Camera,()=>{
    draw();const a=document.createElement('a');a.download='南庭-'+$('title').textContent+'.png';a.href=canvas.toDataURL('image/png');a.click();
  });
  if(document.fullscreenEnabled){
    const full=btn('tools','full','全屏',Maximize,()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen());
    document.addEventListener('fullscreenchange',()=>full.replaceChildren(icon(document.fullscreenElement?Minimize:Maximize)));
  }
  btn('zoom','plus','放大',Plus,()=>scale(1.18));btn('zoom','minus','缩小',Minus,()=>scale(1/1.18));btn('zoom','reset','复位视角',RotateCcw,()=>go(mode));
  function fit(){
    const aspect=innerWidth/innerHeight,flat=mode==='plan';
    const vh=innerHeight<520?.74:innerHeight<720?.75:.81;
    frustum=Math.max((flat?11.65:12.33)/vh,(flat?12.95:14.87)/aspect);
    ortho.left=-frustum*aspect/2;ortho.right=-ortho.left;ortho.top=frustum/2;ortho.bottom=-ortho.top;
    persp.aspect=aspect;
  }
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3800000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);fit();draw();
  }
  function go(id){
    mode=id;zoom=1;const rec=rooms.find(r=>r[0]===id);inside=!!rec;camera=inside?persp:ortho;
    document.body.classList.toggle('inside',inside);floor.visible=!inside;
    for(const obj of building.children){const layer=obj.userData.layer;obj.visible=layer==='common'||(inside?layer!=='cap':layer==='cap')}
    if(inside){
      last=id;const [,name,area,,from,to,angle]=rec;persp.position.fromArray(from);dir.fromArray(to).sub(persp.position).normalize();
      pitch=Math.asin(dir.y);yaw=Math.atan2(dir.x,dir.z);fov=angle;
      $('title').textContent=name;$('sub').textContent=area?`图示 ${area.toFixed(1)} m²`:'开放式客餐厅';
    }else{
      const flat=id==='plan';pitch=flat?Math.PI/2-.00001:.969;yaw=flat?0:-.269;center.set(6,.43,5.33);
      $('title').textContent=flat?'全屋俯视':'全屋轴测';$('sub').textContent='四室两厅两卫 · 12.00 × 11.00 m';
    }
    label.hidden=inside;label.style.display=inside?'none':'';
    roomButtons.forEach((b,i)=>select(b,i?b.id===id:!inside));modes.forEach(b=>select(b,b.id===(inside?'in':id)));
    const current=inside?$(id):roomButtons[0];$('rail').scrollLeft=current.offsetLeft-$('rail').offsetLeft-($('rail').clientWidth-current.clientWidth)/2;
    light(inside,late);fit();draw();
  }
  function draw(){
    dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    if(inside){
      persp.fov=clamp((fov+Math.max(0,1.22-persp.aspect)*27)/zoom,23,105);persp.lookAt(dir.add(persp.position));
    }else{
      ortho.zoom=zoom;ortho.position.copy(center).addScaledVector(dir,24);ortho.lookAt(center);
      $('north').style.transform=`rotate(${-yaw}rad)`;
    }
    camera.updateProjectionMatrix();renderer.render(scene,camera);
    $('markers').hidden=inside||!labels;
    if(!inside&&labels)markers.forEach((b,i)=>{
      const [x,z]=rooms[i][3],p=new T.Vector3(x,.92,z).project(camera);
      b.style.left=(p.x+1)*50+'%';b.style.top=(1-p.y)*50+'%';b.style.display=Math.abs(p.x)>.949||Math.abs(p.y)>.76?'none':'';
    });
  }
  function scale(f){zoom=clamp(zoom*f,inside?.82:.58,inside?2.6:4.5);draw()}
  const points=new Map();function distance(){const[a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY})};
  canvas.onpointermove=e=>{
    const prev=points.get(e.pointerId);if(!prev)return;const old=points.size===2?distance():0;
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y;points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(old>0){scale(distance()/old);return}
    if(mode==='plan'||(!inside&&(e.buttons===2||e.shiftKey))){
      const ratio=frustum/innerHeight/zoom;center.x-=ratio*(dx*Math.cos(yaw)+dy*Math.sin(yaw));center.z-=ratio*(dy*Math.cos(yaw)-dx*Math.sin(yaw));
    }else{
      yaw+=dx*(inside?.004:-.006)/zoom;pitch=clamp(pitch+dy*.004/zoom,inside?-1.36:.29,inside?1.36:1.565);
    }draw();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};canvas.ondblclick=()=>go(mode);
  addEventListener('resize',resize);addEventListener('keydown',e=>{
    if(e.key==='Escape')go('axo');if(e.key==='Home')go(mode);
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const i=rooms.findIndex(r=>r[0]===mode);go(rooms[(Math.max(0,i)+(e.key==='ArrowRight'?1:-1)+rooms.length)%rooms.length][0])}
  });
  renderer.setSize(innerWidth,innerHeight,false);go('axo');resize();$('load').hidden=true;
  window.atelier={go,draw,get view(){return mode},get info(){return {baked:scene.userData.baked,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}};
}
start().catch(err=>{$('message').textContent='无法加载场景，请使用支持 WebGL 2 的浏览器。';console.error(err)});
