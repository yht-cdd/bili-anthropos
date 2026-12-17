import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const frames=`${process.cwd()}/collected`,output='package/final',total=480,fps=24,expected=total/fps;
fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output+'/frames',{recursive:true});
const worker=Object.keys(Object.fromEntries(fs.readdirSync(frames).sort().map(k=>[k,1]))).filter(k=>/^film-[\w-]+$/.test(k));
const timings=worker.map(k=>JSON.parse(fs.readFileSync(`${frames}/${k}/timing.json`))).filter(x=>x.frames.length>0&&x.start%24===0&&!['96','192','288','384'].includes(String(x.start))&&x.start<=456).sort((a,b)=>a.start-b.start);
if(JSON.stringify(timings.map(x=>x.start))!==JSON.stringify(Array.from({length:20},(_,i)=>i*24)))throw Error('Missing shard interval');
const expectedIds=Array.from({length:total},(_,i)=>String(i).padStart(5,'0'));
for(const id of expectedIds){const from=timings.find(t=>+id>=t.start&&+id<t.start+t.frames.length);if(!from)throw Error('Frame not scheduled '+id);const f=`${frames}/film-${String(timings.indexOf(from)).padStart(2,'0')}/${id}.jpg`;if(!fs.existsSync(f))throw Error('missing '+f);fs.copyFileSync(f,`${output}/frames/${id}.jpg`)}
const got=fs.readdirSync(output+'/frames').filter(n=>/^\d{5}\.jpg$/.test(n)),missing=expectedIds.filter(id=>!got.includes(id+'.jpg'));
if(expectedIds.length!==got.length||missing.length)throw Error('Frame validation failed');
const ffmpeg=fileURLToPath(import.meta.resolve('@remotion/compositor-linux-x64-gnu/ffmpeg')),probe=fileURLToPath(import.meta.resolve('@remotion/compositor-linux-x64-gnu/ffprobe'));
const mp4=output+'/DownTheSky.mp4';
run(ffmpeg,['-y','-hide_banner','-loglevel','error','-framerate',String(fps),'-i',output+'/frames/%05d.jpg','-i','music-src.wav','-map','0:v:0','-map','1:a:0','-frames:v',String(total),'-c:v','libx264','-preset','medium','-crf','17','-profile:v','high','-pix_fmt','yuv420p','-r',String(fps),'-movflags','+faststart','-c:a','libfdk_aac','-b:a','256k','-ar','48000','-ac','2',mp4],{stdio:'inherit'});
const raw=run(probe,['-v','error','-count_frames','-show_entries','stream=codec_name,codec_type,width,height,r_frame_rate,nb_frames,nb_read_frames,duration,bit_rate:format=duration,size','-of','json',mp4],{encoding:'utf8'});
const report=JSON.parse(raw),v=report.streams.find(s=>s.codec_type==='video'),a=report.streams.find(s=>s.codec_type==='audio');
if(Number(v.nb_read_frames)!==total||Math.abs(Number(report.format.duration)-expected)>.03||Number(v.width)!==1920||Number(v.height)!==1080)throw Error('Final validation failed '+raw);
const record={expected,got:got.length,missing:missing.length,worker:timings.length,renderWindow:{from:Math.min(...timings.map(x=>x.from)),until:Math.max(...timings.map(x=>x.until))},timings,probe:report,framesBytes:Number(run('du',['-sb',output+'/frames'],{encoding:'utf8'}).split(/\s/)[0]),mp4Bytes:fs.statSync(mp4).size};
fs.writeFileSync(output+'/report.json',JSON.stringify(record,null,2));console.log({expected,got:got.length,missing:missing.length,probe:report});
// Leave the merged frames in the artifact and encode a compact preview for inline review.
run(ffmpeg,['-y','-v','error','-i',mp4,'-vf','select=not(mod(n\\,12)),scale=640:-2,tile=5x8','-frames:v',1,output+'/contact.jpg']);fs.copyFileSync(mp4,'../DownTheSky.mp4');
for (const f of ['00','05','08','10','12','14','16','19'])fs.copyFileSync(output+`/frames/${String(+f*fps+12).padStart(5,'0')}.jpg`,`../${f}.jpg`);
