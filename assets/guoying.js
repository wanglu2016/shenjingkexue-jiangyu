(function(){
var G=window.GY, N=G.N, S=null, brain=null, W=null, mem=null, off={}, wired=false, running=false;
var E=document.getElementById.bind(document);
function b64(s){var r=atob(s),u=new Uint8Array(r.length);for(var i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u;}
function inflate(u){
  if(typeof DecompressionStream==='undefined') return Promise.reject(new Error('浏览器太旧'));
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
var pos=null, T={}, CTN=G.ct, SCN=G.sc, CCN=G.cc, CIKU=G.ciku||{};
function zh(g,k){ var e=CIKU[g]&&CIKU[g][k]; return e?e[0]:k; }

// ---- 细胞表
var ready=inflate(b64(G.pos)).then(function(b){ pos=new Int16Array(b);
  return Promise.all(['sc','cc','nt','ct','sd'].map(function(k){
    return inflate(b64(G.t[k])).then(function(bb){ T[k]= k==='ct'? new Int32Array(bb) : new Uint8Array(bb); }); }));
}).then(function(){ return inflate(b64(G.row)); }).then(function(b){ T.row=new Int32Array(b); boot(); });

// ---- 画面
var cv=E('gl'), hud=E('hud'), clock=E('clock');
function sizeGL(){ var w=cv.parentNode.clientWidth, h=Math.max(300,Math.min(Math.round(w*0.60),560));
  cv.style.height=h+'px'; var d=Math.min(2,window.devicePixelRatio||1);
  if(brain){ brain.size(Math.round(w*d),Math.round(h*d)); brain.draw(); } }
function boot(){
  brain=window.GLBrain(cv,pos,N);
  if(!brain){ E('load').innerHTML='<p class="muted">你的浏览器没有 WebGL，画不出这个脑子。接线模拟还是能跑，但看不到图。</p>'; return; }
  sizeGL(); brain.draw(); hudText(); showStim();
  var down=null;
  cv.addEventListener('pointerdown',function(e){down=[e.clientX,e.clientY];cv.classList.add('drag');cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',function(e){ if(!down)return;
    brain.rot((e.clientX-down[0])*0.008,(e.clientY-down[1])*0.008); down=[e.clientX,e.clientY]; brain.draw(); });
  cv.addEventListener('pointerup',function(){down=null;cv.classList.remove('drag');});
  cv.addEventListener('pointercancel',function(){down=null;cv.classList.remove('drag');});
  cv.addEventListener('wheel',function(e){e.preventDefault();brain.zoomBy(Math.exp(-e.deltaY*(e.deltaMode?0.05:0.0013)));brain.draw();},{passive:false});
  var tp=0;
  cv.addEventListener('touchstart',function(e){ if(e.touches.length===2){down=null;
    tp=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);} },{passive:true});
  cv.addEventListener('touchmove',function(e){ if(e.touches.length===2&&tp){e.preventDefault();
    var d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
    brain.zoomBy(d/tp); tp=d; brain.draw();} },{passive:false});
  window.addEventListener('resize',sizeGL);
}
// 还没点火时，先把这一组刺激的细胞标出来
function showStim(){
  if(!brain||!cur) return;
  var A=brain.act; for(var i=0;i<N;i++) A[i]=0;
  for(var k=0;k<cur.i.length;k++) A[cur.i[k]]=0.93;
  brain.dim=1.9; brain.upload(); brain.draw();
  hudText(wired?'黄点是这一组刺激进来的 <b>'+cur.n+'</b> 个感觉神经元':'');
}
function hudText(extra){
  hud.innerHTML='果蝇全脑　<b>'+N.toLocaleString()+'</b> 个神经元'+
    (wired?'　<b>'+G.E.toLocaleString()+'</b> 条连接':'')+(extra?'<br>'+extra:'');
}

// ---- 载入接线
E('dl').onclick=function(){
  var b=E('bar2').firstElementChild, msg=E('dlmsg'); this.disabled=true; msg.textContent='正在下载…';
  var s=document.createElement('script'); s.src='assets/d-guoying-xian.js';
  var fake=0, iv=setInterval(function(){ fake=Math.min(0.82,fake+0.035); b.style.width=(fake*100)+'%'; },260);
  s.onload=function(){ clearInterval(iv); b.style.width='88%'; msg.textContent='正在解开…';
    setTimeout(buildWire,30); };
  s.onerror=function(){ clearInterval(iv); msg.textContent='下载失败，请刷新重试。'; E('dl').disabled=false; };
  document.head.appendChild(s);
};
function buildWire(){
  var Wd=window.GYW;
  Promise.all([inflate(b64(Wd.d)),inflate(b64(Wd.w)),inflate(b64(Wd.s))]).then(function(r){
    var dv=new Uint8Array(r[0]), qw=new Uint8Array(r[1]), sg=new Uint8Array(r[2]);
    var Ecnt=qw.length, row=T.row;
    // 起 wasm，直接把接线解到它的内存里
    var mod=new WebAssembly.Module(b64(window.SIMWASM));
    W=new WebAssembly.Instance(mod,{}).exports;
    var need=(N+1)*4+Ecnt*4+Ecnt*2+N*4*4+N+N*4*19+96+N*4+N*4+(1<<22);
    W.memory.grow(Math.ceil(need/65536)); W.reset_heap();
    ['ptr','idx','w','u','g','ref','cnt','flag','buf','bn','act','stim'].forEach(function(k){
      off[k]=W.alloc({ptr:(N+1)*4,idx:Ecnt*4,w:Ecnt*2,u:N*4,g:N*4,ref:N*4,cnt:N*4,flag:N,buf:N*4*19,bn:96,act:N*4,stim:N*4}[k]); });
    mem=function(){return W.memory.buffer};
    var P=new Int32Array(mem(),off.ptr,N+1), I=new Int32Array(mem(),off.idx,Ecnt), WT=new Int16Array(mem(),off.w,Ecnt);
    var p=0,e=0,lg=Math.log(G.mx/(G.minw-0.5)),base=G.minw-0.5;
    for(var i=0;i<N;i++){ P[i]=e; var c=row[i], last=0;
      for(var j=0;j<c;j++){
        var v=0,sft=0,byt;
        do{ byt=dv[p++]; v|=(byt&127)<<sft; sft+=7; }while(byt&128);
        last = j===0? v : last+v+1; I[e]=last;
        var a=Math.round(Math.exp((qw[e]-1)/(G.lv-1)*lg)*base);
        WT[e]= (sg[e>>3]>>(7-(e&7)))&1 ? -a : a;
        e++; } }
    P[N]=e;
    if(e!==Ecnt) throw new Error('接线对不上 '+e+'/'+Ecnt);
    W.setup(N,off.ptr,off.idx,off.w,off.u,off.g,off.ref,off.cnt,off.flag,off.buf,off.bn,off.act,off.stim);
    var dt=0.1,am=Math.exp(-dt/20),em=Math.exp(-dt/5),bm=5/15*(am-em);
    W.set_const(am,em,bm,7,0.275,68.75,18,22);
    wired=true; window.GYW=null;
    E('load').hidden=true; E('go').disabled=false; E('go').textContent='点火';
    sizeGL(); showStim();
  }).catch(function(err){ E('dlmsg').textContent='出错了：'+err.message; E('dl').disabled=false; });
}

// ---- 刺激
var cur=G.stim[0], sil={}, prev=null;
var sb=E('stims');
G.stim.forEach(function(s,i){ var b=document.createElement('button'); b.textContent=s.n2;
  b.onclick=function(){ cur=s; prev=null; Array.prototype.forEach.call(sb.children,function(x){x.classList.remove('on')});
    b.classList.add('on'); E('rate').value=s.hz; E('rv').textContent=s.hz;
    E('say').innerHTML=s.d+(s.say?' <span style="color:var(--gold2)">'+s.say+'</span>':'')+
      '<br><span class="tiny" style="color:var(--dim2)">给这 '+s.n+' 个感觉神经元同时下随机脉冲。</span>';
    showStim(); };
  sb.appendChild(b); if(i===0) setTimeout(function(){b.click()},0); });
E('rate').oninput=function(){E('rv').textContent=this.value};
E('dur').oninput=function(){E('tv').textContent=this.value};
E('ws').oninput=function(){E('wv').textContent=(this.value/1000).toFixed(3)};

function silName(t){ return zh('ct',CTN[t]); }
function drawSil(){ var d=E('sil'); d.innerHTML=''; var ks=Object.keys(sil);
  E('silno').hidden=ks.length>0;
  ks.forEach(function(k){ var s=document.createElement('span'); s.textContent=silName(+k);
    s.onclick=function(){ delete sil[k]; drawSil(); }; d.appendChild(s); }); }

// ---- 跑
E('go').onclick=function(){ if(running) return; run(); };
function run(){
  running=true; var btn=E('go'); btn.disabled=true; btn.textContent='算…';
  var steps=+E('dur').value*10, rate=+E('rate').value, ws=+E('ws').value/1000;
  var dt=0.1,am=Math.exp(-dt/20),em=Math.exp(-dt/5),bm=5/15*(am-em);
  W.set_const(am,em,bm,7,ws,68.75,18,22);
  var fl=new Uint8Array(mem(),off.flag,N);
  for(var i=0;i<N;i++) fl[i]=0;
  var st=new Int32Array(mem(),off.stim,N);
  cur.i.forEach(function(x,k){ st[k]=x; fl[x]|=1; });
  var nsil=0;
  for(var k in sil){ var t=+k; for(var j=0;j<N;j++) if(T.ct[j]===t){ fl[j]|=2; nsil++; } }
  W.begin(1234567,cur.i.length,rate*0.0001);
  brain&&(brain.dim=0.8);
  var done=0, t0=performance.now(), CH=250, last=new Uint32Array(N), A=brain?brain.act:new Float32Array(N);
  E('res').hidden=false;
  function tick(){
    var n=Math.min(CH,steps-done); W.run_steps(n); done+=n;
    var cnt=new Uint32Array(mem(),off.cnt,N);
    var win=n*0.0001;                           // 这一小段的秒数
    for(var i=0;i<N;i++){ var d=cnt[i]-last[i]; last[i]=cnt[i];
      var hz=d/win; A[i]=A[i]*0.55+Math.min(1,Math.pow(hz/170,0.6))*0.45; }
    if(brain){ brain.upload(); brain.draw(); }
    clock.textContent=(done/10).toFixed(0)+' / '+(steps/10)+' 毫秒';
    if(done<steps){ setTimeout(tick,0); }
    else{ var ms=performance.now()-t0;
      finish(cnt,steps,ms,nsil); running=false; btn.disabled=false; btn.textContent='再点一次火'; }
  }
  setTimeout(tick,0);
}
function finish(cnt,steps,ms,nsil){
  var sec=steps*0.0001, hz=new Float32Array(N), act=0, tot=0;
  for(var i=0;i<N;i++){ hz[i]=cnt[i]/sec; if(cnt[i]>0){act++;tot+=cnt[i];} }
  E('stat').innerHTML='算了 '+(ms/1000).toFixed(1)+' 秒，走完 '+(sec*1000)+' 毫秒脑内时间。'+
    act.toLocaleString()+' 个神经元响过，共 '+tot.toLocaleString()+' 个脉冲。'+(nsil?'（静默了 '+nsil+' 个细胞）':'');
  hudText('这一次：<b>'+act.toLocaleString()+'</b> 个细胞响过');
  // 按类型汇总
  var byT={}, i2;
  for(i2=0;i2<N;i2++){ if(!hz[i2])continue; var t=T.ct[i2];
    var o=byT[t]||(byT[t]={s:0,n:0,t:t}); o.s+=hz[i2]; }
  var cntT={}; for(i2=0;i2<N;i2++){ var t2=T.ct[i2]; cntT[t2]=(cntT[t2]||0)+1; }
  var arr=Object.keys(byT).map(function(k){ var o=byT[k]; o.m=o.s/cntT[k]; o.c=cntT[k]; return o; })
    .filter(function(o){ return CTN[o.t] && o.c>=1; })
    .sort(function(a,b){return b.m-a.m}).slice(0,14);
  var h='<tr><th>类型</th><th class="n">个数</th><th class="n">平均 Hz</th></tr>';
  arr.forEach(function(o){ var nm=CTN[o.t], z=CIKU.ct&&CIKU.ct[nm];
    h+='<tr data-t="'+o.t+'"><td>'+(z?z[0]:nm)+(z?'':'')+'</td><td class="n muted">'+o.c+'</td><td class="hz">'+o.m.toFixed(1)+'</td></tr>'; });
  E('top').innerHTML=h;
  Array.prototype.forEach.call(E('top').querySelectorAll('tr[data-t]'),function(tr){
    tr.onclick=function(){ sil[tr.dataset.t]=1; drawSil(); }; });
  // 读数
  var oh='<tr><th>神经元</th><th class="n">这次</th><th class="n">上次</th></tr>';
  var names=cur.out.slice(); var seen={};
  names.forEach(function(nm){ var ti=CTN.indexOf(nm); if(ti<0||seen[nm])return; seen[nm]=1;
    var s=0,c=0; for(var i=0;i<N;i++) if(T.ct[i]===ti){s+=hz[i];c++;}
    var m=c?s/c:0, p=prev&&prev[nm]!==undefined?prev[nm]:null, z=CIKU.ct&&CIKU.ct[nm];
    oh+='<tr class="'+(m>20?'big':'')+'"><td>'+(z?z[0]:nm)+'<br><span class="tiny muted">'+(z?z[1]:'')+'</span></td>'+
        '<td class="hz">'+m.toFixed(1)+'</td><td class="was">'+(p===null?'—':p.toFixed(1))+'</td></tr>'; });
  E('out').innerHTML=oh;
  var np={}; names.forEach(function(nm){ var ti=CTN.indexOf(nm); if(ti<0)return;
    var s=0,c=0; for(var i=0;i<N;i++) if(T.ct[i]===ti){s+=hz[i];c++;} np[nm]=c?s/c:0; });
  prev=np;
}
drawSil();
})();
