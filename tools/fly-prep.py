"""FlyWire 连接矩阵 → CSR 二进制（c630/c783 的 .ptr .idx .w）与 ids*.npy
用法：python3 tools/fly-prep.py ~/fly     见 tools/README.md"""
import pandas as pd,numpy as np
import sys,os
SRC=sys.argv[1] if len(sys.argv)>1 else os.path.expanduser('~/fly')   # 放 shiu/ 和 fwann/ 的目录
S=SRC+'/shiu/'
os.chdir(SRC)
for tag,cf,kf in [('630','2023_03_23_connectivity_630_final.parquet','2023_03_23_completeness_630_final.csv'),('783','Connectivity_783.parquet','Completeness_783.csv')]:
    ids=pd.read_csv(S+kf,index_col=0).index.values; c=pd.read_parquet(S+cf)
    pre=c['Presynaptic_Index'].values; post=c['Postsynaptic_Index'].values; w=c['Excitatory x Connectivity'].values
    assert (ids[pre]==c['Presynaptic_ID'].values).all()
    o=np.lexsort((post,pre)); pre,post,w=pre[o],post[o],w[o]; N=len(ids)
    np.concatenate([[0],np.cumsum(np.bincount(pre,minlength=N))]).astype('i4').tofile(f'c{tag}.ptr'); post.astype('i4').tofile(f'c{tag}.idx'); w.astype('i4').tofile(f'c{tag}.w'); np.save(f'ids{tag}.npy',ids); print(tag,N,len(w))
