"""把 PET 体积和 fsLR 皮层图重采样到 fsaverage5 → raw.npz
用法：python3 tools/ctx-build.py ~/ctx     见 tools/README.md"""
import os
import numpy as np,nibabel as nib,glob,pandas as pd,warnings,json,sys; warnings.filterwarnings('ignore')
from nilearn import datasets,surface
from scipy.spatial import cKDTree
import sys
X=(sys.argv[1] if len(sys.argv)>1 else os.path.expanduser('~/ctx'))+'/'
os.chdir(X); fs=datasets.fetch_surf_fsaverage('fsaverage5'); print([k for k in fs.keys()])
M={k:[surface.load_surf_mesh(fs[f'{k}_{h}']) for h in ('left','right')] for k in ('pial','white','infl','sphere','flat')}
def crd(m): return np.asarray(m.coordinates if hasattr(m,'coordinates') else m[0])
def fac(m): return np.asarray(m.faces if hasattr(m,'faces') else m[1])
lay={}
# --- fsLR 32k → fsaverage5
S=X+'sa/FSLRVertex/'
sph=[nib.load(S+f'fs_LR-deformed_to-fsaverage.{h}.sphere.32k_fs_LR.surf.gii').darrays[0].data for h in 'LR']
nn=[cKDTree(sph[h]/np.linalg.norm(sph[h],axis=1,keepdims=True)*100).query(crd(M['sphere'][h])/np.linalg.norm(crd(M['sphere'][h]),axis=1,keepdims=True)*100,k=6) for h in (0,1)]
B=pd.read_csv(S+'brainmaps_fslr.csv'); print(list(B.columns),B.shape)
def rs(full):
    out=[]
    for h in (0,1):
        v=full[h*32492:(h+1)*32492]; q=v[nn[h][1]]; w=1/(nn[h][0]+.05); w=np.where(np.isnan(q),0,w); s=w.sum(1); out.append(np.where(s>0,(np.nan_to_num(q)*w).sum(1)/np.where(s>0,s,1),np.nan))
    return out
MED=np.r_[pd.read_csv(S+'medialwall.mask.leftcortex.csv',header=None).iloc[:,-1].values,pd.read_csv(S+'medialwall.mask.rightcortex.csv',header=None).iloc[:,-1].values].astype(str); CTX=(MED=='True') if (MED=='True').sum()==59412 else (MED!='True'); print('medial',MED.shape,CTX.sum()); assert CTX.sum()==59412
COL=json.load(open('cols.json')) if __import__('os').path.exists('cols.json') else {}
for k,c in COL.items():
    v=np.full(64984,np.nan); v[CTX]=B[c].values.astype(float); lay[k]=rs(v); print(k,[np.isnan(x).sum() for x in lay[k]],[np.nanpercentile(np.concatenate(lay[k]),p).round(3) for p in (0,2,50,98,100)])
sav=np.concatenate([nib.load(S+f'SensorimotorAssociation_Axis_{h}.fslr32k.func.gii').darrays[0].data for h in ('LH','RH')]).astype(float); sav[~CTX]=np.nan; lay['sa']=rs(sav)
# --- PET
P=X+'hansen/data/PET_nifti_images/'
rec=dict(ht1a='5HT1a_cumi*',ht1b='5HT1b_p943*',ht2a='5HT2a_cimbi*',ht4='5HT4_sb20*',ht6='5HT6_gsk*',sert='5HTT_dasb_hc100*',a4b2='A4B2_flub*',cb1='CB1_omar*',d1='D1_SCH*',d2='D2_flb457*',dat='DAT_fpcit*',gaba='GABAa-bz*',h3='H3_cban*',m1='M1_lsn*',mglu5='mGluR5_abp*',mor='MU_carfentanil_hc204*',net='NAT_MRB_hc77*',nmda='NMDA_ge179*',vacht='VAChT_feobv*')
import re
for k,g in rec.items():
    fl=sorted(glob.glob(P+g)); acc=[0,0]; tot=0
    for f in fl:
        n=int(re.search(r'hc(\d+)',f)[1]); im=nib.load(f); d=np.nan_to_num(im.get_fdata().squeeze()); im=nib.Nifti1Image(d.astype('f4'),im.affine)
        v=[surface.vol_to_surf(im,fs[f'pial_{h}'],inner_mesh=fs[f'white_{h}'],interpolation='linear') for h in ('left','right')]
        z=np.concatenate(v); sc=np.nanstd(z); mu=np.nanmean(z); acc=[acc[i]+n*(v[i]-mu)/sc for i in (0,1)]; tot+=n
    lay[k]=[a/tot for a in acc]; print(k,len(fl),tot,np.isnan(np.concatenate(lay[k])).sum())
# --- ENIGMA
E=X+'enigma/enigmatoolbox/datasets/'
ap=pd.read_csv(E+'parcellations/aparc_fsa5.csv',header=None).values.ravel().astype(int); eco=pd.read_csv(E+'parcellations/economo_koskinas_fsa5.csv',header=None).values.ravel().astype(int); print('aparc',ap.shape,np.unique(ap)[:6],np.unique(ap).size,'eco',np.unique(eco).size)
np.savez('raw.npz',ap=ap,eco=eco,**{k:np.array(v) for k,v in lay.items()})
