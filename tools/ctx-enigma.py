"""解析 ENIGMA 各工作组的皮层厚度效应量表 → dis.json
用法：python3 tools/ctx-enigma.py ~/ctx     见 tools/README.md"""
import pandas as pd,numpy as np,json
import sys,os
W=sys.argv[1] if len(sys.argv)>1 else os.path.expanduser('~/ctx')
os.chdir(W)
E=W+'/enigma/enigmatoolbox/datasets/summary_statistics/'
F=dict(scz='scz_case-controls_CortThick',bd='bd_case-controls_CortThick_adult',mdd='mddadult_case-controls_CortThick',ocd='ocdadults_case-controls_CortThick',adhd='adhdallages_case-controls_CortThick',asd='asd_meta-analysis_case-controls_CortThick',epi='allepi_case-controls_CortThick',tle='tlemtsl_case-controls_CortThick',pd='parkinsons_case-controls_CortThick_PDvsCN',q22='22q_case-controls_CortThick',an='anorexia_acAN-controls_CortThick',aspd='Antisocial_case-controls_CortThick',old='lifespan_CortThick_age_vs_thickness_all60-90years')
DK='bankssts caudalanteriorcingulate caudalmiddlefrontal cuneus entorhinal fusiform inferiorparietal inferiortemporal isthmuscingulate lateraloccipital lateralorbitofrontal lingual medialorbitofrontal middletemporal parahippocampal paracentral parsopercularis parsorbitalis parstriangularis pericalcarine postcentral posteriorcingulate precentral precuneus rostralanteriorcingulate rostralmiddlefrontal superiorfrontal superiorparietal superiortemporal supramarginal frontalpole temporalpole transversetemporal insula'.split()
out={}
for k,f in F.items():
    t=open(E+f+'.csv',encoding='utf-8-sig').read(); sep=';' if t.split('\n')[0].count(';')>t.split('\n')[0].count(',') else ','
    d=pd.read_csv(E+f+'.csv',sep=sep,encoding='utf-8-sig'); d.columns=[c.strip() for c in d.columns]
    c=next((x for x in d.columns if x.startswith('d_icv') or x in('d','r','d_icv')),None)
    st=d['Structure'].astype(str).str.strip().str.replace('.','_').str.lower() if 'Structure' in d else None
    v={}
    if st is not None and c:
        for s,x in zip(st,d[c]):
            for h in 'lr':
                for r in DK:
                    if s in(f'{h}_{r}',f'{h}{r}',f'{h}h_{r}'): v[h+r]=float(str(x).replace(',','.'))
    n=[d[q].dropna().max() for q in ('n_patients','n_controls') if q in d]
    print(k,c,len(v),'范围',(round(min(v.values()),3),round(max(v.values()),3)) if v else list(d.columns)[:8],'n',n, [h+r for h in 'lr' for r in DK if h+r not in v][:6])
    out[k]=dict(v=v,n=[int(float(str(z).replace(',','.'))) for z in n if str(z)!='nan'])
json.dump(dict(DK=DK,d=out),open('dis.json','w'))
