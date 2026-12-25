"""FlyWire 标注表 → ann.pkl（按连接矩阵的顺序重排），并写出几个刺激集合
用法：python3 tools/fly-ann.py ~/fly     见 tools/README.md"""
import pandas as pd,numpy as np,json,sys,os
SRC=sys.argv[1] if len(sys.argv)>1 else os.path.expanduser('~/fly')
os.chdir(SRC)
ids=np.load('ids783.npy'); ix={k:i for i,k in enumerate(ids)}
a=pd.read_csv(SRC+'/fwann/supplemental_files/Supplemental_file1_neuron_annotations.tsv',sep='\t',low_memory=False)
a=a[a.root_id.isin(ix)].copy(); a['i']=a.root_id.map(ix); a=a.set_index('i').sort_index().reindex(range(len(ids))); a.to_pickle('ann.pkl')
if __name__=='__main__':
    for x in (720575940660219265,720575940618238523):
        print('MN9?',x in ix, a.loc[ix[x],['cell_type','side','super_class','synonyms']].to_dict() if x in ix else '')
    print(a[a.cell_type=='DNg62'][['side','synonyms']]); print(a[a.synonyms.notna()].synonyms.head(5).tolist())
    ct=a.cell_type.astype(str); sub=a.cell_sub_class.astype(str)
    S={'sugar':sub.isin(['sugar','sugar/low_salt'])&(a.cell_class=='gustatory'),'bitter':(sub=='bitter'),'water':sub=='water','jo_groom':ct.str.match(r'JO-(C|E|F)'),'loom':ct.isin(['LC4','LPLC2']),'loomR':ct.isin(['LC4','LPLC2'])&(a.side=='right'),'vinegar':ct=='ORN_DM1','geosmin':ct=='ORN_DA2','cva':ct=='ORN_DA1','song':ct.str.match(r'JO-(A|B)'),'flowR':ct.isin(['T4a','T5a'])&(a.side=='right'),'eye':ct=='BM_InOm','cold':ct.str.match('TRN_VP3')}
    for k,m in S.items(): open(f's_{k}.txt','w').write('\n'.join(map(str,a.index[m]))); print(k,m.sum(),a[m].side.value_counts().to_dict())
