// 皮层曲面：一张画布里画八块（上下两张图 × 左右半球 × 外侧内侧）
window.GLSurf=function(canvas){
 var gl=canvas.getContext('webgl',{antialias:true,alpha:false})||canvas.getContext('experimental-webgl');
 if(!gl) return null;
 var VS='attribute vec3 p;attribute float v;attribute float s;uniform mat4 M;varying float vv;varying float ss;'+
   'void main(){gl_Position=M*vec4(p,1.0);vv=v;ss=s;}';
 var FS='precision highp float;varying float vv;varying float ss;uniform int mode;uniform float lo,hi;'+
  'vec3 seq(float t){'+
  ' vec3 a=vec3(0.106,0.137,0.212),b=vec3(0.157,0.306,0.455),c=vec3(0.196,0.553,0.549),'+
  '      d=vec3(0.639,0.702,0.329),e=vec3(0.976,0.839,0.439),f=vec3(1.0,0.973,0.878);'+
  ' return t<0.2?mix(a,b,t/0.2):t<0.4?mix(b,c,(t-0.2)/0.2):t<0.6?mix(c,d,(t-0.4)/0.2):'+
  '        t<0.8?mix(d,e,(t-0.6)/0.2):mix(e,f,(t-0.8)/0.2);}'+
  'vec3 div(float t){'+                                      // -1..1
  ' vec3 n2=vec3(0.129,0.361,0.541),n1=vec3(0.412,0.651,0.761),z=vec3(0.898,0.886,0.851),'+
  '      p1=vec3(0.890,0.510,0.388),p2=vec3(0.647,0.176,0.192);'+
  ' return t<-0.5?mix(n2,n1,(t+1.0)/0.5):t<0.0?mix(n1,z,(t+0.5)/0.5):'+
  '        t<0.5?mix(z,p1,t/0.5):mix(p1,p2,(t-0.5)/0.5);}'+
  'void main(){'+
  ' float g=0.17+0.16*ss;'+                                  // 没数据的地方：沟回灰
  ' if(vv>1.0e8){gl_FragColor=vec4(vec3(g),1.0);return;}'+
  ' float t=clamp((vv-lo)/(hi-lo),0.0,1.0);'+
  ' vec3 c = mode==0? seq(t) : div(clamp((vv-lo)/(hi-lo)*2.0-1.0,-1.0,1.0));'+
  ' gl_FragColor=vec4(c*(0.80+0.26*ss),1.0);}';
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
   if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
 var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));
 gl.linkProgram(pr);gl.useProgram(pr);
 gl.enable(gl.DEPTH_TEST); gl.clearColor(0.039,0.051,0.075,1);
 var lp=gl.getAttribLocation(pr,'p'),lv=gl.getAttribLocation(pr,'v'),ls=gl.getAttribLocation(pr,'s');
 gl.enableVertexAttribArray(lp);gl.enableVertexAttribArray(lv);gl.enableVertexAttribArray(ls);
 var uM=gl.getUniformLocation(pr,'M'),uMo=gl.getUniformLocation(pr,'mode'),
     uLo=gl.getUniformLocation(pr,'lo'),uHi=gl.getUniformLocation(pr,'hi');
 var H={};
 function buf(data,type){var b=gl.createBuffer();gl.bindBuffer(type||gl.ARRAY_BUFFER,b);
   gl.bufferData(type||gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
 function mkHemi(h,g){
   var o={n:0};
   ['p','i','f'].forEach(function(k){ o[k]=buf(g[k]); });
   o.s=buf(g.s); o.pf=buf(g.pf,gl.ELEMENT_ARRAY_BUFFER); o.ff=buf(g.ff,gl.ELEMENT_ARRAY_BUFFER);
   o.npf=g.pf.length; o.nff=g.ff.length; o.val=gl.createBuffer();
   H[h]=o;
 }
 function mat(view,surf,h,zoom,rotY){
   // 坐标是毫米×100，x 左右、y 前后、z 上下。view 0=外侧 1=内侧，surf 0=充气 1=原形 2=展平
   var m=new Float32Array(16);
   if(surf===2){ var S2=(1/18000)*zoom; m[0]=S2;m[5]=S2;m[10]=0.00001;m[15]=1; return m; }
   var S=(surf===1? 1/10000 : 1/12200)*zoom;
   var lat=(view===0);
   var sx=((h==='l')===lat)? -1 : 1;    // 前后映到屏幕左右
   var sd=((h==='l')===lat)? -1 : 1;   // 左右映到深度，近的在前
   var th=rotY||0, c=Math.cos(th), si=Math.sin(th);
   // 先按上式取 (u,v,w) = (sx*y, z, sd*x)，再绕屏幕竖轴转 th
   // u' = u c + w s ; w' = -u s + w c
   m[0]=sd*si*S;  m[4]=sx*c*S;  m[8]=0;    m[12]=0;   // clip.x
   m[1]=0;        m[5]=0;       m[9]=S;    m[13]=0;   // clip.y
   m[2]=-sd*c*S;  m[6]=sx*si*S; m[10]=0;   m[14]=0;   // clip.z 深度
   m[15]=1;
   return m;
 }
 var api={
   hemi:mkHemi,
   setVals:function(h,arr){ gl.bindBuffer(gl.ARRAY_BUFFER,H[h].val); gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW); },
   size:function(w,hh){canvas.width=w;canvas.height=hh;},
   clear:function(){gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);},
   panel:function(x,y,w,hh,h,view,surf,mode,lo,hi,zoom,rotY){
     var o=H[h]; if(!o) return;
     gl.viewport(x,canvas.height-y-hh,w,hh);
     gl.enable(gl.SCISSOR_TEST); gl.scissor(x,canvas.height-y-hh,w,hh);
     gl.clear(gl.DEPTH_BUFFER_BIT);
     gl.bindBuffer(gl.ARRAY_BUFFER,o[surf===0?'i':surf===1?'p':'f']);
     gl.vertexAttribPointer(lp,3,gl.SHORT,false,6,0);
     gl.bindBuffer(gl.ARRAY_BUFFER,o.val); gl.vertexAttribPointer(lv,1,gl.FLOAT,false,0,0);
     gl.bindBuffer(gl.ARRAY_BUFFER,o.s); gl.vertexAttribPointer(ls,1,gl.UNSIGNED_BYTE,true,0,0);
     var m=mat(view,surf,h,zoom,rotY||0);
     var ar=w/hh; if(ar>1){m[0]/=ar;m[4]/=ar;m[8]/=ar;} else {m[1]*=ar;m[5]*=ar;m[9]*=ar;}
     gl.uniformMatrix4fv(uM,false,m); gl.uniform1i(uMo,mode); gl.uniform1f(uLo,lo); gl.uniform1f(uHi,hi);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,surf===2?o.ff:o.pf);
     gl.drawElements(gl.TRIANGLES,surf===2?o.nff:o.npf,gl.UNSIGNED_SHORT,0);
     gl.disable(gl.SCISSOR_TEST);
   }
 };
 return api;
};
