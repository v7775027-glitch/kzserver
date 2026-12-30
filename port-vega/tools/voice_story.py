import re,os,sys,subprocess,wave,numpy as np
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from say import *
G='/home/user/kzserver/port-vega/game/';OUT=G+'models/st/';os.makedirs(OUT,exist_ok=True)
V={'jk':('denis',1.03,.93),'gr':('dmitri',.9,1.03),'px':('denis',1.16,.95),'vr':('irina',1.05,1.0),'or':('irina',.9,.98),'wt':('irina',1.14,.93),'sc':('dmitri',.83,1.14),'ar':('dmitri',.93,1.1),'cr':('denis',.93,.95),'ms':('denis',.98,.96),'dr':('dmitri',1.1,.92),'mem':('dmitri',1.0,.97),'mef':('irina',.97,.95)}
def key(w,t):
    h=2166136261
    for c in w+'|'+t: h=((h^ord(c))*16777619)&0xffffffff
    s='';d='0123456789abcdefghijklmnopqrstuvwxyz'
    while h: h,r=divmod(h,36);s=d[r]+s
    return s
L=[]
for f in sys.argv[1:]:
    for w,t in re.findall(r"\['(jk|gr|px|vr|or|wt|sc|ar|cr|ms|dr|me)', '([^'\\]+)'",open(G+f).read()): L+= [('mem',t),('mef',t)] if w=='me' else [(w,t)]
L=list(dict.fromkeys(L));M={v:mk(v) for v in {x[0] for x in V.values()}}
keep={key(w,t)+'.mp3' for w,t in L};n=[0,0]
def enc(a):
    p,w=a;vv=V[w];fx=f"rubberband=pitch={vv[1]}:formant=shifted,highpass=f=70,"+("aecho=.8:.6:45|90:0.25|0.15," if w=='ar' else '')+"loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.05"
    subprocess.run(['ffmpeg','-y','-v','error','-i',p+'.wav','-af',fx,'-ar','24000','-ac','1','-b:a','40k',p],check=True);os.remove(p+'.wav')
J=[]
for w,t in L:
    p=OUT+key(w,t)+'.mp3'
    if os.path.exists(p): continue
    x,r=gen(M[V[w][0]],t,V[w][2]);n[0]+=len(x)/r
    with wave.open(p+'.wav','wb') as o: o.setnchannels(1);o.setsampwidth(2);o.setframerate(r);o.writeframes((np.clip(x,-1,1)*32000).astype('<i2').tobytes())
    J.append((p,w))
with ThreadPoolExecutor(4) as e: list(e.map(enc,J))
for f in os.listdir(OUT):
    if f not in keep: os.remove(OUT+f)
print('реплик',len(L),'новых',len(J),'минут',round(n[0]/60,1))
