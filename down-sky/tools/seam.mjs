import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const [folder='out',prefix='ref',pad='',start='92']=process.argv.slice(2),begin=Number(start);
const probe=fileURLToPath(import.meta.resolve('@remotion/compositor-linux-x64-gnu/ffprobe'));
const ft=fileURLToPath(import.meta.resolve('@remotion/compositor-linux-x64-gnu/ffmpeg'));
const gray=(f,n)=>{const b=fs.readFileSync(f),d=new Int32Array(n);return i=>{const k=6*i;if(b[k]===255)return b[k+1]*257+d[b[k+2]]*65537;if(b[k]===0)d[i&15]=b[k+1]*257+b[k+2]*65537;return d[i&15]}};
const w=320,h=180,n=w*h;const decode=(s,i)=>s(i);
const rows=[];
for(const f of [begin,begin+1,begin+2,begin+3,begin+5,begin+6,begin+7,begin+8,begin+9]){
  const reference=fs.readFileSync(`${folder}/${prefix}-${pad}${String(f).padStart(5,'0')}.jpg`);
  const other=fs.readFileSync(`${folder}/${pad}${String(f).padStart(5,'0')}.jpg`);
  const [ra,rb]=[reference,other].map(b=>run(ft,['-v','error','-f','image2pipe','-i','pipe:0','-vf',`scale=${w}:${h},format=gray`,'-frames:v','1','-f','rawvideo','pipe:1'],{input:b,maxBuffer:2e6}));
  if(ra.length!==n||rb.length!==n)throw Error('Incomplete control frame');
  let diff=0;for(let i=0;i<n;i++)diff+=Math.abs(ra[i]-rb[i]);rows.push({frame:f,meanGrayAbs:+(diff/n).toFixed(5)});
}
const result={segment:`${begin}..${begin+14}`,seam:begin+4,rows};fs.writeFileSync(`${folder}/seam.json`,JSON.stringify(result));console.log(rows);
