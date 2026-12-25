(function(){
var E=document.getElementById.bind(document);
var FS='"Noto Sans SC",sans-serif';
function hidpi(c){var d=Math.min(2,window.devicePixelRatio||1),w=c.clientWidth||c.width;
  if(!w) return 1; var r=c.height/c.width; c.width=Math.round(w*d); c.height=Math.round(w*r*d); return d;}

// ─────────── 一、霍奇金-赫胥黎 1952
(function(){
 var c=E('hh'), g=c.getContext('2d');
 var W0=1000,H0=440;
 function alphaM(V){var x=V+40; return Math.abs(x)<1e-6?1:0.1*x/(1-Math.exp(-x/10));}
 function betaM(V){return 4*Math.exp(-(V+65)/18);}
 function alphaH(V){return 0.07*Math.exp(-(V+65)/20);}
 function betaH(V){return 1/(1+Math.exp(-(V+35)/10));}
 function alphaN(V){var x=V+55; return Math.abs(x)<1e-6?0.1:0.01*x/(1-Math.exp(-x/10));}
 function betaN(V){return 0.125*Math.exp(-(V+65)/80);}
 function sim(I,T,naFrac){
   var phi=Math.pow(3,(T-6.3)/10);                 // Q10 = 3
   var gNa=120*naFrac, gK=36, gL=0.3, ENa=50, EK=-77, EL=-54.387, Cm=1;
   var V=-65, m=alphaM(V)/(alphaM(V)+betaM(V)), h=alphaH(V)/(alphaH(V)+betaH(V)), n=alphaN(V)/(alphaN(V)+betaN(V));
   var dt=0.01, N=5000, out=new Float32Array(N), M=new Float32Array(N),Hh=new Float32Array(N),Nn=new Float32Array(N);
   var spikes=0, last=-99, up=false;
   for(var i=0;i<N;i++){
     var t=i*dt, Ii=(t>5&&t<45)?I:0;
     var iNa=gNa*m*m*m*h*(V-ENa), iK=gK*n*n*n*n*(V-EK), iL=gL*(V-EL);
     V+=dt*(Ii-iNa-iK-iL)/Cm;
     m+=dt*phi*(alphaM(V)*(1-m)-betaM(V)*m);
     h+=dt*phi*(alphaH(V)*(1-h)-betaH(V)*h);
     n+=dt*phi*(alphaN(V)*(1-n)-betaN(V)*n);
     out[i]=V;M[i]=m;Hh[i]=h;Nn[i]=n;
     if(!up&&V>0){up=true;spikes++;last=t;} if(up&&V<-20)up=false;
   }
   return {V:out,m:M,h:Hh,n:Nn,sp:spikes,dt:dt,N:N};
 }
 function draw(){
   var I=+E('hhI').value, T=+E('hhT').value, na=+E('hhNa').value/100;
   E('hhIv').textContent=I.toFixed(1); E('hhTv').textContent=T.toFixed(1); E('hhNav').textContent=(na*100)|0;
   var r=sim(I,T,na), d=hidpi(c), W=c.width/d, H=c.height/d;
   g.setTransform(d,0,0,d,0,0); g.fillStyle='#070a10'; g.fillRect(0,0,W,H);
   var L=52,R=14,TP=16,BT=30, pw=W-L-R, ph=(H-TP-BT)*0.68, ph2=(H-TP-BT)*0.28;
   var vmin=-90,vmax=55;
   function X(t){return L+t/50*pw} function Y(v){return TP+(vmax-v)/(vmax-vmin)*ph}
   g.strokeStyle='rgba(120,140,175,.14)'; g.lineWidth=1; g.font='11px '+FS; g.fillStyle='rgba(150,165,190,.8)';
   for(var v=-80;v<=40;v+=20){ g.beginPath();g.moveTo(L,Y(v));g.lineTo(W-R,Y(v));g.stroke();
     g.textAlign='right'; g.fillText(v,L-6,Y(v)+4); }
   for(var t=0;t<=50;t+=10){ g.beginPath();g.moveTo(X(t),TP);g.lineTo(X(t),TP+ph);g.stroke();
     g.textAlign='center'; g.fillText(t,X(t),TP+ph+14); }
   g.textAlign='left'; g.fillText('膜电位 mV',L+2,TP+10); g.fillText('毫秒',W-R-26,TP+ph+14);
   // 刺激段
   g.fillStyle='rgba(216,166,87,.07)'; g.fillRect(X(5),TP,X(45)-X(5),ph);
   g.strokeStyle='#d8a657'; g.lineWidth=2; g.beginPath();
   for(var i=0;i<r.N;i++){ var x=X(i*r.dt),y=Y(r.V[i]); i?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
   // 门
   var y0=TP+ph+26;
   function Y2(u){return y0+(1-u)*ph2}
   g.strokeStyle='rgba(120,140,175,.14)'; g.lineWidth=1;
   g.beginPath();g.moveTo(L,Y2(0));g.lineTo(W-R,Y2(0));g.stroke();
   g.beginPath();g.moveTo(L,Y2(1));g.lineTo(W-R,Y2(1));g.stroke();
   var cols=['#d4718a','#6fb3c8','#8ab87a'], keys=['m','h','n'], labs=['m 钠开','h 钠关','n 钾开'];
   keys.forEach(function(k,j){ g.strokeStyle=cols[j]; g.lineWidth=1.6; g.beginPath();
     for(var i=0;i<r.N;i+=2){ var x=X(i*r.dt),y=Y2(r[k][i]); i?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
     g.fillStyle=cols[j]; g.font='12px '+FS; g.textAlign='left'; g.fillText(labs[j],L+8+j*74,y0+12); });
   g.fillStyle='rgba(150,165,190,.8)'; g.font='11px '+FS; g.textAlign='right';
   g.fillText('1',L-6,Y2(1)+4); g.fillText('0',L-6,Y2(0)+4);
   var pk=-99; for(i=0;i<r.N;i++) if(r.V[i]>pk)pk=r.V[i];
   E('hhR').innerHTML= r.sp===0? '四十毫秒里一个脉冲也没有。峰值只到 <b>'+pk.toFixed(1)+'</b> mV。'
     : '四十毫秒里 <b>'+r.sp+'</b> 个脉冲，合 <b>'+(r.sp/0.04).toFixed(0)+'</b> Hz。峰值 <b>'+pk.toFixed(1)+'</b> mV。';
 }
 ['hhI','hhT','hhNa'].forEach(function(k){E(k).addEventListener('input',draw)});
 window.addEventListener('resize',draw); draw();
})();

// ─────────── 二、感受野
(function(){
 var c=E('rf'), g=c.getContext('2d');
 var mode=0, ang=0, rad=13, mx=null,my=null, snd=false, ac=null, lastT=0, norm=[1,1];
 function G(x,y,s){return Math.exp(-(x*x+y*y)/(2*s*s));}
 function stimAt(px,py,cx,cy){            // 这一点上的光强 0..1
   if(mx===null) return 0;
   var dx=px-mx, dy=py-my;
   if(mode===0) return Math.hypot(dx,dy)<rad?1:0;
   var a=ang*Math.PI/180, u=dx*Math.cos(a)+dy*Math.sin(a);
   return Math.abs(u)<rad*0.42?1:0;
 }
 function resp(cx,cy,kind){               // kind 0 中心-周边，1 方位
   var s=0, R=58, a=ang*Math.PI/180;
   for(var y=-R;y<=R;y+=3) for(var x=-R;x<=R;x+=3){
     var L=stimAt(cx+x,cy+y);
     if(!L) continue;
     if(kind===0) s+=L*(G(x,y,9)*1.0-G(x,y,24)*0.1406);   // 中心与周边积分相等：σc²/σs²
     else { var u=y, v=x;                      // 偏好方向：竖直的边
            s+=L*(Math.cos(2*Math.PI*v/44)*G(v,u*0.42,22)); }
   }
   return s/norm[kind];
 }
 // 归一化：拿“最合它意”的刺激当 1
 function calib(){
   var om=mode,ox=mx,oy=my,oa=ang,orad=rad;
   norm=[1,1];
   mode=0; mx=200; my=200; rad=13; norm[0]=Math.max(1e-6,resp(200,200,0));
   mode=1; ang=0;  rad=13;          norm[1]=Math.max(1e-6,resp(200,200,1));
   mode=om;mx=ox;my=oy;ang=oa;rad=orad;
 }
 calib();
 function draw(){
   var d=hidpi(c), W=c.width/d, H=c.height/d; g.setTransform(d,0,0,d,0,0);
   g.fillStyle='#0b0f16'; g.fillRect(0,0,W,H);
   var sw=W*0.56, panel=W-sw;
   // 屏幕
   g.fillStyle='#10151f'; g.fillRect(0,0,sw,H);
   var c1x=sw*0.30,c1y=H*0.46, c2x=sw*0.70,c2y=H*0.46;
   // 画感受野轮廓
   function ring(x,y){ var gr=g.createRadialGradient(x,y,0,x,y,34);
     gr.addColorStop(0,'rgba(111,179,200,.30)');gr.addColorStop(.33,'rgba(111,179,200,.05)');
     gr.addColorStop(.42,'rgba(40,60,90,.26)');gr.addColorStop(1,'rgba(40,60,90,0)');
     g.fillStyle=gr;g.beginPath();g.arc(x,y,34,0,6.3);g.fill();
     g.strokeStyle='rgba(111,179,200,.55)';g.lineWidth=1.3;
     g.beginPath();g.arc(x,y,14,0,6.3);g.stroke();
     g.strokeStyle='rgba(111,179,200,.25)';g.beginPath();g.arc(x,y,34,0,6.3);g.stroke();
     g.fillStyle='rgba(111,179,200,.85)';g.font='11px '+FS;g.textAlign='center';
     g.fillText('＋',x,y+4); g.fillText('−',x,y-26); }
   ring(c1x,c1y);
   g.save(); g.translate(c2x,c2y); g.rotate(0);
   for(var k=-1;k<=1;k++){ var gg=g.createLinearGradient(k*22-11,0,k*22+11,0);
     var cc=k===0?'rgba(212,113,138,':'rgba(70,100,150,';
     gg.addColorStop(0,cc+'0)');gg.addColorStop(.5,cc+(k===0?'.26)':'.20)'));gg.addColorStop(1,cc+'0)');
     g.fillStyle=gg; g.fillRect(k*22-11,-34,22,68);
     g.strokeStyle=k===0?'rgba(212,113,138,.5)':'rgba(100,135,185,.35)';g.lineWidth=1.2;
     g.beginPath(); g.ellipse(k*22,0,10,33,0,0,6.3); g.stroke(); }
   g.restore();
   // 刺激
   if(mx!==null){ g.fillStyle='rgba(255,246,220,.92)';
     if(mode===0){ g.beginPath();g.arc(mx,my,rad,0,6.3);g.fill(); }
     else { g.save();g.translate(mx,my);g.rotate(ang*Math.PI/180);
       g.fillRect(-rad*0.42,-200,rad*0.84,400); g.restore(); } }
   g.fillStyle='rgba(150,165,190,.75)'; g.font='12px '+FS; g.textAlign='center';
   g.fillText('视网膜细胞',c1x,c1y+56); g.fillText('视皮层方位细胞',c2x,c2y+56);
   g.textAlign='left'; g.fillStyle='rgba(120,135,160,.7)'; g.fillText('把光点移到圈上',10,16);
   // 两道脉冲串
   var r1=resp(c1x,c1y,0), r2=resp(c2x,c2y,1);
   // 感受野的尺度：中心 σ=10，周边 σ=24；方位细胞 Gabor 波长 34
   drawTrain(sw+14,H*0.26,W-sw-28,r1,'#6fb3c8','视网膜');
   drawTrain(sw+14,H*0.72,W-sw-28,r2,'#d4718a','方位细胞');
   E('rfR2').innerHTML='视网膜细胞 <b>'+Math.max(0,r1*60).toFixed(0)+'</b> Hz　方位细胞 <b>'+Math.max(0,r2*60).toFixed(0)+'</b> Hz'+(r1<-0.12?'　<span style="color:var(--cyan)">（被压住了）</span>':'');
   if(snd) beep(Math.max(r1,r2));
 }
 var hist1=[],hist2=[];
 function drawTrain(x,y,w,r,col,lab){
   var hz=Math.max(0,r*60), hs=(col==='#6fb3c8')?hist1:hist2;
   hs.push(hz); if(hs.length>w/3)hs.shift();
   g.fillStyle='rgba(150,165,190,.75)'; g.font='12px '+FS; g.textAlign='left'; g.fillText(lab,x,y-22);
   g.strokeStyle='rgba(120,140,175,.2)'; g.lineWidth=1;
   g.beginPath();g.moveTo(x,y+34);g.lineTo(x+w,y+34);g.stroke();
   for(var i=0;i<hs.length;i++){ var n=Math.min(6,Math.round(hs[i]/14));
     for(var j=0;j<n;j++){ g.strokeStyle=col; g.lineWidth=1.4;
       g.beginPath(); var px=x+i*3+Math.random()*2, ph=6+Math.random()*8;
       g.moveTo(px,y+34); g.lineTo(px,y+34-ph); g.stroke(); } }
   g.fillStyle=col; g.font='13px '+FS; g.textAlign='right'; g.fillText(hz.toFixed(0)+' Hz',x+w,y-22);
 }
 function beep(r){ if(r<=0.12)return; var now=performance.now(); if(now-lastT<1000/Math.min(40,r*30))return; lastT=now;
   if(!ac) ac=new (window.AudioContext||window.webkitAudioContext)();
   var o=ac.createOscillator(), gn=ac.createGain();
   o.type='square'; o.frequency.value=1100+Math.random()*300;
   gn.gain.setValueAtTime(0.05,ac.currentTime); gn.gain.exponentialRampToValueAtTime(0.0008,ac.currentTime+0.012);
   o.connect(gn);gn.connect(ac.destination);o.start();o.stop(ac.currentTime+0.014);
 }
 function pos(e){var r=c.getBoundingClientRect(),t=e.touches?e.touches[0]:e;
   return [(t.clientX-r.left)/r.width*(c.width/Math.min(2,window.devicePixelRatio||1)),
           (t.clientY-r.top)/r.height*(c.height/Math.min(2,window.devicePixelRatio||1))];}
 c.addEventListener('pointermove',function(e){var p=pos(e);mx=p[0];my=p[1];});
 c.addEventListener('pointerdown',function(e){var p=pos(e);mx=p[0];my=p[1];});
 c.addEventListener('pointerleave',function(){mx=null;});
 c.addEventListener('touchmove',function(e){e.preventDefault();var p=pos(e);mx=p[0];my=p[1];},{passive:false});
 E('rfS0').onclick=function(){mode=0;this.classList.add('on');E('rfS1').classList.remove('on');};
 E('rfS1').onclick=function(){mode=1;this.classList.add('on');E('rfS0').classList.remove('on');};
 E('rfA').oninput=function(){ang=+this.value;E('rfAv').textContent=ang;};
 E('rfR').oninput=function(){rad=+this.value;E('rfRv').textContent=rad;};
 E('rfSnd').onclick=function(){snd=!snd;this.classList.toggle('on',snd);this.textContent=snd?'🔊 关掉声音':'🔊 听它放电';};
 (function loop(){draw();requestAnimationFrame(loop);})();
})();

// ─────────── 三、网格细胞
(function(){
 var c=E('gd'), g=c.getContext('2d');
 var sp=46, rot=12, path=[], fires=[[],[],[]], auto=false, ax=0,ay=0,av=0;
 function grid(x,y,s,th,ph){
   var v=0;
   for(var k=0;k<3;k++){ var a=(th+k*60)*Math.PI/180;
     v+=Math.cos(2*Math.PI*((x-ph[0])*Math.cos(a)+(y-ph[1])*Math.sin(a))/(s*Math.sqrt(3)/2)); }
   return (v+3)/6;
 }
 function place(x,y,cx,cy,s){ return Math.exp(-((x-cx)*(x-cx)+(y-cy)*(y-cy))/(2*s*s)); }
 function hd(dir,pref){ var d=Math.abs(((dir-pref+180)%360+360)%360-180); return Math.max(0,1-d/70); }
 var dir=0, lx=null,ly=null;
 function draw(){
   var d=hidpi(c), W=c.width/d, H=c.height/d; g.setTransform(d,0,0,d,0,0);
   g.fillStyle='#0b0f16'; g.fillRect(0,0,W,H);
   var bw=Math.min(W*0.42,H*0.92), bx=12, by=(H-bw)/2;
   g.fillStyle='#10151f'; g.fillRect(bx,by,bw,bw);
   g.strokeStyle='rgba(120,140,175,.3)'; g.lineWidth=1.3; g.strokeRect(bx,by,bw,bw);
   g.strokeStyle='rgba(140,160,190,.18)'; g.lineWidth=1.2; g.beginPath();
   for(var i=0;i<path.length;i++){ var p=path[i]; i?g.lineTo(bx+p[0]*bw,by+p[1]*bw):g.moveTo(bx+p[0]*bw,by+p[1]*bw); } g.stroke();
   var cols=['#d8a657','#6fb3c8','#8ab87a'], labs=['网格细胞','位置细胞','头朝向细胞'];
   fires.forEach(function(F,k){ g.fillStyle=cols[k];
     for(var i=0;i<F.length;i++){ g.globalAlpha=0.5+0.5*F[i][2];
       g.beginPath(); g.arc(bx+F[i][0]*bw,by+F[i][1]*bw,2.6,0,6.3); g.fill(); } g.globalAlpha=1; });
   g.fillStyle='rgba(150,165,190,.8)'; g.font='12px '+FS; g.textAlign='left';
   g.fillText('一间 1 米见方的屋子',bx,by-7);
   if(path.length<6){ g.fillStyle='rgba(130,146,170,.6)'; g.font='13px '+FS; g.textAlign='center';
     g.fillText('在这里面移动鼠标或手指，',bx+bw/2,by+bw/2-10);
     g.fillText('老鼠就走起来了',bx+bw/2,by+bw/2+14); }
   // 右边三张率图
   var px=bx+bw+22, pw=(W-px-16)/3-10;
   for(var k=0;k<3;k++){ var ox=px+k*(pw+10);
     var im=g.createImageData(Math.round(pw),Math.round(pw)), dd=im.data, n=Math.round(pw);
     for(var yy=0;yy<n;yy++) for(var xx=0;xx<n;xx++){
       var X=xx/n, Y=yy/n, v;
       if(k===0) v=Math.max(0,(grid(X*300,Y*300,sp,rot,[0,0])-0.62)/0.38);
       else if(k===1) v=place(X,Y,0.63,0.38,0.11);
       else v=0;
       var o=(yy*n+xx)*4, col=hex(cols[k]);
       if(k===2){ dd[o]=16;dd[o+1]=21;dd[o+2]=31;dd[o+3]=255; continue; }
       dd[o]=16+col[0]*v; dd[o+1]=21+col[1]*v; dd[o+2]=31+col[2]*v; dd[o+3]=255; }
     g.putImageData(im,Math.round(ox),Math.round(by));
     if(k===2){ // 头朝向：极坐标
       var r0=pw/2, cx=ox+r0, cy=by+r0;
       g.fillStyle='#10151f'; g.fillRect(ox,by,pw,pw);
       g.strokeStyle='rgba(120,140,175,.25)';g.lineWidth=1;g.beginPath();g.arc(cx,cy,r0-6,0,6.3);g.stroke();
       g.beginPath(); for(var a=0;a<=360;a+=4){ var rr=(r0-8)*hd(a,40), aa=a*Math.PI/180;
         var X2=cx+rr*Math.cos(aa), Y2=cy+rr*Math.sin(aa); a?g.lineTo(X2,Y2):g.moveTo(X2,Y2); }
       g.closePath(); g.fillStyle='rgba(138,184,122,.4)'; g.fill();
       g.strokeStyle=cols[2];g.lineWidth=1.6;g.stroke();
       if(lx!==null){ g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(cx,cy);
         g.lineTo(cx+(r0-10)*Math.cos(dir*Math.PI/180),cy+(r0-10)*Math.sin(dir*Math.PI/180));g.stroke(); }
     }
     g.fillStyle='rgba(150,165,190,.8)';g.font='12px '+FS;g.textAlign='center';
     g.fillText(labs[k],ox+pw/2,by+pw+16);
   }
   g.textAlign='left'; g.fillStyle='rgba(120,135,160,.65)'; g.font='11.5px '+FS;
   g.fillText('右边三张是把每个点上的发放率画出来的「率图」',px,by+pw+36);
 }
 function hex(h){return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];}
 function step(X,Y){
   if(lx!==null){ var ddx=X-lx, ddy=Y-ly; if(Math.hypot(ddx,ddy)>0.002) dir=Math.atan2(ddy,ddx)*180/Math.PI; }
   lx=X;ly=Y;
   path.push([X,Y]); if(path.length>2600)path.shift();
   var r=[Math.max(0,(grid(X*300,Y*300,sp,rot,[0,0])-0.62)/0.38), place(X,Y,0.63,0.38,0.11), hd(dir,40)];
   for(var k=0;k<3;k++){ if(Math.random()<r[k]*0.55){ fires[k].push([X,Y,r[k]]); if(fires[k].length>1400)fires[k].shift(); } }
   E('gdR').innerHTML='网格 <b>'+(r[0]*25).toFixed(0)+'</b> Hz　位置 <b>'+(r[1]*25).toFixed(0)+'</b> Hz　头朝向 <b>'+(r[2]*25).toFixed(0)+'</b> Hz';
 }
 function pos(e){var r=c.getBoundingClientRect(),t=e.touches?e.touches[0]:e,d=Math.min(2,window.devicePixelRatio||1);
   var W=c.width/d,H=c.height/d, bw=Math.min(W*0.42,H*0.92), bx=12, by=(H-bw)/2;
   var X=((t.clientX-r.left)/r.width*W-bx)/bw, Y=((t.clientY-r.top)/r.height*H-by)/bw;
   return (X>=0&&X<=1&&Y>=0&&Y<=1)?[X,Y]:null;}
 function on(e){ var p=pos(e); if(p){auto=false;E('gdAuto').classList.remove('on');step(p[0],p[1]);} }
 c.addEventListener('pointermove',on); c.addEventListener('pointerdown',on);
 c.addEventListener('touchmove',function(e){e.preventDefault();on(e);},{passive:false});
 E('gdS').oninput=function(){sp=+this.value;E('gdSv').textContent=sp;fires=[[],[],[]];};
 E('gdA').oninput=function(){rot=+this.value;E('gdAv').textContent=rot;fires=[[],[],[]];};
 E('gdC').onclick=function(){path=[];fires=[[],[],[]];};
 E('gdAuto').onclick=function(){auto=!auto;this.classList.toggle('on',auto);
   if(auto&&ax===0){ax=0.5;ay=0.5;av=Math.random()*6.28;}};
 (function loop(){ if(auto){ av+=(Math.random()-0.5)*0.55; ax+=Math.cos(av)*0.0075; ay+=Math.sin(av)*0.0075;
     if(ax<0.03||ax>0.97){av=Math.PI-av;ax=Math.min(0.97,Math.max(0.03,ax));}
     if(ay<0.03||ay>0.97){av=-av;ay=Math.min(0.97,Math.max(0.03,ay));} step(ax,ay); }
   draw(); requestAnimationFrame(loop); })();
})();

// ─────────── 四、时间差分学习
(function(){
 var c=E('td'), g=c.getContext('2d');
 var NS=30, V=new Float32Array(NS), cue=6, rew=22, trial=0, delta=new Float32Array(NS), alpha=0.25, lam=0.9, skipped=false;
 // δ(t) = r(t) + V(t) − V(t−1)；提示音之前没有状态，V 恒为 0
 function run(giveR){
   var d2=new Float32Array(NS), e=new Float32Array(NS);
   for(var t=cue;t<NS;t++){
     var r=(t===rew&&giveR)?1:0;
     var vp=(t-1>=cue)?V[t-1]:0;
     var td=r+V[t]-vp;
     d2[t]=td;
     if(t-1>=cue) e[t-1]+=1;
     for(var s=cue;s<NS;s++){ if(e[s]){ V[s]+=alpha*td*e[s]; e[s]*=lam; } }
   }
   delta=d2; trial++; skipped=!giveR; draw();
 }
 function draw(){
   var d=hidpi(c), W=c.width/d, H=c.height/d; g.setTransform(d,0,0,d,0,0);
   g.fillStyle='#070a10'; g.fillRect(0,0,W,H);
   var L=46,R=16,TP=24,BT=34, pw=W-L-R, ph=H-TP-BT;
   function X(i){return L+i/(NS-1)*pw} function Y(v){return TP+ph/2-v*ph*0.40}
   g.strokeStyle='rgba(120,140,175,.14)';g.lineWidth=1;
   g.beginPath();g.moveTo(L,Y(0));g.lineTo(W-R,Y(0));g.stroke();
   [[cue,'提示音','#a98bd0'],[rew,'果汁','#e0a84f']].forEach(function(q){
     g.strokeStyle=q[2]+'66';g.setLineDash([4,4]);g.lineWidth=1.4;
     g.beginPath();g.moveTo(X(q[0]),TP);g.lineTo(X(q[0]),TP+ph);g.stroke();g.setLineDash([]);
     g.fillStyle=q[2];g.font='12.5px '+FS;g.textAlign='center';g.fillText(q[1],X(q[0]),TP-7); });
   if(skipped){ g.fillStyle='rgba(212,113,138,.95)';g.font='12.5px '+FS;g.textAlign='center';
     g.fillText('这次没给',X(rew),TP+ph+16); }
   g.strokeStyle='#6fb3c8';g.lineWidth=2;g.beginPath();
   for(var i=0;i<NS;i++){ var x=X(i),y=Y(i<cue?0:V[i]); i?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
   g.strokeStyle='#d4718a';g.lineWidth=2.4;g.beginPath();
   for(i=0;i<NS;i++){ var x2=X(i),y2=Y(delta[i]); i?g.lineTo(x2,y2):g.moveTo(x2,y2); } g.stroke();
   g.fillStyle='#6fb3c8';g.font='13px '+FS;g.textAlign='left';g.fillText('V 学到的预期',L+6,TP+ph-8);
   g.fillStyle='#d4718a';g.fillText('δ 多巴胺',L+124,TP+ph-8);
   g.fillStyle='rgba(150,165,190,.75)';g.font='11px '+FS;g.textAlign='right';
   g.fillText('+1',L-6,Y(1)+4);g.fillText('0',L-6,Y(0)+4);g.fillText('\u22121',L-6,Y(-1)+4);
   g.textAlign='center';g.fillText('\u65f6\u95f4 \u2192',W/2,TP+ph+26);
   var dc=delta[cue], dr=delta[rew];
   E('tdR').innerHTML='\u7ec3\u4e86 <b>'+trial+'</b> \u6b21\u3002\u63d0\u793a\u97f3\u90a3\u4e00\u523b \u03b4 = <b>'+dc.toFixed(2)+
     '</b>\uff0c\u679c\u6c41\u90a3\u4e00\u523b \u03b4 = <b>'+dr.toFixed(2)+'</b>\u3002'+
     (trial===0?'':(Math.abs(dr)<0.25&&dc>0.6?'<br>\u5b66\u4f1a\u4e86\uff1a\u591a\u5df4\u80fa\u632a\u5230\u4e86\u63d0\u793a\u97f3\u4e0a\u3002':''));
 }
 E('tdA').oninput=function(){alpha=+this.value/100;E('tdAv').textContent=alpha.toFixed(2);};
 E('tdL').oninput=function(){lam=+this.value/100;E('tdLv').textContent=lam.toFixed(2);};
 E('tdGo').onclick=function(){run(true)};
 E('tdGo10').onclick=function(){for(var i=0;i<10;i++)run(true)};
 E('tdGo50').onclick=function(){for(var i=0;i<50;i++)run(true)};
 E('tdSkip').onclick=function(){run(false)};
 E('tdReset').onclick=function(){V=new Float32Array(NS);delta=new Float32Array(NS);trial=0;skipped=false;draw();};
 window.addEventListener('resize',draw); run(true);
})();
})();
