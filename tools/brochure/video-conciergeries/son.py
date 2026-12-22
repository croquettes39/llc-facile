# Voix seule : Sandra ne veut ni musique ni effets (22 déc. 2026). Phrase du prix (66,3 à 69,7 s) coupée.
import subprocess
subprocess.run('ffmpeg -y -v error -i voix.wav -af "aselect=\'not(between(t,66.30,69.70))\',asetpts=N/SR/TB,loudnorm=I=-15:TP=-1.5:LRA=8,aresample=48000,apad=whole_dur=76.6" -t 76.6 -ac 2 mix.wav',shell=True,check=True)
