"""Voix de Sandra + la musique de la vidéo conciergeries (boucle extraite : sep.py puis boucle.py). Musique douce puis pleine à DEP s (« reprendre votre liberté »)."""
import numpy as np,wave,subprocess
f=48000;D=76;DEP=18.90;n=D*f
subprocess.run('ffmpeg -y -v error -i /mnt/user-data/uploads/66789d6c-voix_Vous_organisez_des_excursions.wav -af loudnorm=I=-15:TP=-1.5:LRA=8,aresample=48000 -ac 1 v.wav',shell=True,check=True)
w=wave.open('v.wav');v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768;v=np.pad(v,(0,max(0,n-len(v))))[:n]
T=np.load('/tmp/T.npy');P=len(T);T=np.roll(T,(17*f+int(DEP*f)-2*P)%P,0);mu=np.tile(T,(n//P+2,1))[:n]
t=np.arange(n)/f;s=DEP
g=np.interp(t,[0,.3,s-1.2,s-.02,s,D-1.6,D-.05],[0,.17,.17,.34,1,1,0])
x=.76*v[:,None]+mu*g[:,None]
q=lambda a:round(20*np.log10(np.sqrt((a**2).mean())+1e-9),1);print('voix',q(.76*v[20*f:60*f]),'musique',q((mu*g[:,None])[20*f:60*f]),'debut',q((mu*g[:,None])[2*f:14*f]),'pic',abs(x).max())
o=wave.open('mx.wav','wb');o.setparams((2,2,f,0,'NONE',''));o.writeframes((np.clip(x*.7,-1,1)*32767).astype('<i2').tobytes());o.close()
o=wave.open('mu.wav','wb');o.setparams((2,2,f,0,'NONE',''));o.writeframes((np.clip(T,-1,1)*32767).astype('<i2').tobytes());o.close()
subprocess.run('ffmpeg -y -v error -i mx.wav -af loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000 -t 76 mix.wav',shell=True,check=True)
