import fs from 'node:fs';
import {resolve} from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderFrames,selectComposition,openBrowser} from '@remotion/renderer';
const [mode='stills',first='0',count='480',patchDir='']=process.argv.slice(2),start=Number(first),n=Number(count);
const stills=mode==='stills',frames=stills?[0,117,120,153,246,389,427,479]:Array.from({length:n+(9*97===start?-1:start+n<480?1:0)},(_,i)=>i+start);
const before=Date.now(),folder=patchDir?'out/'+start:'out';fs.mkdirSync(folder,{recursive:true});
const serveUrl=await bundle({entryPoint:resolve('src/index.jsx')});
const chromiumOptions={gl:'swangle'},timeoutInMilliseconds=160000;
const browser=await openBrowser('chrome',{chromiumOptions});
try{
  const base={serveUrl,chromiumOptions,puppeteerInstance:browser,timeoutInMilliseconds,inputProps:{},onBrowserLog:({type,text})=>{if(type==='error'||/THREE|shader error/i.test(text))console.log(type,text)}};
  const composition=await selectComposition({...base,id:'CloudRide'});
  const ready=Date.now();let bytes=0;
  await renderFrames({...base,composition,concurrency:1,frames,outputDir:null,imageFormat:'jpeg',jpegQuality:96,
    onFrameBuffer:(buffer,f)=>{
      const path=(!stills&&f===start+n?'ref-':'')+String(f).padStart(5,'0')+'.jpg';
      fs.writeFileSync(folder+'/'+path,buffer);bytes+=buffer.length;
    },onStart:info=>console.log('begin',info.frameCount),onFrameUpdate:(i,f,ms)=>console.log(f,ms)});
  const end=Date.now();
  const meta={start,n,frames,bytes,loadSec:(ready-before)/1000,renderSec:(end-ready)/1000,totalSec:(end-before)/1000,from:ready,until:end};
  fs.writeFileSync(folder+'/timing.json',JSON.stringify(meta));console.log(meta);
}finally{await browser.close({silent:true});}
