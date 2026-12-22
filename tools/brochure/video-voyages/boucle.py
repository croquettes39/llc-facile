import numpy as np,wave
m=np.load('/tmp/mus.npy');f=48000;n=len(m)
e=m.mean(1)
# période exacte
s=e[17*f:75*f];k=1<<23;c=np.fft.irfft(abs(np.fft.rfft(s,k))**2);a=int(33.391*f);P4=a-300+int(np.argmax(c[a-300:a+300]));P=P4/4;print('periode',P/f)
S=17*f
seg=[m[int(round(S+i*P)):int(round(S+i*P))+int(P)] for i in range(-2,8) if int(round(S+i*P))>=0 and int(round(S+i*P))+int(P)<=n]
X=np.stack(seg);print(X.shape)
T=np.median(X[2:],0)
cc=lambda a,b:round(float((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum())),2)
for i,x in enumerate(X): print(i-2,cc(x,T),'gain',round(float((x*T).sum()/(T*T).sum()),2))
odd=np.median(X[2::2],0);ev=np.median(X[3::2],0);print('pair/impair',cc(odd,ev))
# intro
for i in range(0,17): 
    a=i*f;j=int((a-S)%P);t=np.concatenate([T,T])[j:j+f];print(i,cc(m[a:a+f],t),end=' ')
np.save('/tmp/T.npy',T)
