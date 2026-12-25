"""68 块脑区取平均，四十二张图两两相关 + 10,000 次球面旋转检验 → pair.json、lab.npy
用法：python3 tools/ctx-pair.py ~/ctx     约十分钟。见 tools/README.md"""
import numpy as np,json,warnings; warnings.filterwarnings('ignore')
from nilearn import datasets,surface
from scipy.spatial import cKDTree
import sys,os
W=sys.argv[1] if len(sys.argv)>1 else os.path.expanduser('~/ctx')
os.chdir(W)
z=np.load('raw.npz'); J=json.load(open('dis.json')); DK=J['DK']; ap=z['ap']
fs=datasets.fetch_surf_fsaverage('fsaverage5'); crd=lambda n:np.asarray(surface.load_surf_mesh(fs[n]).coordinates)
pial=[crd('pial_left'),crd('pial_right')]; sph=[crd('sphere_left'),crd('sphere_right')]
names=['?','bankssts','caudalanteriorcingulate','caudalmiddlefrontal','corpuscallosum']+DK[3:]
lab=np.full(20484,-1)
for h in (0,1):
    for i,n in enumerate(names):
        if n in DK:
            m=np.zeros(20484,bool); m[h*10242:(h+1)*10242]=ap[h*10242:(h+1)*10242]==(i if h==0 else i+35); lab[m]=h*34+DK.index(n)
for n in ['pericalcarine','insula','entorhinal','precentral','frontalpole','transversetemporal','superiorparietal']:
    i=DK.index(n); print(n,[(lab==i+34*h).sum() for h in (0,1)],[pial[h][lab[h*10242:(h+1)*10242]==i+34*h].mean(0).round().tolist() for h in (0,1)])
keys=[k for k in z.files if k not in('ap','eco')]; R={}
for k in keys:
    v=z[k].reshape(-1).astype(float); R[k]=np.array([np.nanmean(v[lab==i]) for i in range(68)])
for k,d in J['d'].items(): R[k]=np.array([d['v'][h+r] for h in 'lr' for r in DK])
K=list(R); M=np.array([R[k] for k in K]); print(len(K),np.isnan(M).sum())
Zs=(M-M.mean(1,keepdims=True))/M.std(1,keepdims=True); C=Zs@Zs.T/68
# 旋转检验：把球面随机转一下，区域按转后最近的顶点重新认领
cen=[np.array([sph[h][lab[h*10242:(h+1)*10242]==i+34*h].mean(0) for i in range(34)]) for h in (0,1)]
cen=[c/np.linalg.norm(c,axis=1,keepdims=True) for c in cen]
rng=np.random.default_rng(1); S=10000; cnt=np.zeros_like(C); from scipy.optimize import linear_sum_assignment as LSA
for s in range(S):
    q,r=np.linalg.qr(rng.normal(size=(3,3))); q=q*np.sign(np.diag(r)); 
    if np.linalg.det(q)<0: q[:,0]*=-1
    fl=np.diag([-1,1,1]); q2=fl@q@fl; pm=np.empty(68,int)
    for h,Q in ((0,q),(1,q2)):
        a=cen[h]@Q.T; cost=-a@cen[h].T; i,j=LSA(cost); pm[h*34+i]=h*34+j
    cnt+=np.abs(Zs[:,pm]@Zs.T/68)>=np.abs(C)-1e-12
P=(cnt+1)/(S+1); P=np.maximum(P,P.T)
json.dump(dict(k=K,r=C.round(4).tolist(),p=P.round(5).tolist(),v=M.tolist()),open('pair.json','w')); np.save('lab.npy',lab)
iu=np.triu_indices(len(K),1); o=np.argsort(-np.abs(C[iu]))
for t in o[:14]: print(K[iu[0][t]],K[iu[1][t]],C[iu][t].round(2),P[iu][t].round(4))
dz=list(J['d']); 
for d in dz:
    i=K.index(d); q=sorted([(abs(C[i,j]),K[j],round(C[i,j],2),round(P[i,j],4)) for j in range(len(K)) if K[j] not in dz],reverse=True)[:4]; print(d,[x[1:] for x in q])
print('疾病两两',[(a,b,round(C[K.index(a),K.index(b)],2),round(P[K.index(a),K.index(b)],3)) for i,a in enumerate(dz) for b in dz[i+1:] if P[K.index(a),K.index(b)]<.02])
