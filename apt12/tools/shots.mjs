import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const clock=()=>performance.now()/1000,t0=clock();
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--no-sandbox']});
const p=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
p.on('pageerror',e=>{errors.push(String(e));console.log(e)});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,300));console.log(errors.at(-1))}});
fs.mkdirSync('out',{recursive:true});
const save=(file,b)=>fs.writeFileSync('out/'+file,b);
try{
  await p.goto(pathToFileURL('dist/Nanting.html').href);await p.waitForFunction(()=>window.atelier,null,{timeout:90000});
  await p.evaluate(()=>document.fonts.ready);const t1=clock(),log=[];
  const check=()=>p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=80;c.height=60;const ctx=c.getContext('2d');ctx.drawImage(document.querySelector('#stage'),0,0,80,60);
    const b=ctx.getImageData(0,0,80,60).data;
    let s=0,k=0,d=0,hash=0;
    for(let i=0;i<b.length;i+=4){if(b[i+3]<20)continue;const t=b[i]*.3+b[i+1]*.6+b[i+2]*.1;s+=t;d+=t*t;k++;hash=(Math.imul(hash,31)+b[i])|0}
    return {mean:s/k,sd:Math.sqrt(d/k-(s/k)**2),fill:k/4800,hash,...atelier.info};
  });
  const shot=async(id,ui=false)=>{
    const t=clock();if(!ui)await p.evaluate(i=>atelier.go(i),id);
    const buf=ui?await p.screenshot({type:'jpeg',quality:93}):Buffer.from(await p.evaluate(()=>document.querySelector('#stage').toDataURL('image/jpeg',.965).split(',')[1]),'base64');
    const sec=clock()-t;save(id+'.jpg',buf);const stats=await check();log.push({id,sec,bytes:buf.length,...stats});console.log(log.at(-1));
    assert(stats.sd>8&&stats.fill>.08&&stats.baked);
  };
  await shot('desktop',true);const before=await check();await p.mouse.move(840,540);await p.mouse.down();await p.mouse.move(739,620);await p.mouse.up();assert.notEqual((await check()).hash,before.hash);
  await p.click('#reset');await p.click('#tags');await p.click('#mark-living');assert.equal(await p.evaluate(()=>atelier.view),'living');await p.click('#plan');await p.click('#tags');
  await p.setViewportSize({width:390,height:844});await p.click('#axo');await shot('mobile',true);await p.click('#living');await shot('phone-room',true);
  const start=(await check()).hash;await p.click('#sun');assert.notEqual((await check()).hash,start);await p.click('#sun');
  await p.evaluate(()=>{document.getElementById('ui').hidden=true;document.body.style.background='#eaece9'});
  await p.setViewportSize({width:1600,height:1450});
  await p.waitForFunction(()=>document.querySelector('#stage').height===1450);
  for(const id of ['plan','axo']){
    await p.evaluate(i=>atelier.go(i),id);await shot(id,true);
  }
  await p.setViewportSize({width:1600,height:1066});
  await p.waitForFunction(()=>document.querySelector('#stage').height===1066);
  for(const id of ['living','dining','master','study','west','east','kitchen','bath','ensuite','terrace'])await shot(id);
  const timing={loadSec:t1-t0,renderSec:log.reduce((s,i)=>s+i.sec,0),totalSec:clock()-t0,bytes:log.reduce((s,i)=>s+i.bytes,0),log,errors};
  save('timing.json',JSON.stringify(timing,null,2));assert.equal(errors.length,0);
}catch(e){save('failure.txt',JSON.stringify({error:e.stack,errors}));await p.screenshot({path:'out/error.png'});throw e}finally{await browser.close()}
