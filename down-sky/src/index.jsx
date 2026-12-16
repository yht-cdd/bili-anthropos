import React,{useRef,useLayoutEffect} from 'react';
import {AbsoluteFill, Composition, Img, registerRoot, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, cancelRender} from 'remotion';
import {build,shot} from './shot.js';

const fract=x=>x-Math.floor(x), seed=i=>fract(Math.sin(i*127.173+445)*37937.839);
const smooth=x=>x*x*(3-2*x);
function fbm(u,v){
  let n=0;
  for(let scale=2.3,amp=.65;scale<144;scale*=2.08,amp*=.54){
    const a=u*scale+61,b=v*scale+33,x=smooth(fract(a)),y=smooth(fract(b));
    const i=Math.floor(a)+293*Math.floor(b);
    n+=amp*((1-y)*((1-x)*seed(i)+x*seed(i+1))+y*((1-x)*seed(i+293)+x*seed(i+294)));
  }
  return n;
}
function cloudSprite(){
  const c=document.createElement('canvas');c.width=464;c.height=324;
  const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const u=x/c.width,v=y/c.height,d=4*((u-.5)**2+(v-.5)**2),i=(x+y*c.width)*4;
    const f=fbm(u*2.8,v*2.4),l=Math.max(0,v-.25)*.85;
    im.data.set([255-l*118,242-l*87,215-l*23,Math.min(255,Math.max(0,(.81-d+f-.85)*770))],i);
  }
  ctx.putImageData(im,0,0);return c;
}
function vapour(ctx,img,q,near){
  const {t,wind,cloud}=q;ctx.clearRect(0,0,1920,1080);
  for(let i=near?0:7;i<(near?7:23);i++){
    const r=seed(i),p=seed(40+i),a=seed(i+77),s=near?1:.49;
    const sec=t+Math.max(0,Math.min(5,t-5))*1.62;
    const f=fract(sec*(.19+r*.103)*s+p),size=(910+720*r)*s;
    let x=f*4360-1220,y=(near?1126:931)+264*(a-.5)+Math.sin(t*1.7+i)*72;
    if(t>=5&&t<10){x=f*3200-640+(p-.5)*1300;y=930+1146*Math.pow(Math.abs(x-960)/1200,1.38)+(a-.5)*260+52*Math.sin(4*f+i);}
    if(t>=14){const dir=i%2?1:-1;x=960+dir*(255+f*2150);y+=-206+268*f;}
    ctx.globalAlpha=Math.min(1,Math.min(f,1-f)*7)*(near?.51:.78);
    ctx.drawImage(img,x-.67*size,y-size*.365,1.34*size,size*.73);
  }
  if(!near)return;
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<130;i++){
    const a=seed(i+133),b=seed(i+343),d=seed(i+700),f=fract((.09+d*.55)*(t+Math.max(0,Math.min(5,t-5)))+a);
    let x=f*2160-120,y=100+1030*b-188*Math.sin(f*3+i)-wind*(f-.5)*1630;
    let len=2+wind*41*d*d;
    if(t>=14){x=960+Math.cos(b*6.283)*f*1540;y=610+Math.sin(b*6.283)*f*1120;len=2;}
    ctx.globalAlpha=(.19+.48*a)*Math.sin(f*Math.PI)*(.4+.6*d);ctx.lineCap='round';ctx.lineWidth=1+2*d;ctx.strokeStyle='#ffcb77';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y-len*wind*.86);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';
  const sun=ctx.createRadialGradient(-40,540,18,-40,540,1000);
  sun.addColorStop(0,'rgba(255,228,155,.39)');sun.addColorStop(.58,'rgba(253,171,93,.072)');sun.addColorStop(1,'rgba(255,128,80,0)');
  ctx.globalAlpha=.72-.59*wind;ctx.fillStyle=sun;ctx.fillRect(0,0,1920,1080);
  if(cloud>.0001){
    ctx.globalAlpha=cloud;ctx.fillStyle='#fff3dd';ctx.fillRect(0,0,1920,1080);
    ctx.globalAlpha=cloud*.68;ctx.drawImage(img,-560+1000*(t-10),-415-750*(t-10),3150,2000);
  }
  ctx.globalAlpha=1;
}

const layer={position:'absolute',inset:0,width:'100%',height:'100%'};
function Film(){
  const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(), q=shot(frame/fps);
  const front=useRef(null),back=useRef(null),model=useRef(null),rig=useRef(null),puff=useRef(null);
  useLayoutEffect(()=>()=>{rig.current?.dispose();rig.current=null},[]);
  useLayoutEffect(()=>{
    const handle=delayRender('Fibre groom and volumetric layers');
    try{
      if(!rig.current)rig.current=build(model.current,width,height);
      if(!puff.current)puff.current=cloudSprite();
      vapour(back.current.getContext('2d'),puff.current,q,false);
      rig.current.draw(q);
      vapour(front.current.getContext('2d'),puff.current,q,true);
      continueRender(handle);
    }catch(e){cancelRender(e)}
  },[frame]);
  const z=q.scale, ty=Math.max(.54-z*.5,Math.min(q.y,.38*z-.54));
  return <AbsoluteFill style={{overflow:'hidden',background:'#a4c0dd'}}>
    <Img src={staticFile(q.plate+'.jpg')} style={{...layer,objectFit:'cover',filter:`blur(${q.defocus}px) saturate(.95)`,transform:`rotate(${q.angle}rad) translate(${-q.x*100}%,${-ty*100}%) scale(${z})`}}/>
    <canvas style={layer} width={1920} height={1080} ref={back}/>
    <canvas style={layer} width={width} height={height} ref={model}/>
    <canvas style={layer} width={1920} height={1080} ref={front}/>
    <AbsoluteFill style={{background:'radial-gradient(ellipse at 48% 46%, transparent 49%, rgba(45,22,49,.07) 78%,rgba(40,16,40,.21) 107%)'}}/>
  </AbsoluteFill>;
}
const Root=()=><Composition id="CloudRide" component={Film} width={1920} height={1080} fps={24} durationInFrames={480}/>;
registerRoot(Root);
