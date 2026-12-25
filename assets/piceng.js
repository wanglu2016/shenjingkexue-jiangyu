(function(){
var D=window.PC, L=D.L, NV=10242;
var E=document.getElementById.bind(document);
function b64(s){var r=atob(s),u=new Uint8Array(r.length);for(var i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u;}
function inf(u){ return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }
var G={}, lab=null, S=null, surf=0, A=0, B=1, zoom=1;

Promise.all([
  Promise.all(['l','r'].map(function(h){
    var g=D.geo[h];
    return Promise.all(['p','i','f','s','pf','ff'].map(function(k){return inf(b64(g[k]))}))
      .then(function(a){ G[h]={p:new Int16Array(a[0]),i:new Int16Array(a[1]),f:new Int16Array(a[2]),
        s:new Uint8Array(a[3]),pf:new Uint16Array(a[4]),ff:new Uint16Array(a[5])}; });
  })),
  inf(b64(D.lab)).then(function(b){lab=new Uint8Array(b)}),
  Promise.all(L.map(function(l){ return l.q? inf(b64(l.q)).then(function(b){l.Q=new Uint8Array(b)}) : null; }))
]).then(start).catch(function(e){ E('surf').outerHTML='<p class="muted">这个浏览器打不开这一页（需要 DecompressionStream 和 WebGL）。'+e.message+'</p>'; });

// 展平的那张图上，内侧壁的顶点不在面里；为了颜色正确，缺数据一律给 2（着灰）
function vals(l,h){
  var o=new Float32Array(NV), base=h==='l'?0:NV;
  if(l.Q){ for(var i=0;i<NV;i++){ var q=l.Q[base+i]; o[i]= q===255? 1e9 : l.lim[0]+q/254*(l.lim[1]-l.lim[0]); } }
  else { var off=h==='l'?0:34;
    for(var j=0;j<NV;j++){ var r=lab[base+j]; o[j]= r===255? 1e9 : l.v[off+r]; } }
  return o;
}
function lim(l){
  if(l.lim) return l.lim;
  var m=0; for(var i=0;i<68;i++) m=Math.max(m,Math.abs(l.v[i]));
  return [-m,m];
}
function start(){
  S=window.GLSurf(E('surf')); if(!S){E('surf').outerHTML='<p class="muted">没有 WebGL，画不出皮层。</p>';return;}
  S.hemi('l',G.l); S.hemi('r',G.r);
  // 下拉
  var groups=[]; L.forEach(function(l){ if(groups.indexOf(l.g)<0)groups.push(l.g); });
  ['A','B'].forEach(function(w){
    var gb=document.querySelector('.gb[data-for="'+w+'"]');
    groups.forEach(function(g){ var b=document.createElement('button'); b.textContent=g;
      b.onclick=function(){ for(var i=0;i<L.length;i++) if(L[i].g===g){ setSel(w,i); break; } };
      gb.appendChild(b); });
    var s=E('sel'+w);
    groups.forEach(function(g){ var og=document.createElement('optgroup'); og.label=g;
      L.forEach(function(l,i){ if(l.g!==g)return; var o=document.createElement('option'); o.value=i; o.textContent=l.n; og.appendChild(o); });
      s.appendChild(og); });
    s.onchange=function(){ setSel(w,+s.value); };
  });
  window.addEventListener('resize',function(){size();draw();});
  size(); setSel('A',L.findIndex(function(l){return l.k==='myelin'}),1);
  setSel('B',L.findIndex(function(l){return l.k==='sa'}));
  Array.prototype.forEach.call(document.querySelectorAll('.tools [data-s]'),function(b){
    b.onclick=function(){ surf=+b.dataset.s;
      Array.prototype.forEach.call(document.querySelectorAll('.tools [data-s]'),function(x){x.classList.toggle('on',x===b)});
      draw(); }; });
}
var narrow=false;
function size(){ var w=E('surf').parentNode.clientWidth, d=Math.min(2,window.devicePixelRatio||1);
  narrow = w<620;
  var h=Math.round(narrow? w*1.28 : w*0.46);
  E('surf').style.height=h+'px'; S.size(Math.round(w*d),Math.round(h*d)); }
function setSel(w,i,quiet){ if(i<0)i=0; if(w==='A')A=i; else B=i;
  E('sel'+w).value=i; var l=L[i];
  E('nm'+w).textContent=l.n; E('de'+w).textContent=l.d; E('sr'+w).textContent='出处：'+l.s;
  Array.prototype.forEach.call(document.querySelectorAll('.gb[data-for="'+w+'"] button'),function(b){
    b.classList.toggle('on',b.textContent===l.g); });
  if(!quiet){ draw(); stats(); }
}
function draw(){
  var c=E('surf'), W=c.width, H=c.height;
  var cols=narrow?2:4, rows=narrow?2:1;      // 每张图占 cols×rows 块
  var pw=W/cols, ph=H/(2*rows);
  S.clear();
  [A,B].forEach(function(li,blk){
    var l=L[li], lm=lim(l), mode=l.g==='病'?1:0;
    var order=[['l',0],['l',1],['r',1],['r',0]];
    order.forEach(function(o,k){
      var cx=k%cols, cy=Math.floor(k/cols)+blk*rows;
      S.setVals(o[0],vals(l,o[0]));
      S.panel(Math.round(cx*pw),Math.round(cy*ph),Math.round(pw),Math.round(ph),o[0],o[1],surf,mode,lm[0],lm[1],zoom,0);
    });
  });
  bars();
}
function bars(){
  function cs(l){ var m=l.g==='病';
    return m? 'linear-gradient(90deg,#2160 0%,#215c8a,#69a6c2,#e5e2d9,#e38263,#a52d31)'
            : 'linear-gradient(90deg,#1b2336,#28496f,#328d8c,#a3b354,#f9d670,#fff8e0)'; }
  ['A','B'].forEach(function(w){
    var l=L[w==='A'?A:B], lm=lim(l), old=document.getElementById('cb'+w);
    var h='<div class="cbar" id="cb'+w+'"><span>'+l.lo+'</span><i style="background:'+cs(l)+'"></i><span>'+l.hi+'</span>'+
      '<span class="muted" style="margin-left:6px">'+(l.g==='病'?'效应量 d '+(-lm[1]).toFixed(2)+' 到 '+(-lm[0]).toFixed(2):lm[0]+' 到 '+lm[1])+'</span></div>';
    if(old) old.outerHTML=h;
    else E('surf').insertAdjacentHTML('afterend',h);
  });
}
function stats(){
  var r=D.r[A][B], p=D.p[A][B];
  E('rv').textContent=(A===B?'—':(r>0?'+':'')+r.toFixed(2));
  E('rl').innerHTML= A===B? '选两张不一样的图。' :
    '两张图在 68 块脑区上的相关。<br>旋转检验 p = '+(p<0.0002?'&lt; 0.0002':p.toFixed(4))+
    (p<0.05?'　<span style="color:var(--green)">站得住</span>':'　<span style="color:var(--dim2)">站不住：随便转一下也能转出这么像</span>');
  // 散点
  var c=E('sc'), g=c.getContext('2d'), W=c.width,H=c.height;
  g.fillStyle='#0a0d13'; g.fillRect(0,0,W,H);
  var za=D.z[A], zb=D.z[B], M=3.1, pad=36;
  g.strokeStyle='rgba(120,140,175,.17)'; g.lineWidth=1;
  for(var t=-3;t<=3;t++){ var x=pad+(t+M)/(2*M)*(W-2*pad), y=H-pad-(t+M)/(2*M)*(H-2*pad);
    g.beginPath();g.moveTo(x,pad);g.lineTo(x,H-pad);g.stroke();
    g.beginPath();g.moveTo(pad,y);g.lineTo(W-pad,y);g.stroke(); }
  if(A!==B){ // 回归线
    var b=D.r[A][B];
    g.strokeStyle='rgba(216,166,87,.7)'; g.lineWidth=2.4; g.beginPath();
    var x1=pad+(-M+M)/(2*M)*(W-2*pad), y1=H-pad-(-M*b+M)/(2*M)*(H-2*pad);
    var x2=pad+(M+M)/(2*M)*(W-2*pad), y2=H-pad-(M*b+M)/(2*M)*(H-2*pad);
    g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke(); }
  for(var i=0;i<68;i++){ var x3=pad+(za[i]+M)/(2*M)*(W-2*pad), y3=H-pad-(zb[i]+M)/(2*M)*(H-2*pad);
    g.beginPath(); g.arc(x3,y3,5.6,0,6.3);
    g.fillStyle= i<34? 'rgba(111,179,200,.78)':'rgba(212,113,138,.78)'; g.fill(); }
  g.fillStyle='rgba(160,176,202,.9)'; g.font='20px "Noto Sans SC",sans-serif';
  g.textAlign='center'; g.fillText(L[A].n+' →',W/2,H-9);
  g.save(); g.translate(16,H/2); g.rotate(-Math.PI/2); g.fillText(L[B].n+' →',0,0); g.restore();
  g.textAlign='left'; g.font='15px "Noto Sans SC",sans-serif'; g.fillStyle='rgba(111,179,200,.9)';
  g.fillText('● 左半球',pad+4,24); g.fillStyle='rgba(212,113,138,.9)'; g.fillText('● 右半球',pad+96,24);
  // 排名
  var rows=[];
  for(var j=0;j<L.length;j++){ if(j===A)continue; rows.push([j,D.r[A][j],D.p[A][j]]); }
  rows.sort(function(u,v){return Math.abs(v[1])-Math.abs(u[1])});
  var h='<tr><th>和「'+L[A].n+'」比</th><th class="n">r</th><th class="n">p</th></tr>';
  rows.slice(0,12).forEach(function(q){
    h+='<tr data-i="'+q[0]+'"'+(q[0]===B?' style="background:rgba(212,113,138,.1)"':'')+'><td>'+L[q[0]].n+
       ' <span class="tiny muted">'+L[q[0]].g+'</span></td><td class="n" style="color:'+(q[1]>0?'var(--gold2)':'var(--cyan)')+'">'+
       (q[1]>0?'+':'')+q[1].toFixed(2)+'</td><td class="n '+(q[2]<0.05?'':'muted')+'">'+
       (q[2]<0.0002?'&lt;0.0002':q[2].toFixed(3))+'</td></tr>'; });
  E('rank').innerHTML=h;
  Array.prototype.forEach.call(E('rank').querySelectorAll('tr[data-i]'),function(tr){
    tr.onclick=function(){ setSel('B',+tr.dataset.i); }; });
}
})();
