from pathlib import Path
import sys,subprocess as sp,json,math
N=576;fps=24;K=20
matrix=[dict(shard=i,start=i*(N//K)+min(i,N%K),count=N//K+int(i<N%K)) for i in range(K)]
if sys.argv[1]=='plan':
    print('matrix='+json.dumps({'include':matrix},separators=(',',':')));print('total='+str(N));sys.exit()
from PIL import Image,ImageDraw
import numpy as np
out=Path('out');out.mkdir(exist_ok=True)
def contact(files):
    w=560;h=w*9//16;big=Image.new('RGB',(w*3,h*((len(files)+2)//3)));d=ImageDraw.Draw(big)
    for i,p in enumerate(files):
        x=i%3*w;y=i//3*h
        with Image.open(p) as im:big.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
        d.rectangle([x,y,x+50,y+19],fill='#121315');d.text((x+5,y+3),p.stem,fill='white')
    big.save(out/'contact.jpg',quality=94)
if sys.argv[1]=='contact':contact(sorted(out.glob('[0-9]*.jpg')));sys.exit()
def run(*a):sp.run(a,check=True)
def gray(p):
    with Image.open(p) as img:return np.array(img.convert('L'),dtype='float32')
def diff(x,y):return float(np.mean(np.abs(x-y)))/2.55
paths={};timing=[];gaps=[];total=0
for b in matrix:
    part=Path('parts')/('part-'+str(b['shard']));tm=json.loads((part/'timing.json').read_text());timing.append({**tm,**b,'renders':tm['count']});frames=sorted(part.glob('[0-9]*.jpg'));assert len(frames)==b['count']
    for frame in frames:
        i=int(frame.stem);assert i not in paths and frame.name=='%05d.jpg'%i;paths[i]=frame;total+=1
missing=sorted(set(range(N))-set(paths));print('Expected',N,'got',total,'missing',missing);assert N==total and not missing
for b in matrix[1:]:
    n=b['start'];reference=paths[n-1].parent/'reference.jpg';a=gray(reference);prior=gray(paths[n-1]);other=gray(paths[n]);base=diff(a,prior);err=diff(a,other);assert err<=2*base+1e-7
    gaps.append(dict(frame=n,continuousDifferencePct=err,normalChangePct=base,ratio=err/max(1e-8,base),actualChangePct=diff(other,prior)))
print('Seams',gaps);dest=Path('sequence');dest.mkdir(exist_ok=True)
for i,p in paths.items():(dest/p.name).symlink_to(p.resolve())
contact([paths[k] for k in [0,84,96,152,217,255,290,325,365,393,424,462,498,539,570]])
run('/usr/bin/python3',str(Path(__file__).with_name('roomtone.py')))
target=str(out/'Evening-2027.mp4')
run('ffmpeg','-hide_banner','-loglevel','error','-framerate','24','-i','sequence/%05d.jpg','-i','dusk.wav','-map','0:v','-map','1:a','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','15','-c:a','aac','-b:a','192k','-movflags','+faststart',target)
probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',target]));v=probe['streams'][0];print(v);assert int(v['nb_frames'])==N and (v['width'],v['height'])==(1920,1080) and abs(float(v['duration'])-N/fps)<.001
(out/'report.json').write_text(json.dumps(dict(expected=N,got=total,missing=len(missing),probe=probe,seams=gaps,timings=timing),indent=2))
