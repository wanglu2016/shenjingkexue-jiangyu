"""从数据里算出来的几件事 → assets/d-shu.js
用法：python3 tools/shu.py 果蝇工作目录 皮层工作目录   （见 tools/README.md）"""
import numpy as np,json,sys,os,csv
from collections import deque
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FLY=sys.argv[1]; CTX=sys.argv[2]
import pandas as pd
out={}

# ── 一、四百个发现的重心，按年代走
import glob
C=[]
for f in sorted(glob.glob(H+'/data/faxian/*.txt')):
    if '00-' in f: continue
    for l in open(f,encoding='utf-8'):
        if l.startswith('#') or not l.strip(): continue
        p=l.rstrip('\n').split('|'); C.append(dict(y=int(p[3]),t=float(p[4]),x=float(p[5]),w=int(p[6])))
dec=[]
for d0 in range(1790,2030,10):
    m=[c for c in C if d0-10<=c['y']<d0+20]          # 三十年的窗，每十年挪一次
    cur=[c for c in C if d0<=c['y']<d0+10]
    if len(m)<4: continue
    ww=np.array([c['w'] for c in m],float); xs=np.array([c['x'] for c in m],float)
    dec.append(dict(d=d0,n=len(cur),
      x=round(float(np.average(xs,weights=ww)),3),
      q1=round(float(np.percentile(xs,25)),3), q3=round(float(np.percentile(xs,75)),3),
      t=round(float(np.average([min(c['t'],9.6) for c in m],weights=ww)),3)))
out['zhongxin']=dec
out['nianfen']=[[d0,sum(1 for c in C if d0<=c['y']<d0+10)] for d0 in range(1600,2030,10)]

# ── 二、果蝇脑：从感觉到运动要几步
a=pd.read_pickle(FLY+'/ann.pkl'); N=len(a)
ptr=np.fromfile(FLY+'/c783.ptr','i4'); idx=np.fromfile(FLY+'/c783.idx','i4'); w=np.fromfile(FLY+'/c783.w','i4')
keep=np.abs(w)>=3
pre=np.repeat(np.arange(N),np.diff(ptr))
pre,post,ww2=pre[keep],idx[keep],w[keep]
o=np.lexsort((post,pre)); pre,post,ww2=pre[o],post[o],ww2[o]
P=np.r_[0,np.cumsum(np.bincount(pre,minlength=N))].astype(np.int64)
sc=a.super_class.fillna('').astype(str).values
mot=np.flatnonzero(sc=='motor'); sens=np.flatnonzero(np.isin(sc,['sensory','sensory_ascending']))
# 反向 BFS：从所有运动神经元出发，沿反向边，得到每个细胞到运动神经元的最短步数
rev_ptr=np.r_[0,np.cumsum(np.bincount(post,minlength=N))].astype(np.int64)
ro=np.argsort(post,kind='stable'); rev_idx=pre[ro]
dist=np.full(N,-1,np.int32); q=deque()
for m in mot: dist[m]=0; q.append(m)
while q:
    u=q.popleft(); d=dist[u]+1
    for k in range(rev_ptr[u],rev_ptr[u+1]):
        v=rev_idx[k]
        if dist[v]<0: dist[v]=d; q.append(v)
ds=dist[sens]; ds=ds[ds>=0]
out['bushu']=dict(hist=[[int(k),int((ds==k).sum())] for k in range(1,int(ds.max())+1)],
                  n=int(len(ds)), unreach=int((dist[sens]<0).sum()),
                  med=float(np.median(ds)), mean=round(float(ds.mean()),2),
                  all_hist=[[int(k),int((dist==k).sum())] for k in range(0,int(dist.max())+1)],
                  n_unreach=int((dist<0).sum()))
