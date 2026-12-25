// 用 Node 跑同一个 wasm，和原作者公开的结果逐细胞对照
// 用法：node --max-old-space-size=3000 tools/wasm-duibi.js ~/fly sim.wasm
const fs=require('fs');
const W=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[3]||'sim.wasm')),{}).exports;
const F=(process.argv[2]||require('os').homedir()+'/fly')+'/';
const N=127400, rd=(f,T)=>{const b=fs.readFileSync(f);return new T(b.buffer,b.byteOffset,b.length/T.BYTES_PER_ELEMENT)};
const SHIU=F+'shiu/results/example/sugarR.parquet';
const ptr=rd(F+'c630.ptr',Int32Array), idx=rd(F+'c630.idx',Int32Array), ww=rd(F+'c630.w',Int32Array), E=idx.length;
const stim=fs.readFileSync(F+'sugar630.txt','utf8').trim().split(/\s+/).map(Number);
W.memory.grow(Math.ceil(((N+1)*4+E*6+N*4*4+N+N*4*19+80+stim.length*4+N*4+(1<<22))/65536)); W.reset_heap();
const A=n=>W.alloc(n), B=()=>W.memory.buffer;
const o={}; ['ptr','idx','w','u','g','ref','cnt','flag','buf','bn','act','stim'].forEach(k=>{
  o[k]=A({ptr:(N+1)*4,idx:E*4,w:E*2,u:N*4,g:N*4,ref:N*4,cnt:N*4,flag:N,buf:N*4*19,bn:80,act:N*4,stim:stim.length*4}[k]); });
new Int32Array(B(),o.ptr,N+1).set(ptr); new Int32Array(B(),o.idx,E).set(idx);
const w16=new Int16Array(B(),o.w,E); for(let i=0;i<E;i++)w16[i]=ww[i];
new Int32Array(B(),o.stim,stim.length).set(stim);
const fl=new Uint8Array(B(),o.flag,N); for(const s of stim) fl[s]|=1;
W.setup(N,o.ptr,o.idx,o.w,o.u,o.g,o.ref,o.cnt,o.flag,o.buf,o.bn,o.act,o.stim);
const dt=.1,am=Math.exp(-dt/20),em=Math.exp(-dt/5),bm=5/15*(am-em);
W.set_const(am,em,bm,7,.275,68.75,18,22);
const tot=new Float64Array(N); const TR=10; let t0=Date.now();
for(let r=0;r<TR;r++){ W.begin(12345+r*7919,stim.length,200*dt/1000);
  for(let c=0;c<20;c++) W.run_steps(500);     // 分块跑，和网页里一样
  const cn=new Uint32Array(B(),o.cnt,N); for(let i=0;i<N;i++)tot[i]+=cn[i]/TR; }
console.log('用时',(Date.now()-t0)/1000,'秒');
fs.writeFileSync(F+'wasm630c.bin',Buffer.from(tot.buffer));
