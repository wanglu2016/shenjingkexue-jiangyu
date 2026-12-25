"""读 data/faxian/*.txt，排版成“时间×空间”的疆域图 → assets/d-jiangyu.js, data/faxian.csv"""
import os,glob,json,csv,math
import numpy as np
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fam=[];C=[]
for f in sorted(glob.glob(H+'/data/faxian/*.txt')):
    if '00-' in f: continue
    for ln,l in enumerate(open(f,encoding='utf-8')):
        l=l.rstrip('\n')
        if not l.strip(): continue
        if l[0]=='#':
            n,en,say,shape=l[1:].split('|'); fam.append(dict(n=n,en=en,say=say,sh=shape)); continue
        p=l.split('|'); assert len(p)==9,(f,ln,len(p),l[:40])
        n,en,who,y,t,x,w,fr,d=p
        C.append(dict(n=n,en=en,who=who,y=int(y),t=float(t),x=float(x),w=int(w),fr=[q for q in fr.split(';') if q],d=d,k=len(fam)-1))
nm={c['n'] for c in C}; assert len(nm)==len(C),[c['n'] for c in C if sum(q['n']==c['n'] for q in C)>1]
for c in C:
    for q in c['fr']: assert q in nm,(c['n'],q)
    assert 1500<=c['y']<=2026 and -10<c['t']<12 and -10<c['x']<2,c
# 轴：时间与空间都是对数，压缩两端
def tx(v): return v if v<9.5 else 9.5+(v-9.5)*.35
def sx(v): return v
X=np.array([tx(c['t']) for c in C]); Y=np.array([-sx(c['x']) for c in C])
SX,SY=124.,150.
P=np.c_[(X+4.2)*SX,(Y-0.6)*SY]
rng=np.random.default_rng(3); N=len(C); w=np.array([c['w'] for c in C],float); r=11+2.9*w
P=P+rng.normal(0,6,(N,2)); P0=P.copy()
for it in range(14000):
    d=P[:,None]-P[None]; q=np.hypot(d[...,0],d[...,1])+np.eye(N)*1e9
    R=r[:,None]+r[None]+5; ov=np.clip(R-q,0,None)
    F=(d/q[...,None]*ov[...,None]*.35).sum(1)
    F+=(P0-P)*0.012                      # 别离真值太远
    P+=np.clip(F,-7,7)*(1 if it<12000 else .3)
print('最近间距',(q-R).min().round(2),'偏离真值 中位 %.1f 最大 %.1f'%(np.median(np.hypot(*(P-P0).T)),np.hypot(*(P-P0).T).max()))
lo=P.min(0)-[90,90]; P-=lo; WW,HH=[int(v) for v in P.max(0)+[120,110]]
for i,c in enumerate(C): c['x2'],c['y2']=round(float(P[i,0]),1),round(float(P[i,1]),1)
for j,fa in enumerate(fam):
    m=[c for c in C if c['k']==j]; fa['c']=len(m)
    fa['x'],fa['y']=[round(sum(c[k] for c in m)/len(m),1) for k in ('x2','y2')]
byn={c['n']:i for i,c in enumerate(C)}
ed=[[byn[q],i] for i,c in enumerate(C) for q in c['fr']]
for a,b in ed: assert C[a]['y']<=C[b]['y']+6,(C[a]['n'],C[b]['n'])
# 底图：发现的密度场，画成“已住人的地方”
gw,gh=int(WW/14)+1,int(HH/14)+1
G=np.zeros((gh,gw))
for i,c in enumerate(C):
    cx,cy=P[i,0]/14,P[i,1]/14; rr=4.6+0.9*w[i]
    x0,x1=max(0,int(cx-rr*3)),min(gw,int(cx+rr*3)+1); y0,y1=max(0,int(cy-rr*3)),min(gh,int(cy+rr*3)+1)
    yy,xx=np.mgrid[y0:y1,x0:x1]
    G[y0:y1,x0:x1]+=(0.6+0.35*w[i])*np.exp(-(((xx-cx)**2+(yy-cy)**2)/(2*rr*rr)))
