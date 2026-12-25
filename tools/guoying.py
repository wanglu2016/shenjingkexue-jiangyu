"""果蝇全脑：把 FlyWire 接线和标注打成网页能直接跑的包。
用法：python3 tools/guoying.py 工作目录    （见 tools/README.md，需先跑 prep.py 和 stims.py）
出 assets/d-guoying.js（细胞表，约 1 MB）和 assets/d-guoying-xian.js（接线，约 10 MB，网页按需载入）"""
import numpy as np,pandas as pd,json,zlib,base64,os,sys,csv
W=sys.argv[1]; H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MINW=3
a=pd.read_pickle(W+'/ann.pkl'); ids=np.load(W+'/ids783.npy'); N=len(ids)
ptr=np.fromfile(W+'/c783.ptr','i4'); idx=np.fromfile(W+'/c783.idx','i4'); w=np.fromfile(W+'/c783.w','i4')
pre=np.repeat(np.arange(N),np.diff(ptr)); m=np.abs(w)>=MINW; pre,post,ww=pre[m],idx[m],w[m]
sc=a.super_class.fillna('?').astype(str).values; cc=a.cell_class.fillna('').astype(str).values
ct=a.cell_type.fillna('').astype(str).values; side=a.side.fillna('?').astype(str).values
nt=a.top_nt.fillna('?').astype(str).values
P=a[['pos_x','pos_y','pos_z']].values.astype(float)*[4,4,40]/1000     # 微米
O=np.lexsort((P[:,2],P[:,0],P[:,1],ct,sc,side))                        # 同类相邻，压得最小
rk=np.empty(N,'i8'); rk[O]=np.arange(N)
p2,q2=rk[pre],rk[post]; o=np.lexsort((q2,p2)); p2,q2,s2=p2[o],q2[o],ww[o]
cnt=np.bincount(p2,minlength=N); row=np.r_[0,np.cumsum(cnt)]
d=np.diff(q2,prepend=0); first=np.r_[True,p2[1:]!=p2[:-1]]; d[first]=q2[first]
dd=np.where(first,d,d-1).astype('i8'); assert (dd>=0).all()
def varint(v):
    parts=[]; b=v.copy()
    while True:
        lo=(b&127).astype('u1'); b=b>>7; more=b>0; lo[more]|=128; parts.append((lo,more.copy()))
        if not more.any(): break
    A=np.stack([x[0] for x in parts]); keep=np.zeros(A.shape,bool); keep[0]=True
    for i in range(1,len(parts)): keep[i]=parts[i-1][1]
    return A.T[keep.T]
LV=254; MX=float(np.abs(s2).max())
qw=np.clip(np.round(np.log(np.abs(s2)/(MINW-.5))/np.log(MX/(MINW-.5))*(LV-1))+1,1,LV).astype('u1')
rec=np.round(np.exp((qw-1)/(LV-1)*np.log(MX/(MINW-.5)))*(MINW-.5)).astype('i4')
print('权重量化误差 中位 %.1f%% 最大 %.0f%%'%(np.median(np.abs(rec-np.abs(s2))/np.abs(s2))*100,np.max(np.abs(rec-np.abs(s2))/np.abs(s2))*100))
Z=lambda b:zlib.compress(np.ascontiguousarray(b).tobytes(),9)[2:-4]    # 裸 deflate，浏览器用 DecompressionStream 解
B=lambda b:base64.b64encode(Z(b)).decode()
pos=np.clip(np.round(np.nan_to_num(P[O],nan=-99)*4),-32768,32767).astype('<i2')
scs=sorted(set(sc)); ccs=sorted(set(cc)); nts=sorted(set(nt)); cts=sorted(set(ct))
cti={k:i for i,k in enumerate(cts)}
tab=dict(sc=[scs.index(x) for x in sc[O]],cc=[ccs.index(x) for x in cc[O]],nt=[nts.index(x) for x in nt[O]],
         ct=[cti[x] for x in ct[O]],sd=[{'left':0,'right':1,'center':2}.get(x,3) for x in side[O]])
# 刺激与读数
STIM=json.load(open(H+'/data/guoying-ciji.json',encoding='utf-8'))
for S in STIM:
    sel=np.zeros(N,bool)
    for rule in S['sel']:
        k,v=rule.split('=',1); col={'ct':ct,'cc':cc,'sub':a.cell_sub_class.fillna('').astype(str).values,'sc':sc}[k]
        mm=np.isin(col,v.split(',')) if not v.startswith('^') else np.array([x.startswith(tuple(v[1:].split(','))) for x in col])
        if 'side' in S: mm&= (side==S['side'])
        sel|=mm
    S['n']=int(sel.sum()); S['i']=[int(x) for x in np.flatnonzero(sel[O])]
    assert S['n']>0,S['k']
    print(S['k'],S['n'],'个')
CIKU={}
for l in open(H+'/data/guoying-ciku.txt',encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    g,k,n,*rest=l.rstrip('\n').split('|'); CIKU.setdefault(g,{})[k]=[n,rest[0] if rest else '']
js=dict(N=N,minw=MINW,E=int(len(s2)),mx=MX,lv=LV,
        rid=[str(x) for x in ids[O][:0]],
        pos=B(pos),row=B(np.diff(row).astype('<i4')),
        sc=scs,cc=ccs,nt=nts,ct=cts,t={k:B(np.array(v,'<i4') if k=='ct' else np.array(v,'u1')) for k,v in tab.items()},
        ciku=CIKU,stim=STIM)
open(H+'/assets/d-guoying.js','w',encoding='utf-8').write('window.GY='+json.dumps(js,ensure_ascii=False,separators=(',',':'))+';')
wire='window.GYW={d:"'+B(varint(dd))+'",w:"'+B(qw)+'",s:"'+B(np.packbits(s2<0))+'"};'
open(H+'/assets/d-guoying-xian.js','w',encoding='utf-8').write(wire)
print('细胞表 %.2f MB  接线 %.2f MB'%(os.path.getsize(H+'/assets/d-guoying.js')/1e6,len(wire)/1e6))
with open(H+'/data/guoying-leixing.csv','w',encoding='utf-8-sig',newline='') as f:
    o2=csv.writer(f); o2.writerow(['细胞类型','个数','大类','小类','主要递质','中文名','说明'])
    g=pd.DataFrame(dict(ct=ct,sc=sc,cc=cc,nt=nt)).groupby('ct').agg(n=('sc','size'),sc=('sc','first'),cc=('cc','first'),nt=('nt',lambda x:x.mode()[0]))
    for k,r in g.sort_values('n',ascending=False).iterrows():
        z=CIKU.get('ct',{}).get(k,['',''])
        o2.writerow([k or '(未命名)',r.n,CIKU.get('sc',{}).get(r.sc,[r.sc])[0],CIKU.get('cc',{}).get(r.cc,[r.cc])[0],CIKU.get('nt',{}).get(r.nt,[r.nt])[0],z[0],z[1]])
