"""皮层页的数据：曲面三种形状、30 张图层、13 张疾病图、两两相关与旋转检验 → assets/d-piceng.js, data/piceng-xiangguan.csv
用法：python3 tools/piceng.py 工作目录（内含 raw.npz、pair.json、lab.npy，见 tools/README.md）"""
import numpy as np,json,sys,os,base64,csv,warnings; warnings.filterwarnings('ignore')
from nilearn import datasets,surface
W=sys.argv[1]; H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
z=np.load(W+'/raw.npz'); P=json.load(open(W+'/pair.json')); lab=np.load(W+'/lab.npy')
import zlib
b64=lambda a:base64.b64encode(zlib.compress(np.ascontiguousarray(a).tobytes(),9)[2:-4]).decode()  # 裸 deflate，浏览器 DecompressionStream 解
fs=datasets.fetch_surf_fsaverage('fsaverage5'); m=lambda n:surface.load_surf_mesh(fs[n])
geo={}
for h,s in enumerate(('left','right')):
    p,i,f=m('pial_'+s),m('infl_'+s),m('flat_'+s)
    pc,ic,fc=[np.asarray(q.coordinates,float) for q in (p,i,f)]
    sul=np.asarray(surface.load_surf_data(fs['sulc_'+s]),float)
    ff=np.asarray(f.faces); inflat=np.zeros(10242,bool); inflat[np.unique(ff)]=True
    fc=fc[:,:2]-(fc[inflat][:,:2].max(0)+fc[inflat][:,:2].min(0))/2
    ic=ic-(ic.max(0)+ic.min(0))/2; pm=(pc.max(0)+pc.min(0))/2; pc=pc-pm
    print(s,'pial',np.ptp(pc,0).round(),'infl',np.ptp(ic,0).round(),'flat',np.ptp(fc[inflat],0).round(),'平面顶点',inflat.sum(),'面',len(p.faces),len(ff))
    q=lambda a,k:np.clip(np.round(a*k),-32767,32767).astype('<i2')
    geo[s[0]]=dict(p=b64(q(pc,100)),i=b64(q(ic,100)),f=b64(q(fc,100)),s=b64(np.clip((sul+1.5)/3*255,0,255).astype('u1')),pf=b64(np.asarray(p.faces).astype('<u2')),ff=b64(ff.astype('<u2')))
L=[]
for l in open(H+'/data/tuceng.txt',encoding='utf-8'):
    if l[0]=='#' or not l.strip(): continue
    k,n,g,lo,hi,d,src=l.rstrip('\n').split('|'); r=dict(k=k,n=n,g=g,lo=lo,hi=hi,d=d,s=src); i=P['k'].index(k)
    if g=='病':
        v=np.array(P['v'][i]); r['v']=[round(float(x),3) for x in v]
    else:
        v=z[k].reshape(-1).astype(float); bad=lab<0; v[bad]=np.nan; a,b=np.nanpercentile(v,[2,98]); 
        r['q']=b64(np.where(np.isnan(v),255,np.clip(np.nan_to_num((v-a)/(b-a))*254,0,254)).astype('u1')); r['lim']=[float(f'{a:.3g}'),float(f'{b:.3g}')]
    L.append(r)
ix=[P['k'].index(l['k']) for l in L]; R=np.array(P['r'])[np.ix_(ix,ix)]; Q=np.array(P['p'])[np.ix_(ix,ix)]; V=np.array(P['v'])[ix]
DZ={'bankssts':'颞上沟后段','caudalanteriorcingulate':'前扣带后部','caudalmiddlefrontal':'额中回后部','cuneus':'楔叶','entorhinal':'内嗅皮层','fusiform':'梭状回','inferiorparietal':'顶下小叶','inferiortemporal':'颞下回','isthmuscingulate':'扣带峡','lateraloccipital':'枕叶外侧','lateralorbitofrontal':'眶额外侧','lingual':'舌回','medialorbitofrontal':'眶额内侧','middletemporal':'颞中回','parahippocampal':'海马旁回','paracentral':'旁中央小叶','parsopercularis':'额下回岛盖部','parsorbitalis':'额下回眶部','parstriangularis':'额下回三角部','pericalcarine':'距状沟','postcentral':'中央后回','posteriorcingulate':'后扣带','precentral':'中央前回','precuneus':'楔前叶','rostralanteriorcingulate':'前扣带前部','rostralmiddlefrontal':'额中回前部','superiorfrontal':'额上回','superiorparietal':'顶上小叶','superiortemporal':'颞上回','supramarginal':'缘上回','frontalpole':'额极','temporalpole':'颞极','transversetemporal':'颞横回','insula':'岛叶'}
DK=json.load(open(W+'/dis.json'))['DK']
js=dict(geo=geo,lab=b64(np.where(lab<0,255,lab%34).astype('u1')),dk=[DZ[d] for d in DK],L=L,r=R.round(3).tolist(),p=Q.round(4).tolist(),z=((V-V.mean(1,keepdims=True))/V.std(1,keepdims=True)).round(3).tolist())
s='window.PC='+json.dumps(js,ensure_ascii=False,separators=(',',':'))+';'; open(H+'/assets/d-piceng.js','w',encoding='utf-8').write(s); print(len(L),'层',len(s)/1e6,'MB')
with open(H+'/data/piceng-xiangguan.csv','w',encoding='utf-8-sig',newline='') as f:
    o=csv.writer(f); o.writerow(['图甲','图乙','相关系数','旋转检验p'])
    for i in range(len(L)):
        for j in range(i+1,len(L)): o.writerow([L[i]['n'],L[j]['n'],round(R[i,j],3),round(Q[i,j],4)])
