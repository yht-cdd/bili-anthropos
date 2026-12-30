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
ban=Image.new('RGB',(2800,300),'#a01217');db=ImageDraw.Draw(ban)
db.rounded_rectangle((12,12,2787,287),12,outline='#f4c467',width=5)
for i,ch in enumerate('欢度元旦喜迎新年'):
    db.text((1400+(i-3.5)*224+(-52 if i<4 else 52),137),ch,font=ImageFont.truetype('brush.ttf',196),anchor='mm',fill='#ffeaac')
db.ellipse((1382,135,1418,171),fill='#ffe89c');ban.save('banner.jpg',quality=97)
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
# Backlit winter camphor crowns; a high-value neutral key encodes cutouts for rays.
for ver in range(5):
    n=1536;im=Image.new('RGB',(n,n),'white');d=ImageDraw.Draw(im)
    def branch(x,y,a,l,t,deep):
        pts=[(x,y)];orig=a
        for k in range(4):
            a+=r.uniform(-.16,.16);x+=math.sin(a)*l/4;y-=math.cos(a)*l/4;pts.append((x,y))
        c=r.choice(['#0a111c','#151824','#101620','#131723'])
        d.line(pts,fill=c,width=max(1,int(t)),joint='curve')
        if deep>0:
            for k in range(2 if r.random()<.67 else 3):
                u,v=pts[r.choice([3,4,4])] if k>0 else pts[4]
                direction=a*.84+([-.38,.43,.01][k])*r.uniform(.44,1.6)+r.uniform(-.25,.25)
                if abs(u-768)>628:direction*=.43
                branch(u,v,direction,l*r.uniform(.584,.77),t*r.uniform(.51,.76),deep-1)
        else:
            value=r.uniform(.62,1.13);rr=r.randrange(29,81)
            for q in range(rr):
                u=x+r.gauss(0,21);v=y+r.gauss(0,16);sz=r.uniform(3,11);b=r.random()*math.pi;k=value*r.uniform(.68,1.13)
                col=tuple(int(i*k) for i in r.choice([(12,28,32),(11,20,28),(26,42,46),(18,32,33),(11,22,28),(8,21,25),(37,47,45)]))
                if r.random()<.023:col=(54,57,44)
                dx=sz*math.cos(b);dy=sz*math.sin(b);d.polygon([(u-dx,v-dy),(u+.442*dy,v-.442*dx),(u+dx,v+dy),(u-.43*dy,v+.43*dx)],col)
    for a in [-1.19,-.81,-.45,.09,.553,.916,1.15]:branch(768+r.randrange(-63,64),1350+r.randrange(-76,108),a,r.uniform(174,277),r.uniform(19,31),6)
    d.polygon([(719,1536),(750,1010),(798,1145),(832,1536)],fill='#10151e');im.save('crown%d.jpg'%ver,quality=95,subsampling=0)
# The distant glazing: slatted curtains, luminous tubes and silhouettes in the empty rooms.
for j in range(12):
    w=336;h=568;bright=j<8
    color=[(234,212,176),(180,198,208),(235,191,125),(176,183,196),(243,216,174),(235,222,188),(210,194,184),(221,170,102),(31,47,65),(21,32,46),(45,57,73),(26,32,47)][j]
    im=Image.new('RGB',(w,h),color);d=ImageDraw.Draw(im)
    if bright:
        d.polygon([(0,0),(336,0),(336,104),(0,175)],tuple(int(c*.67) for c in color))
        for pos in [106,175]:d.line([(-25,pos),(336,pos-58)],fill=(255,255,250),width=13)
        if j%2==0:d.rectangle((65,292,336,454),fill=(77,80,72))
        d.rectangle((0,445,336,568),fill=tuple(int(c*.57) for c in color))
        for k in range(9):
            x=r.randint(-50,299);y=r.randint(476,535);d.rectangle((x,y,x+89,y+23),fill=(83,70,56));d.rectangle((x+6,y+19,x+82,y+56),fill=(62,53,52))
    else:
        d.polygon([(0,230),(208,132),(336,162),(336,412),(76,438),(0,328)],tuple(int(c*.71) for c in color))
        for i in range(6):d.rectangle((r.randint(0,w-48),r.randint(180,329),w,372),fill=tuple(int(c*.61) for c in color))
    for x in range(r.choice([0,0,50,85,183,291,326]),350,12):
        v=.46+.28*math.sin(x*.13)+.19*r.random();d.polygon([(x,0),(x+13,0),(x+4,492),(x-12,495)],fill=tuple(int(c*v) for c in color))
    a=np.array(im.filter(ImageFilter.GaussianBlur(2.5))).astype('float32');a*=np.linspace(1.04,.73,h)[:,None,None];a+=noise(w,h,9)[:,:,None]*2
    save(a,'window%d'%j)
# Flush rooftop and apartment blocks only seen at twilight distance.
for k in range(4):
    im=Image.new('RGB',(360,744),(23,31,48));d=ImageDraw.Draw(im)
    for i in range(18):
        for j in range(9):
            if r.random()>.31:continue
            x=10+j*39;y=15+i*40;c=r.choice(['#2b394f','#43495a','#64584d','#302f32','#586477','#cc9766','#464956','#282f44','#2e3749']);d.rectangle((x,y,x+14,y+13),fill=c)
    im.save('distant%d.jpg'%k,quality=92)
