(function(){
var S=window.SHU, E=document.getElementById.bind(document), FS='"Noto Sans SC",sans-serif';
function px(c){var d=Math.min(2,window.devicePixelRatio||1),w=c.clientWidth;
  if(!w)return null; var r=c.height/c.width; c.width=Math.round(w*d); c.height=Math.round(w*r*d);
  var g=c.getContext('2d'); g.setTransform(d,0,0,d,0,0); return {g:g,W:w,H:w*r};}

// 一、重心：每个年代的空间量级
function c1(){ var o=px(E('c1')); if(!o)return; var g=o.g,W=o.W,H=o.H;
  g.fillStyle='#070a10';g.fillRect(0,0,W,H);
  var D=S.zhongxin, L=74,R=22,T=18,B=38, pw=W-L-R, ph=H-T-B;
  var y0=-6.6,y1=-0.5, x0=1790,x1=2025;
  function X(d){return L+(d-x0)/(x1-x0)*pw} function Y(v){return T+(y1-v)/(y1-y0)*ph}
  g.strokeStyle='rgba(120,140,175,.12)';g.lineWidth=1;g.font='11px '+FS;
  var AY=[[-1,'整只动物'],[-2,'一块脑区'],[-3.3,'一根柱'],[-4.8,'一个细胞'],[-6.3,'一个突触']];
  AY.forEach(function(a){ var y=Y(a[0]); if(y<T||y>T+ph)return;
    g.beginPath();g.moveTo(L,y);g.lineTo(W-R,y);g.stroke();
    g.fillStyle='rgba(150,165,190,.8)';g.textAlign='right';g.fillText(a[1],L-8,y+4); });
  for(var d=1800;d<=2020;d+=20){ var x=X(d);
    g.strokeStyle='rgba(120,140,175,.09)';g.beginPath();g.moveTo(x,T);g.lineTo(x,T+ph);g.stroke();
    g.fillStyle='rgba(150,165,190,.8)';g.textAlign='center';g.fillText(d,x,T+ph+16); }
  // 四分位带
  g.beginPath();
  D.forEach(function(p2,i){ var x=X(p2.d),y=Y(p2.q3); i?g.lineTo(x,y):g.moveTo(x,y); });
  for(var i=D.length-1;i>=0;i--){ g.lineTo(X(D[i].d),Y(D[i].q1)); }
  g.closePath(); g.fillStyle='rgba(111,179,200,.10)'; g.fill();
  g.strokeStyle='rgba(216,166,87,.85)';g.lineWidth=2.6;g.beginPath();
  D.forEach(function(p2,i){ var x=X(p2.d),y=Y(p2.x); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke();
  D.forEach(function(p2){ var x=X(p2.d),y=Y(p2.x), r=2.6+Math.sqrt(p2.n)*0.85;
    g.beginPath();g.arc(x,y,r,0,6.3);g.fillStyle='#f0c478';g.fill();
    g.strokeStyle='#070a10';g.lineWidth=1.6;g.stroke(); });
  g.fillStyle='rgba(150,165,190,.7)';g.font='11.5px '+FS;g.textAlign='left';
  g.fillText('金线：三十年窗口里发现的平均空间量级（按分量加权）　浅带：四分位范围　圈越大，那十年的发现越多',L,T+ph+32);
}
// 二、步数
function c2(){ var o=px(E('c2')); if(!o)return; var g=o.g,W=o.W,H=o.H;
  g.fillStyle='#070a10';g.fillRect(0,0,W,H);
  var A=S.bushu.all_hist, Bs=S.bushu.hist, L=54,R=14,T=16,B=34, pw=W-L-R, ph=H-T-B;
  var mx=Math.max.apply(null,A.map(function(d){return d[1]}));
  var n=A.length, bw=pw/n*0.42;
  g.font='11px '+FS;
  A.forEach(function(d,i){ var x=L+(i+0.5)*pw/n, h=d[1]/mx*ph;
    g.fillStyle='rgba(111,179,200,.75)'; g.fillRect(x-bw,T+ph-h,bw,h);
    var b=Bs.filter(function(q){return q[0]===d[0]})[0];
    if(b){ var h2=b[1]/mx*ph; g.fillStyle='rgba(216,166,87,.9)'; g.fillRect(x,T+ph-h2,bw,h2); }
    g.fillStyle='rgba(150,165,190,.85)';g.textAlign='center';g.fillText(d[0]+' 步',x,T+ph+15);
    g.fillStyle='rgba(234,230,222,.8)';g.font='11px '+FS;
    g.fillText(d[1]>=1000?(d[1]/1000).toFixed(1)+'k':d[1],x-bw/2,T+ph-h-5); });
  g.fillStyle='rgba(111,179,200,.95)';g.textAlign='left';g.font='12px '+FS;g.fillText('■ 全脑神经元',L,T+10);
  g.fillStyle='rgba(216,166,87,.95)';g.fillText('■ 感觉神经元',L+110,T+10);
  var s=S.bushu;
  E('n2a').innerHTML=s.med.toFixed(0)+'<small>步（感觉→运动，中位）</small>';
  var le3=s.all_hist.filter(function(d){return d[0]<=3}).reduce(function(a,b){return a+b[1]},0);
  var tot=s.all_hist.reduce(function(a,b){return a+b[1]},0)+s.n_unreach;
  E('n2b').innerHTML='全脑 '+tot.toLocaleString()+' 个神经元里，<b style="color:var(--gold2)">'+
    (le3/tot*100).toFixed(0)+'%</b> 在三步之内能走到某个运动神经元，'+
    ((le3+s.all_hist.filter(function(d){return d[0]===4}).reduce(function(a,b){return a+b[1]},0))/tot*100).toFixed(0)+
    '% 在四步之内。有 '+s.n_unreach.toLocaleString()+' 个（'+(s.n_unreach/tot*100).toFixed(1)+
    '%）走不到——大多在视叶深处，只往里送消息。只看眼睛（'+s.vis.n.toLocaleString()+' 个视觉感觉神经元），平均 '+s.vis.mean+' 步。';
}
// 三、度分布
function c3(){ var o=px(E('c3')); if(!o)return; var g=o.g,W=o.W,H=o.H;
  g.fillStyle='#070a10';g.fillRect(0,0,W,H);
  var cnt=S.du.cnt, bins=S.du.bins, L=50,R=14,T=16,B=36, pw=W-L-R, ph=H-T-B;
  var mx=Math.max.apply(null,cnt), n=cnt.length, bw=pw/n*0.72;
  g.font='10.5px '+FS;
  cnt.forEach(function(v,i){ var x=L+(i+0.5)*pw/n, h=v/mx*ph;
    g.fillStyle='rgba(216,166,87,'+(0.45+0.5*i/n)+')'; g.fillRect(x-bw/2,T+ph-h,bw,h);
    g.fillStyle='rgba(150,165,190,.8)';g.textAlign='center';
    if(i%2===0) g.fillText(bins[i]+(i<n-1?'–'+(bins[i+1]-1):'+'),x,T+ph+15);
    if(v>mx*0.08){g.fillStyle='rgba(234,230,222,.85)';g.fillText(v>=1000?(v/1000).toFixed(1)+'k':v,x,T+ph-h-5);} });
  g.fillStyle='rgba(150,165,190,.7)';g.textAlign='left';g.font='11.5px '+FS;
  g.fillText('连上多少个别的神经元（进 + 出）',L,T+ph+30);
  E('n3a').innerHTML=S.du.mean_in.toFixed(0)+'<small>平均接进多少条</small>';
  var h='<tr><th>细胞</th><th class="n">接进</th><th class="n">发出</th></tr>', seen={};
  S.du.top.forEach(function(r){ if(seen[r[0]])return; seen[r[0]]=1;
    h+='<tr><td>'+r[0]+'</td><td class="n">'+r[1].toLocaleString()+'</td><td class="n">'+r[2].toLocaleString()+'</td></tr>'; });
  E('t3').innerHTML=h;
}
// 四、递质
function c4(){ var o=px(E('c4')); if(!o)return; var g=o.g,W=o.W,H=o.H;
  g.fillStyle='#070a10';g.fillRect(0,0,W,H);
  var Z=S.dizhi, ks=['acetylcholine','gaba','glutamate','dopamine','serotonin','octopamine'];
  var nm={acetylcholine:['乙酰胆碱','兴奋','#d8a657'],gaba:['GABA','抑制','#6fb3c8'],
          glutamate:['谷氨酸','抑制','#4e89a8'],dopamine:['多巴胺','调节','#d4718a'],
          serotonin:['血清素','调节','#a98bd0'],octopamine:['章胺','调节','#8ab87a']};
  var tot=ks.reduce(function(a,k){return a+Z[k][1]},0);
  var L=16,R=16,T=42, bh=46, pw=W-L-R, x=L;
  ks.forEach(function(k){ var w=Z[k][1]/tot*pw;
    g.fillStyle=nm[k][2]; g.fillRect(x,T,Math.max(1,w-1.5),bh);
    if(w>60){ g.fillStyle='#0b0e14';g.font='600 13px '+FS;g.textAlign='center';
      g.fillText(nm[k][0],x+w/2,T+21); g.font='11.5px '+FS;
      g.fillText((Z[k][1]/tot*100).toFixed(1)+'%',x+w/2,T+37); }
    x+=w; });
  g.fillStyle='rgba(150,165,190,.85)';g.font='12px '+FS;g.textAlign='left';
  g.fillText('四千一百七十万个突触，按发出它的神经元的主要递质分',L,T-14);
  var y=T+bh+26; x=L;
  ks.forEach(function(k){ if(Z[k][1]/tot<0.03){
    g.fillStyle=nm[k][2];g.fillRect(x,y-8,10,10);
    g.fillStyle='rgba(180,192,210,.9)';g.font='11.5px '+FS;
    g.fillText(nm[k][0]+' '+(Z[k][1]/tot*100).toFixed(1)+'%',x+15,y+1); x+=110; } });
  E('n4a').innerHTML=(S.yizhi*100).toFixed(1)+'%<small>的突触是抑制性的</small>';
  E('n4b').innerHTML='GABA 占 '+(Z.gaba[1]/tot*100).toFixed(1)+'%，谷氨酸占 '+(Z.glutamate[1]/tot*100).toFixed(1)+
    '%，两者在果蝇里都是抑制。发出它们的神经元共 '+(Z.gaba[2]+Z.glutamate[2]).toLocaleString()+' 个。';
}
// 五、主成分
function c5(){ var o=px(E('c5')); if(!o)return; var g=o.g,W=o.W,H=o.H;
  g.fillStyle='#070a10';g.fillRect(0,0,W,H);
  var ev=S.piceng.ev, L=52,R=14,T=18,B=34, pw=W-L-R, ph=H-T-B;
  var n=ev.length, bw=pw/n*0.5;
  g.font='11.5px '+FS;
  ev.forEach(function(v,i){ var x=L+(i+0.5)*pw/n, h=v/ev[0]*ph;
    g.fillStyle=i===0?'rgba(216,166,87,.95)':'rgba(111,179,200,.6)'; g.fillRect(x-bw/2,T+ph-h,bw,h);
    g.fillStyle='rgba(234,230,222,.9)';g.textAlign='center';g.fillText((v*100).toFixed(1)+'%',x,T+ph-h-6);
    g.fillStyle='rgba(150,165,190,.8)';g.fillText('PC'+(i+1),x,T+ph+15); });
  g.fillStyle='rgba(150,165,190,.7)';g.textAlign='left';g.font='11.5px '+FS;
  g.fillText('四十二张皮层图的主成分（在 68 块脑区上）',L,T+ph+30);
  var p=S.piceng;
  E('n5a').innerHTML=(p.ev[0]*100).toFixed(0)+'%<small>第一主成分占的比例</small>';
  E('n5b').innerHTML='这条主成分和「感觉到联想的长轴」相关 <b style="color:var(--gold2)">'+p.pc1_sa.toFixed(2)+
    '</b>。和它最贴的是基因表达（'+p.load[0][1]+'）、细胞层次（'+p.load[1][1]+'）、厚度（'+p.load[2][1]+'）。';
  E('n5c').innerHTML='按普通的相关检验，<b style="color:var(--rose)">'+p.pairs.naive_sig+
    '</b> 对“显著”；做了一万次旋转检验，只剩 <b style="color:var(--gold2)">'+p.pairs.sig+'</b> 对。';
}
function all(){ c1();c2();c3();c4();c5(); }
window.addEventListener('resize',all); all();
})();
