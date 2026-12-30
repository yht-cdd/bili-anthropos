"""Quiet original location effects, not a music bed. Nominal clock is camera time."""
import numpy as np, wave
R=48000;N=R*24
rand=np.random.default_rng(42127);a=np.zeros((N,2));t=np.arange(N)/R

def band(n,hz,lo=10):
    f=np.fft.rfftfreq(n,1/R);s=np.fft.rfft(rand.standard_normal(n));s*=np.exp(-(f/hz)**2)*(1-np.exp(-(f/lo)**2));v=np.fft.irfft(s,n);return v/np.std(v)
def ramp(q):
    x=np.clip(q,0,1);return x*x*(3-2*x)
def envelope(t,p):return np.interp(t,*zip(*p))
def spot(sig,time,pan=0,level=1.0):
    for ch in range(2):
        k=round((time+.00065*max(0,pan*(1-2*ch)))*R);n=min(len(sig),N-k)
        if n>0:a[k:k+n,ch]+=sig[:n]*level*np.sqrt(1+pan*(2*ch-1))
def click(time,gain,f,pan):
    u=np.arange(R//2)/R
    x=.43*band(len(u),5300,900)*np.exp(-u*223)+.76*np.sin(2*np.pi*u*f)*np.exp(-43*u)+.31*np.sin(2*np.pi*u*f*1.73)*np.exp(-u*60)
    for offs,vol in [(0,1),(.019,.13),(.041,.083),(.067,.041)]:spot(x,time+offs,pan,gain*vol)
# Inside: fluorescent fittings, ventilation, tiny natural paper/porcelain sounds.
outer=ramp((t-10.85)/3.56)
for c in (0,1):
    a[:,c]+=(1-.92*outer)*(.009*band(N,306,54)+.002*band(N,4200,800)+.0028*np.sin(2*np.pi*100*t+.12*c+.16*np.sin(t)))
    gust=.72+.15*np.sin(t*1.93+c*.27)+.18*np.sin(t*3.62+.2*c)
    a[:,c]+=(.18+.82*outer)*(.01*band(N,500,63)*gust+.0035*band(N,2204,470)+.0041*band(N,120,31))
    a[:,c]+=.0034*band(N,180,46)
for ts,gain,p in [(.53,.007,-.5),(1.93,.004,-.33),(6.41,.004,.61),(12.28,.005,.19)]:
    buf=band(32000,8020,2470)*np.interp(np.arange(32000),[0,1800,3734,6884,9582,16278,18753,23249,31999],[0,.44,.03,1,.14,.09,.67,.08,0]);spot(buf,ts,p,gain)
for ts,f,gain,p in [(.713,1622,.024,-.32),(.839,1543,.013,-.35),(2.327,1957,.011,.21),(7.824,1074,.013,.46),(13.536,1330,.018,-.56)]:click(ts,gain,f,p)
# Small, delayed thumps and diffuse crackle from the courtyard, no crowd or speech.
def fireworks(t0,vol,p):
    u=np.arange(2*R)/R;echo=np.exp(-u*2.94);hit=ramp(u*460)*np.exp(-u*10.7);q=band(len(u),115,24)*hit+.41*np.sin(2*np.pi*(85*u+1.3*(1-np.exp(-27*u))))*hit
    q+=.29*band(len(u),1370,176)*np.exp(-u*19)+.33*band(len(u),227,32)*echo
    spot(q,t0,p,vol)
    for c in [-1,1]:
        spot((band(len(u),437,56)*.24+band(len(u),2200,420)*.031)*echo*ramp(u*28),t0+rand.uniform(.073,.14),c*.9,vol)
    for j in range(44):
        d=rand.uniform(.058,1.15);v=u[:3600];sx=band(len(v),rand.uniform(1300,5600),490)*np.exp(-v*rand.uniform(68,180));spot(sx,t0+d,np.clip(p+rand.uniform(-.53,.53),-1,1),vol*rand.uniform(.027,.126)*(1-d*.46))
for ts,gain,p in [(5.9,.009,-.71),(10.1,.015,-.58),(14.4,.031,.32),(16.93,.054,.63),(19.76,.094,.262),(20.648,.063,-.35),(22.192,.104,-.55),(22.97,.078,.14),(23.592,.042,-.36)]:fireworks(ts,gain,p)
a*=np.expand_dims(ramp(t/.51)*ramp((24-t)/.85),1);a=np.tanh(2.22*a);print('Foley peak, rms',np.max(abs(a)),np.sqrt(np.mean(a**2)))
with wave.open('dusk.wav','wb') as w:
    w.setparams((2,2,R,N,'NONE','NONE'));w.writeframes((a*32767).astype('<i2').tobytes())