G=(np.clip(G/np.percentile(G,99.7),0,1)**0.75*255).astype('u1')
import base64,zlib
dens=base64.b64encode(zlib.compress(G.tobytes(),9)[2:-4]).decode()
# 等高线：移动方块法，画成海岸线
Gf=np.pad(G.astype(float)/255.,3)  # 四周补零，等高线必然闭合
LV=[0.045,0.10,0.19,0.32,0.48,0.66,0.84]
def contour(F,lv):
    h,w=F.shape; segs={}
    def ip(a,b,va,vb):
        tt=(lv-va)/(vb-va+1e-12); return (a[0]+(b[0]-a[0])*tt, a[1]+(b[1]-a[1])*tt)
    for y in range(h-1):
        for x in range(w-1):
            v=[F[y,x],F[y,x+1],F[y+1,x+1],F[y+1,x]]
            k=(v[0]>lv)|((v[1]>lv)<<1)|((v[2]>lv)<<2)|((v[3]>lv)<<3)
            if k==0 or k==15: continue
            p=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
            ed={0:lambda:ip(p[0],p[1],v[0],v[1]),1:lambda:ip(p[1],p[2],v[1],v[2]),
                2:lambda:ip(p[3],p[2],v[3],v[2]),3:lambda:ip(p[0],p[3],v[0],v[3])}
            T={1:[(3,0)],2:[(0,1)],3:[(3,1)],4:[(1,2)],5:[(3,2),(0,1)],6:[(0,2)],7:[(3,2)],
               8:[(2,3)],9:[(2,0)],10:[(0,3),(2,1)],11:[(2,1)],12:[(1,3)],13:[(1,0)],14:[(0,3)]}
            for a,b in T[k]:
                pa,pb=ed[a](),ed[b]()
                ka=(round(pa[0],3),round(pa[1],3)); kb=(round(pb[0],3),round(pb[1],3))
                segs.setdefault(ka,[]).append(kb)
    # 串成折线
    out=[]; used=set()
    keys=list(segs)
    for k0 in keys:
        for nb in segs.get(k0,[]):
            if (k0,nb) in used: continue
            path=[k0,nb]; used.add((k0,nb)); cur=nb
            while True:
                nxt=None
                for m in segs.get(cur,[]):
                    if (cur,m) not in used: nxt=m; break
                if nxt is None: break
                used.add((cur,nxt)); path.append(nxt); cur=nxt
                if cur==k0: break
            if len(path)>6 and path[0]==path[-1]: out.append(path)
    return out
CONT=[]
for lv in LV:
    cs=contour(Gf,lv); tot=0
    pl=[]
    for p in cs:
        q=[p[0]]
        for pt in p[1:]:
            if abs(pt[0]-q[-1][0])+abs(pt[1]-q[-1][1])>0.55: q.append(pt)
        if len(q)>5: pl.append([round((c-3)*14,1) for xy in q for c in xy]); tot+=len(q)
    CONT.append(pl); print('  等高',lv,len(pl),'条',tot,'点')
print('底图',gw,'x',gh,len(dens)/1e3,'KB 等高线',sum(len(x) for x in CONT))
js=dict(W=WW,H=HH,gw=gw,gh=gh,dens=dens,cont=CONT,lv=LV,x0=round(float(lo[0]/SX-4.2),4),y0=round(float(lo[1]/SY+0.6),4),sx=SX,sy=SY,fam=fam,
        c=[[c['n'],c['en'],c['who'],c['y'],c['t'],c['x'],c['w'],c['k'],c['x2'],c['y2'],c['d']] for c in C],e=ed)
open(H+'/assets/d-jiangyu.js','w',encoding='utf-8').write('window.JY='+json.dumps(js,ensure_ascii=False,separators=(',',':'))+';')
with open(H+'/data/faxian.csv','w',encoding='utf-8-sig',newline='') as f:
    o=csv.writer(f); o.writerow(['族','名','英文名','人','年份','时间量级(log10秒)','空间量级(log10米)','分量','从谁来','说明'])
    for c in C: o.writerow([fam[c['k']]['n'],c['n'],c['en'],c['who'],c['y'],c['t'],c['x'],c['w'],'；'.join(c['fr']),c['d']])
from collections import Counter
print(N,'个发现',len(ed),'条来路',len(fam),'族',WW,HH); print(Counter(fam[c['k']]['n'] for c in C))
print('年份',min(c['y'] for c in C),max(c['y'] for c in C),'无来路',sum(1 for c in C if not c['fr']))
