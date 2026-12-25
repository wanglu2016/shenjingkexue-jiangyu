// 十三万九千个点的脑子：WebGL 点云，颜色随发放率变
window.GLBrain=function(canvas,pos,n){
  var gl=canvas.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:false})||
         canvas.getContext('experimental-webgl');
  if(!gl) return null;
  var VS=
   'attribute vec3 p;attribute float a;uniform mat4 M;uniform float ps,fade;varying float v;'+
   'void main(){vec4 q=M*vec4(p,1.0);gl_Position=q;v=a;'+
   'gl_PointSize=ps*(a>0.004?1.9:0.95)/max(0.35,q.w);}';
  var FS=
   'precision mediump float;varying float v;uniform float dim;'+
   'void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d);if(r>0.25)discard;'+
   'float e=1.0-r*3.0;'+
   'vec3 c;'+
   'if(v<=0.0){c=vec3(0.043,0.060,0.094)*dim;}'+
   'else{float t=clamp(v,0.0,1.0);'+
   ' vec3 c1=vec3(0.235,0.372,0.541),c2=vec3(0.498,0.435,0.753),c3=vec3(0.753,0.376,0.498),'+
   '      c4=vec3(0.909,0.564,0.247),c5=vec3(1.0,0.953,0.769);'+
   ' c = t<0.25? mix(c1,c2,t/0.25) : t<0.5? mix(c2,c3,(t-0.25)/0.25) :'+
   '     t<0.75? mix(c3,c4,(t-0.5)/0.25) : mix(c4,c5,(t-0.75)/0.25);'+
   ' c*= (0.40+1.05*t);}'+
   'gl_FragColor=vec4(c*e,1.0);}';
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));
  gl.linkProgram(pr);gl.useProgram(pr);
  var bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);
  var lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.SHORT,false,6,0);
  var act=new Float32Array(n);
  var ba=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ba);gl.bufferData(gl.ARRAY_BUFFER,act,gl.DYNAMIC_DRAW);
  var la=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,1,gl.FLOAT,false,0,0);
  var uM=gl.getUniformLocation(pr,'M'),uP=gl.getUniformLocation(pr,'ps'),uD=gl.getUniformLocation(pr,'dim');
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  gl.clearColor(0.02,0.027,0.043,1);
  // 脑子大致的中心与尺寸（微米，坐标已 ×4）
  var CX=500*4,CY=250*4,CZ=140*4,R=560*4;
  var rotX=0.18,rotY=0,zoom=1,ord=null;
  function mat(w,h){
    var cx=Math.cos(rotX),sx=Math.sin(rotX),cy=Math.cos(rotY),sy=Math.sin(rotY);
    var s=2/(R/zoom), ar=w/h;
    // 列主序：先平移到中心，再绕 Y、X 转，最后缩放
    var m=new Float32Array(16);
    var r=[[cy,0,sy],[sx*sy,cx,-sx*cy],[-cx*sy,sx,cx*cy]];
    var kx=s/(ar>1?ar:1), ky=s*(ar>1?1:ar);
    m[0]=r[0][0]*kx; m[4]=r[0][1]*kx; m[8]=r[0][2]*kx; m[12]=0;
    m[1]=-r[1][0]*ky; m[5]=-r[1][1]*ky; m[9]=-r[1][2]*ky; m[13]=0;
    m[2]=r[2][0]*0.0006; m[6]=r[2][1]*0.0006; m[10]=r[2][2]*0.0006; m[14]=0.5;
    m[3]=0;m[7]=0;m[11]=0;m[15]=1;
    var tx=-(CX*m[0]+CY*m[4]+CZ*m[8]), ty=-(CX*m[1]+CY*m[5]+CZ*m[9]), tz=-(CX*m[2]+CY*m[6]+CZ*m[10]);
    m[12]=tx;m[13]=ty;m[14]=tz+0.5;
    return m;
  }
  var api={
    act:act, dim:1,
    size:function(w,h){ canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h); },
    upload:function(){ gl.bindBuffer(gl.ARRAY_BUFFER,ba); gl.bufferSubData(gl.ARRAY_BUFFER,0,act); },
    draw:function(){ var w=canvas.width,h=canvas.height;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(uM,false,mat(w,h));
      gl.uniform1f(uP,Math.max(1.1,Math.min(5,h/330*zoom)));
      gl.uniform1f(uD,api.dim);
      gl.bindBuffer(gl.ARRAY_BUFFER,bp); gl.vertexAttribPointer(lp,3,gl.SHORT,false,6,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,ba); gl.vertexAttribPointer(la,1,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.POINTS,0,n); },
    rot:function(dx,dy){ rotY+=dx; rotX=Math.max(-1.5,Math.min(1.5,rotX+dy)); },
    zoomBy:function(k){ zoom=Math.max(0.55,Math.min(7,zoom*k)); },
    reset:function(){ rotX=0.18;rotY=0;zoom=1; },
    get zoom(){return zoom}
  };
  return api;
};
