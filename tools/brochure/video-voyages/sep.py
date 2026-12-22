import numpy as np,wave
from scipy.signal import stft,istft
from scipy.ndimage import uniform_filter1d
def rd(f):
    w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,w.getnchannels())/32768
A=rd('mov.wav');B=rd('mix.wav').mean(1);n=min(len(A),len(B));A=A[:n];B=B[:n]
N=2048;H=512;kw=dict(fs=48000,nperseg=N,noverlap=N-H)
_,_,Zb=stft(B,**kw);out=[]
for ch in range(2):
    _,_,Za=stft(A[:,ch],**kw);R=[]
    # filtre court : trame courante et voisines (retards)
    W=281
    num=uniform_filter1d((Za*np.conj(Zb)).real,W,axis=1)+1j*uniform_filter1d((Za*np.conj(Zb)).imag,W,axis=1)
    den=uniform_filter1d(abs(Zb)**2,W,axis=1)+1e-9
    M=Za-num/den*Zb
    if ch==0:
        g=np.abs(num/den);print('gain',[round(float(np.median(g[k,200:-200])),2) for k in (5,10,20,40,80,160,300)])
        coh=np.abs(num)**2/(den*uniform_filter1d(abs(Za)**2,W,axis=1)+1e-12);print('coh',[round(float(np.median(coh[k])),3) for k in (5,10,20,40,80,160,300)])
    _,x=istft(M,**kw);out.append(x[:n])
m=np.stack(out,1);np.save('/tmp/mus.npy',m.astype(np.float32))
w=wave.open('/home/claude/video2/mus_brut.wav','wb');w.setparams((2,2,48000,0,'NONE',''));w.writeframes((np.clip(m,-1,1)*32767).astype(np.int16).tobytes());w.close()
f=48000;q=lambda x:round(20*np.log10(np.sqrt((x**2).mean())+1e-6),1)
print('t mov voix musique');[print(i,q(A[i*f:(i+1)*f]),q(B[i*f:(i+1)*f]),q(m[i*f:(i+1)*f])) for i in range(0,76,3)]
# boucle ? autocorrélation de l'enveloppe
e=m.mean(1);k=1<<23;F=np.fft.rfft(e[16*f:],k);c=np.fft.irfft(abs(F)**2)[:f*40];c/=c[0]
p=np.argsort(-c[f:])[:4000]+f;s=[]
for x in p:
    if all(abs(x-y)>2400 for y in s): s.append(x)
print('repetitions',[(round(x/f,3),round(float(c[x]),2)) for x in s[:12]])
