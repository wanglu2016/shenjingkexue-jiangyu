// 果蝇全脑点火：Shiu 等 2024 的漏积分发放模型，逐细胞复现（相关 0.9998）
// 编译：clang --target=wasm32 -O3 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-dynamic
typedef unsigned int u32; typedef int i32; typedef unsigned char u8;
typedef unsigned long long u64; typedef float f32;
extern u8 __heap_base;
void *memset(void *d,int c,unsigned long n){u8*p=(u8*)d;for(unsigned long i=0;i<n;i++)p[i]=(u8)c;return d;}
void *memcpy(void *d,const void *s,unsigned long n){u8*a=(u8*)d;const u8*b=(const u8*)s;for(unsigned long i=0;i<n;i++)a[i]=b[i];return d;}
static u32 bump;
__attribute__((export_name("reset_heap"))) void reset_heap(){ bump=((u32)&__heap_base+15)&~15u; }
__attribute__((export_name("alloc"))) u32 alloc(u32 n){ u32 p=bump; bump=(p+n+15)&~15u; return p; }
__attribute__((export_name("heap_end"))) u32 heap_end(){ return bump; }
#define M(T,o) ((T*)(unsigned long)(o))

static u32 N,O_ptr,O_idx,O_w,O_u,O_g,O_ref,O_cnt,O_flag,O_buf,O_bn,O_act,O_stim;
static u32 NSTIM, DELAY=18, REFR=22, T=0; static i32 NA=0;
static f32 AM,EM,BM,TH=7.0f,WS=0.275f,STIMV=68.75f,PSTIM=0;
static u64 rs[2];
static inline u64 rot(u64 x,int k){return (x<<k)|(x>>(64-k));}
static inline f32 rnd(){u64 a=rs[0],b=rs[1],r=a+b;b^=a;rs[0]=rot(a,24)^b^(b<<16);rs[1]=rot(b,37);return (f32)(r>>40)*(1.0f/16777216.0f);}
// flag: 1=刺激源 2=静默 8=在活动表里
__attribute__((export_name("setup"))) void setup(u32 n,u32 ptr,u32 idx,u32 w,u32 u,u32 g,u32 ref,u32 cnt,u32 flag,u32 buf,u32 bn,u32 act,u32 stim){
  N=n;O_ptr=ptr;O_idx=idx;O_w=w;O_u=u;O_g=g;O_ref=ref;O_cnt=cnt;O_flag=flag;O_buf=buf;O_bn=bn;O_act=act;O_stim=stim; }
__attribute__((export_name("set_const"))) void set_const(f32 am,f32 em,f32 bm,f32 th,f32 ws,f32 sv,u32 dly,u32 rf){
  AM=am;EM=em;BM=bm;TH=th;WS=ws;STIMV=sv;DELAY=dly;REFR=rf; }

__attribute__((export_name("begin"))) void begin(u32 seed,u32 nstim,f32 pstim){
  f32 *u=M(f32,O_u),*g=M(f32,O_g); i32 *ref=M(i32,O_ref); u32 *cnt=M(u32,O_cnt); u8 *fl=M(u8,O_flag);
  i32 *act=M(i32,O_act),*stim=M(i32,O_stim),*bn=M(i32,O_bn);
  rs[0]=0x9E3779B97F4A7C15ull^(u64)seed*2654435761u; rs[1]=0xBF58476D1CE4E5B9ull^((u64)seed<<32)^seed;
  for(int i=0;i<24;i++) rnd();
  NSTIM=nstim; PSTIM=pstim; T=0; NA=0;
  for(u32 i=0;i<N;i++){u[i]=0;g[i]=0;ref[i]=-999999;cnt[i]=0;fl[i]&=~8;}
  for(u32 i=0;i<=DELAY;i++) bn[i]=0;
  for(u32 j=0;j<nstim;j++){ i32 s=stim[j]; if(!(fl[s]&8)){fl[s]|=8;act[NA++]=s;} }
}
__attribute__((export_name("run_steps"))) u32 run_steps(u32 nsteps){
  f32 *u=M(f32,O_u),*g=M(f32,O_g); i32 *ref=M(i32,O_ref); u32 *cnt=M(u32,O_cnt); u8 *fl=M(u8,O_flag);
  i32 *ptr=M(i32,O_ptr),*idx=M(i32,O_idx); short *w=M(short,O_w);
  i32 *bn=M(i32,O_bn),*act=M(i32,O_act),*stim=M(i32,O_stim);
  u32 D1=DELAY+1, tot=0; const f32 EPS=1e-4f;
  for(u32 q=0;q<nsteps;q++){
    u32 t=T; i32 *B=M(i32,O_buf+4u*N*(t%D1)); i32 n=0,k2=0;
    for(i32 a=0;a<NA;a++){ i32 i=act[a];
      if((fl[i]&1) || (i32)t-ref[i]>=(i32)REFR){
        f32 uu=u[i]*AM+g[i]*BM, gg=g[i]*EM;
        if(gg<EPS&&gg>-EPS&&uu<EPS&&uu>-EPS){ u[i]=0;g[i]=0; if(!(fl[i]&1)){fl[i]&=~8;continue;} }
        else { u[i]=uu; g[i]=gg; if(uu>TH && !(fl[i]&2)) B[n++]=i; } }
      act[k2++]=i; }
    NA=k2; bn[t%D1]=n;
    if(t>=DELAY){ u32 k=(t+1)%D1; i32 *P=M(i32,O_buf+4u*N*k); i32 m=bn[k];
      for(i32 j=0;j<m;j++){ i32 p=P[j]; i32 e1=ptr[p+1];
        for(i32 x=ptr[p];x<e1;x++){ i32 z=idx[x];
          if((fl[z]&1)||(i32)t-ref[z]>=(i32)REFR){ g[z]+=(f32)w[x]*WS; if(!(fl[z]&8)){fl[z]|=8;act[NA++]=z;} } } } }
    for(u32 j=0;j<NSTIM;j++){ i32 s=stim[j]; if(!(fl[s]&2)&&rnd()<PSTIM) u[s]+=STIMV; }
    for(i32 j=0;j<n;j++){ i32 i=B[j]; u[i]=0;g[i]=0;ref[i]=t;cnt[i]++;tot++; }
    T++;
  }
  return tot;
}
__attribute__((export_name("nactive"))) i32 nactive(){ return NA; }