# 眼睛（视觉感觉神经元）单独算
vis=np.flatnonzero((a.cell_class.fillna('').astype(str).values=='visual'))
dv=dist[vis]; dv=dv[dv>=0]
out['bushu']['vis']=dict(n=int(len(dv)),med=float(np.median(dv)),mean=round(float(dv.mean()),2))
# ── 三、度分布与枢纽
indeg=np.bincount(post,minlength=N); outdeg=np.bincount(pre,minlength=N)
ct=a.cell_type.fillna('').astype(str).values
top=np.argsort(-(indeg+outdeg))[:12]
out['du']=dict(
  hist=[[int(b),int(c)] for b,c in zip(*np.histogram(indeg+outdeg,bins=np.r_[0,2**np.arange(0,13)])[::-1])][:14],
  bins=[int(x) for x in np.r_[0,2**np.arange(0,13)]],
  cnt=[int(x) for x in np.histogram(indeg+outdeg,bins=np.r_[0,2**np.arange(0,13)])[0]],
  mean_in=round(float(indeg.mean()),1), max_in=int(indeg.max()), max_out=int(outdeg.max()),
  top=[[ct[i] or '未命名', int(indeg[i]), int(outdeg[i]), sc[i]] for i in top])
# ── 四、兴奋与抑制
nt=a.top_nt.fillna('?').astype(str).values
syn={}
for k in ['acetylcholine','glutamate','gaba','dopamine','serotonin','octopamine','?']:
    m=nt[pre]==k; syn[k]=[int(m.sum()),int(np.abs(ww2[m]).sum()),int((nt==k).sum())]
out['dizhi']=syn
out['yizhi']=round(float(np.abs(ww2[ww2<0]).sum()/np.abs(ww2).sum()),4)
# ── 五、皮层：那条长轴占多少
P2=json.load(open(CTX+'/pair.json'))
import re
keys=[]
for l in open(H+'/data/tuceng.txt',encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    keys.append(l.split('|')[0])
ix=[P2['k'].index(k) for k in keys]
V=np.array(P2['v'])[ix]; Z=(V-V.mean(1,keepdims=True))/V.std(1,keepdims=True)
u,s,vt=np.linalg.svd(Z-Z.mean(0),full_matrices=False)
ev=s**2/ (s**2).sum()
sa=keys.index('sa'); 
pc1=vt[0]*np.sign(np.corrcoef(vt[0],Z[sa])[0,1])
out['piceng']=dict(ev=[round(float(x),4) for x in ev[:8]],
  pc1_sa=round(float(np.corrcoef(pc1,Z[sa])[0,1]),3),
  load=sorted([[keys[i],round(float(np.corrcoef(Z[i],pc1)[0,1]),3)] for i in range(len(keys))],key=lambda z:-abs(z[1]))[:10],
  n=len(keys))
R=np.array(P2['r'])[np.ix_(ix,ix)]; Pv=np.array(P2['p'])[np.ix_(ix,ix)]
iu=np.triu_indices(len(keys),1)
out['piceng']['pairs']=dict(n=int(len(iu[0])), big=int((np.abs(R[iu])>0.5).sum()),
  sig=int((Pv[iu]<0.05).sum()), sig_big=int(((np.abs(R[iu])>0.5)&(Pv[iu]<0.05)).sum()),
  naive=int((np.abs(R[iu])>0.5).sum()))
# 不做旋转检验会怎样：用普通的 Pearson p
from scipy import stats
tt=R[iu]*np.sqrt(66/(1-R[iu]**2+1e-12)); pnaive=2*stats.t.sf(np.abs(tt),66)
out['piceng']['pairs']['naive_sig']=int((pnaive<0.05).sum())
open(H+'/assets/d-shu.js','w',encoding='utf-8').write('window.SHU='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';')
print(json.dumps({k:(v if not isinstance(v,dict) else {kk:(vv if not isinstance(vv,list) else str(vv)[:150]) for kk,vv in v.items()}) for k,v in out.items() if k!='zhongxin'},ensure_ascii=False,indent=1)[:3000])
print('重心',dec[:3],'...',dec[-3:])
