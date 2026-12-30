from PIL import Image, ImageDraw, ImageFont,ImageFilter
import numpy as np, random, math
r=random.Random(152);np.random.seed(71)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold=font.replace('Regular','Bold')
def noise(w,h,sz):
    a=np.random.randn(max(2,h//sz),max(2,w//sz)).astype('float32');return np.array(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC))
def save(a,name):Image.fromarray(np.uint8(np.clip(a,0,255))).save(name+'.jpg',quality=96,subsampling=0)
n=1024
wall=239+sum(noise(n,n,q)*k for q,k in [(256,4),(64,2.5),(12,2),(3,1.8),(1,4.3)])
save(wall,'plaster')
# Cast terrazzo with split stone aggregate and dark brass dividers.
n=2048
v=173+sum(noise(n,n,q)*k for q,k in [(256,3.8),(64,2.6),(15,3.3),(3,4.4),(1,8)])
stone=Image.fromarray(np.uint8(v));d=ImageDraw.Draw(stone)
for i in range(119000):
    x,y=r.uniform(0,n),r.uniform(0,n);rad=1+r.random()**3*4.4;color=r.choice([104,134,138,186,190,200,201,208,212,221,230]);ang=r.random()*math.pi
    d.polygon([(x+math.cos(ang+j*1.047)*rad*r.uniform(.53,1.3),y+math.sin(ang+j*1.047)*rad*r.uniform(.54,1.2)) for j in range(6)],color)
for j in range(0,n,512):
    for k in range(3):
        col=[118,116,189][k];d.line((j+k,0,j+k,n),col);d.line((0,j+k,n,j+k),col)
for i in range(380):
    x,y=r.uniform(0,n),r.uniform(0,n);d.line((x,y,x+r.random()*100,y+r.uniform(-35,35)),r.randrange(140,204))
save(np.asarray(stone.filter(ImageFilter.GaussianBlur(.49)))+noise(n,n,1)*4,'floor')
# Birch veneer, grain follows the long edge of a desk.
w,h=1536,1024;y,x=np.mgrid[:h,:w];warp=noise(w,h,200)*4+noise(w,h,65)*1.5
for i in range(5):
    X,Y=r.uniform(0,w),r.uniform(0,h);warp+=np.tanh((y-Y)*.05)*np.exp(-((x-X)/138)**2-((y-Y)/58)**2)*8
u=y+warp
A=np.array(Image.fromarray(np.random.randn(1100,11).astype('float32')).resize((w,1100),Image.Resampling.BILINEAR));a=A[np.int32(u+32).clip(0,1099),x]
v=224+5*np.sin(u*.29)+2*np.sin(u*1.7)+a*9+noise(w,h,142)*3+noise(w,h,1)*3+noise(w,h,12)*2
save(v,'wood')
# Enamel signs, small stencils, clock.
def label(file,text,bg,fg,border=None,w=1024,h=328,size=168,face=bold):
    im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im)
    if border:d.rounded_rectangle((12,12,w-13,h-13),12,outline=border,width=5)
    d.text((w/2,h*.48),text,fill=fg,font=ImageFont.truetype(face,size),anchor='mm');im.save(file+'.jpg',quality=96)
for j in range(4):label('class'+str(j),'高二（%s）班'%(j+2),'#17425b','#f3f6eb','#d9b773',size=146)
label('banner','欢  度  元  旦     ·     喜  迎  新  年','#a41519','#ffe998','#f3c456',2800,300,182,'brush.ttf')
label('exit','←  安全出口','#09523e','#c7ffc2','#ddffce',800,270,120)
label('couple','新  年  快  乐','#b7191d','#ffd889','#ecaa58',992,310,159,'brush.ttf')
label('paper','福','#c01616','#ffd677','#f3a93c',640,640,492,'brush.ttf')
label('line','勤 学   善 思   笃 行   致 远','#eae6d9','#982927',None,2200,240,152,'brush.ttf')
im=Image.new('RGB',(512,512),'#efede0');d=ImageDraw.Draw(im)
def tick(th,r):return 256+math.sin(th)*r,256-math.cos(th)*r
for j in range(60):
    th=j*math.pi/30;d.line([tick(th,236),tick(th,216 if j%5==0 else 226)],'#131a22',7 if j%5==0 else 3)
    if j%5==0:d.text(tick(th,184),str(j//5 or 12),font=ImageFont.truetype(bold,54),anchor='mm',fill='#161716')
for th,rad,color,w in [(math.pi+.052,122,'#111316',17),(.628,184,'#171922',12),(2.62,210,'#b42318',4)]:d.line([tick(th,-24),tick(th,rad)],color,w)
d.ellipse((244,244,268,268),'#b5351f');im.save('clock.jpg',quality=97)
# A silk shade has a brighter paper centre, dark folded outer ribs and slender golden rings.
w,h=512,512;y,x=np.mgrid[:h,:w];v=np.sin(y*math.pi/h)**.68*(.94+.06*np.cos(x*.393))*(.91+.09*np.cos(y*.26))+noise(w,h,2)*.022
lamp=np.stack([117+138*v,14+53*v**2,4+10*v],2);lamp[(abs(y-42)<3)|(abs(y-470)<3)]=[255,152,39];save(lamp,'silk')
