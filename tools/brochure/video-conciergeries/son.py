import numpy as np,subprocess,wave
sr=48000;D=76.6;N=int(D*sr);rng=np.random.default_rng(3)
subprocess.run('ffmpeg -y -v error -i voix.wav -af "aselect=\'not(between(t,66.30,69.70))\',asetpts=N/SR/TB,loudnorm=I=-15:TP=-1.5:LRA=8,aresample=48000" -ac 1 v.wav',shell=True,check=True)
w=wave.open('v.wav');v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768;V=np.zeros(N);V[:min(N,len(v))]=v[:N]
M=np.zeros((N,2));bpm=112;b=60/bpm;t=lambda d:np.arange(int(d*sr))/sr
def add(x,a,g=1,pan=0):
    i=int(a*sr); 
    if i>=N:return
    x=x[:N-i];M[i:i+len(x),0]+=x*g*(1-pan*.6);M[i:i+len(x),1]+=x*g*(1+pan*.6)
hz=lambda n:440*2**((n-69)/12)
x=t(.32);kick=np.sin(2*np.pi*(45*x+75*.045*(1-np.exp(-x/.045))))*np.exp(-x/.11)
def hp(z):return np.diff(z,prepend=0)
x=t(.05);hat=hp(rng.normal(size=len(x)))*np.exp(-x/.012)
x=t(.22);clap=hp(rng.normal(size=len(x)))*np.exp(-x/.06)
def pluck(n,d=.5):
    x=t(d);f=hz(n);return sum(np.sin(2*np.pi*f*k*x)/k**1.5*np.exp(-x*(5+2.5*k)) for k in(1,2,3,4))*(1-np.exp(-x/.003))
def bass(n,d):
    x=t(d);f=hz(n);return (np.sin(2*np.pi*f*x)+.35*np.sin(4*np.pi*f*x))*np.minimum(1,x/.008)*np.exp(-x/.35)
def pad(ns,d):
    x=t(d);e=np.minimum(1,x/.3)*np.minimum(1,(d-x)/.3);return sum(np.sin(2*np.pi*hz(n)*x+.4*np.sin(2*np.pi*.7*x+n))+.3*np.sin(2*np.pi*hz(n)*2.003*x) for n in ns)*e
CH=[(45,[57,60,64,67]),(41,[57,60,65,69]),(48,[55,60,64,67]),(43,[55,59,62,67])];bar=4*b
for i in range(int(D/bar)+1):
    a=i*bar;r,c=CH[i%4];calm=3.5<a<12.6;fin=a>74
    add(pad(c,bar+.2),a,.035)
    for k in range(8):
        n=c[[0,2,1,3,2,1,3,2][k]]+12
        add(pluck(n),a+k*b/2,.05 if calm else .085,.6 if k%2 else -.6)
    if fin:continue
    for k in range(4):
        if not calm: add(kick,a+k*b,.5); add(hat,a+(k+.5)*b,.10,.3)
        if k%2 and not calm: add(clap,a+k*b,.11)
        add(bass(r,b*.7),a+k*b+(b/2 if not calm else 0),.22)
def whoosh(d=.45):
    x=t(d);z=np.convolve(rng.normal(size=len(x)),np.ones(14)/14,'same');return z*np.sin(np.pi*x/d)**2
for a in [3.55,10.45,12.7,14.7,19.05,23.3,29.2,30.8,37.6,53.45,57.65,62.1,66.45,67.55,68.57,70.05]: add(whoosh(),a-.12,.5)
def ding(n):
    x=t(.5);return np.sin(2*np.pi*hz(n)*x)*np.exp(-x/.12)
for a,n in [(8.4,55),(25.9,84),(26.45,86),(27.2,88),(27.9,91),(29.66,76),(29.82,79),(29.98,81),(30.14,84),(36.3,88),(42.4,88),(46.65,79),(47.9,88),(60.1,84),(65,84),(70.25,76)]: add(ding(n),a,.12)
e=np.abs(V);k=int(.12*sr);env=np.convolve(e,np.ones(k)/k,'same');duck=1-.5*np.clip(env/.05,0,1)
M*=duck[:,None];tt=np.arange(N)/sr;M*=(np.minimum(1,tt/.25)*np.clip((D-tt)/1.6,0,1))[:,None]
Y=M*.62+V[:,None]*1.0;Y=np.tanh(Y*1.02)*.93
o=wave.open('mix.wav','wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(sr);o.writeframes((np.clip(Y,-1,1)*32767).astype('<i2').tobytes())
sp=env>.03;f=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9);print('voix',f(V[sp]),'musique dessous',f((M[sp]*.62).mean(1)),'fin voix',np.nonzero(sp)[0][-1]/sr)
