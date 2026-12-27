// 計算ロジック
const M=60000, hm=s=>{const[h,m]=s.split(':');return h*60+ +m};
const at=(d,s,add=0)=>{const x=new Date(d);x.setHours(0,hm(s),0,0);x.setDate(x.getDate()+add);return +x};
const floor=t=>Math.floor(t/M)*M;
// 打刻と一番重なる予定(前日・当日・翌日)を選ぶ
function shift(c,i,o){let best=null,score=0;
 for(const k of[0,-1,1]){const d=new Date(i);d.setDate(d.getDate()+k);
  const x=c.days[d.getDay()];if(!x.on)continue;
  const a=x.st||c.st,b=x.en||c.en,s=at(d,a),e=at(d,b,hm(b)<=hm(a)?1:0);
  const v=Math.min(o,e)-Math.max(i,s);if(v>score){score=v;best=[s,e]}}
 return best}
function calc(r){const c=r.c,z={n:0,g:0,o:0,brk:0,pay:0,early:0,late:0};
 if(!r.in||!r.out)return z;
 const i=floor(r.in),o=floor(r.out),sh=shift(c,i,o);
 z.early=sh?Math.max(0,(Math.min(sh[0],o)-i)/M):(o-i)/M;
 z.late=sh?Math.max(0,(o-Math.max(sh[1],i))/M):0;
 const s=r.ok?i:sh?Math.max(i,sh[0]):0, e=r.ok?o:sh?Math.min(o,sh[1]):0;
 const brk=r.brk??c.brk, ns=hm(c.ns), ne=hm(c.ne);
 let bs=null;
 if(c.bs){for(const k of[0,1]){const t=at(s,c.bs,k);if(t>=s&&t<e){bs=t;break}}}
 const win=(m,a,b)=>a<b?m>=a&&m<b:a>b&&(m>=a||m<b);let w=0;
 for(let t=s;t<e;t+=M){
  if(bs!==null&&t>=bs&&t<bs+brk*M){z.brk++;continue}
  const d=new Date(t),m=d.getHours()*60+d.getMinutes();
  // 深夜残業：設定時間内で、予定時間外か実働8時間超
  const over=w++>=480+(bs===null?brk:0)||(sh&&(t<sh[0]||t>=sh[1]));
  if(c.ow&&over&&win(m,hm(c.os),hm(c.oe)))z.o++;else win(m,ns,ne)?z.g++:z.n++}
 if(bs===null){const a=Math.min(brk,z.n),b=Math.min(brk-a,z.g);z.n-=a;z.g-=b;z.brk=a+b}
 if(c.type=='h')z.pay=(z.n*c.wage+z.g*(c.night||c.wage)+z.o*(c.ow||0))/60;
 return z}
const yen=v=>Math.ceil(v-1e-6);
if(typeof module!='undefined')module.exports={calc,yen};
