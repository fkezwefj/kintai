let D={emps:[],recs:[],pw:'',bk:0},idb,timer,idle,admin=false,month;
const $=q=>document.querySelector(q),val=q=>$(q).value;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P=n=>String(n).padStart(2,'0'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ymd=t=>{const d=new Date(t);return`${d.getFullYear()}-${P(d.getMonth()+1)}-${P(d.getDate())}`};
const tm=t=>{if(!t)return'';const d=new Date(t);return P(d.getHours())+':'+P(d.getMinutes())};
const local=t=>t?ymd(t)+'T'+tm(t):'',dur=m=>Math.floor(m/60)+':'+P(m%60),money=v=>v.toLocaleString('ja-JP')+'円';
const emp=id=>D.emps.find(e=>e.id==id),live=()=>D.emps.filter(e=>!e.del);
const view=h=>{$('#app').innerHTML=h;scrollTo(0,0)};
const btn=(t,f,c='')=>`<button class="${c}" onclick="${f}">${t}</button>`;
const save=()=>new Promise((ok,ng)=>{const t=idb.transaction('s','readwrite');t.objectStore('s').put(D,'d');t.oncomplete=ok;t.onabort=t.onerror=()=>{alert('保存に失敗しました。もう一度操作してください');ng()}});
const stale=()=>D.recs.length&&Date.now()-D.bk>7*864e5?'<p class="warn np">バックアップが7日以上ありません。管理者は「保存」から実行してください。</p>':'';

function home(){clearTimeout(timer);admin=false;
 view(`<h1 class="c">名前を押してください</h1>${stale()}${live().map(e=>btn(esc(e.name),`pin('${e.id}')`,'big')).join('')||'<p class="c">管理者ページで従業員を登録してください</p>'}<p class="c">${btn('管理者ページ','login()')}</p>`)}
let code='';
function pin(id){code='';const e=emp(id);
 view(`<h2 class="c">${esc(e.name)}さん 暗証番号</h2><p class="huge c" id="dots">○○○○</p><div class="keys">${[1,2,3,4,5,6,7,8,9,'戻る',0,'消す'].map(k=>btn(k,`key('${id}','${k}')`)).join('')}</div>`)}
function key(id,k){if(k=='戻る')return home();code=k=='消す'?'':code+k;
 $('#dots').textContent='●'.repeat(code.length)+'○'.repeat(4-code.length);
 if(code.length<4)return;
 if(code!=emp(id).pin){alert('暗証番号が違います');return pin(id)}
 const o=open(id);
 view(`<h2 class="c">${esc(emp(id).name)}さん</h2><p class="c">${o?'出勤中（'+ymd(o.in)+' '+tm(o.in)+'から）':'未出勤'}</p>${btn('出勤',`punch('${id}',1)`,'big in')}${btn('退勤',`punch('${id}',0)`,'big out')}${btn('戻る','home()','big')}`)}
// 20時間を超えた未退勤は打ち忘れとみなす
const open=id=>D.recs.find(r=>!r.del&&r.eid==id&&r.in&&!r.out&&Date.now()-r.in<20*36e5&&r.in<=Date.now());
let busy=false;
async function punch(id,isIn){if(busy)return;const o=open(id),now=Date.now();
 if(isIn&&o)return alert('すでに出勤しています');
 if(!isIn&&!o)return alert('出勤の記録がありません。打ち忘れは管理者に伝えてください');
 busy=true;try{
 if(isIn)D.recs.push({id:uid(),eid:id,in:now,out:null,c:structuredClone(emp(id)),log:[]});else o.out=now;
 await save();
 view(`<div class="c"><h2>${esc(emp(id).name)}さん</h2><p class="huge">${isIn?'出勤':'退勤'}<br>${tm(now)}</p><p>${ymd(now)} 記録しました</p></div>${btn('最初の画面へ','home()','big')}`);
 timer=setTimeout(home,5000)}finally{busy=false}}

const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
function login(){view(`<h2>${D.pw?'管理者パスワード':'管理者パスワードを決めてください（4文字以上）'}</h2><input type="password" id="pw">${D.pw?'':'<p>確認のためもう一度</p><input type="password" id="pw2">'}<p>${btn('進む','enter()')}${btn('戻る','home()')}</p>`)}
async function enter(){const p=val('#pw');
 if(!D.pw){if(p.length<4||p!=val('#pw2'))return alert('4文字以上で、同じものを2回入力してください');D.pw=await hash(p);await save()}
 else if(await hash(p)!=D.pw)return alert('パスワードが違います');
 admin=true;month=ymd(Date.now()).slice(0,7);list()}
const nav=()=>`<p class="np">${btn('勤怠・給与','list()')}${btn('従業員','staff()')}${btn('保存・設定','backup()')}${btn('終了','home()')}</p>${stale()}`;

const rows=id=>D.recs.filter(r=>!r.del&&r.eid==id&&ymd(r.in||r.out).startsWith(month)).sort((a,b)=>(a.in||a.out)-(b.in||b.out));
function sum(e){const s={days:new Set,n:0,g:0,o:0,raw:0,flag:0,miss:0};
 for(const r of rows(e.id)){const z=calc(r);s.days.add(ymd(r.in||r.out));s.n+=z.n;s.g+=z.g;s.o+=z.o;s.raw+=z.pay;
  if(!r.in||!r.out)s.miss++;else if(!r.ok&&(z.early||z.late))s.flag++}
 const c=rows(e.id).at(-1)?.c||e;s.fixed=e.type=='m';s.pay=s.fixed?e.wage:yen(s.raw);s.kind=s.fixed?'固定月給':c.type=='m'?'固定（変更前）':'時給';return s}
const people=()=>D.emps.filter(e=>!e.del||rows(e.id).length);
const note=(s)=>[s.miss?'打刻漏れ'+s.miss:'',s.flag?'未承認'+s.flag:''].join(' ');
const rules='<small>計算ルール：打刻は秒を切り捨てて1分単位。時給者は予定時間内（承認した日は実打刻の全時間）から休憩を引きます。休憩開始が未設定なら、深夜以外の時間から先に引きます。日ごとの金額は端数のまま、月の合計で1円未満を切り上げます。日付をまたぐ勤務は出勤日の月に入ります。深夜残業は、設定した時間内の勤務のうち、予定時間外（承認分）か1回の実働が8時間を超えた分に、深夜残業の時給を使います。空欄なら使いません。それ以外の残業割増と週40時間超は計算しません。固定給は月給額で、日割り・欠勤控除はしません。</small>';
const head=t=>`<h2>${month} ${t}</h2>`;
const picker=()=>`<input class="np" type="month" value="${month}" onchange="month=this.value||month;list()">`;
function summary(){return`<div class="w"><table><tr><th>名前</th><th>日数</th><th>通常</th><th>深夜</th><th>深夜残業</th><th>支給額</th><th>確認</th></tr>${people().map(e=>{const s=sum(e);return`<tr><td><a href="#" style="color:inherit" onclick="detail('${e.id}');return false">${esc(e.name)}${e.del?'（削除済）':''}</a></td><td>${s.days.size}</td><td>${dur(s.n)}</td><td>${dur(s.g)}</td><td>${dur(s.o)}</td><td>${money(s.pay)}</td><td>${note(s)}</td></tr>`}).join('')}</table></div>`}
function list(){view(nav()+picker()+head('勤怠・給与一覧')+summary()+rules+`<p class="np">名前を押すと明細と修正ができます<br>${btn('一覧を印刷・PDF','print()')}${btn('全員の明細を印刷画面へ','allSlips()')}${btn('CSV出力','csv()')}</p>`)}
function slip(e,edit){const s=sum(e);
 return`<section class="pg">${head(esc(e.name)+' 明細')}<p>支給額 <b>${money(s.pay)}</b>（${s.kind}）<br>通常 ${dur(s.n)}／深夜 ${dur(s.g)}／深夜残業 ${dur(s.o)} ${note(s)}</p><div class="w"><table><tr><th>日付</th><th>出勤</th><th>退勤</th><th>休憩</th><th>通常</th><th>深夜</th><th>深夜残業</th><th>金額</th><th>印</th>${edit?'<th class="np">操作</th>':''}</tr>${rows(e.id).map(r=>{const z=calc(r),out=r.out&&ymd(r.out)!=ymd(r.in||r.out)?'翌 ':'';
 const mark=!r.in||!r.out?'⚠打刻漏れ':[z.early?'早'+z.early+'分':'',z.late?'遅'+z.late+'分':'',(z.early||z.late)?(r.ok?'承認済':'未加算'):'',r.log.length?'修正':''].join(' ');
 return`<tr><td>${ymd(r.in||r.out).slice(5)}</td><td>${tm(r.in)}</td><td>${out}${tm(r.out)}</td><td>${z.brk}分</td><td>${dur(z.n)}</td><td>${dur(z.g)}</td><td>${dur(z.o)}</td><td>${r.c.type=='h'?(+z.pay.toFixed(2)).toLocaleString():'-'}</td><td>${mark}</td>${edit?`<td class="np">${btn('修正',`rec('${e.id}','${r.id}')`)}${(z.early||z.late)&&r.in&&r.out?btn(r.ok?'承認取消':'承認',`approve('${r.id}')`):''}</td>`:''}</tr>`}).join('')}</table></div></section>`}
function detail(id){const e=emp(id),logs=D.recs.filter(r=>r.eid==id&&ymd(r.in||r.out).startsWith(month)).flatMap(r=>r.log);
 view(nav()+slip(e,true)+rules+`<p class="np">${btn('打刻を追加',`rec('${id}')`)}${btn('明細を印刷・PDF','print()')}${btn('一覧へ','list()')}</p><details class="np"><summary>修正履歴（${logs.length}）</summary>${logs.map(l=>'<small>'+esc(l)+'</small>').join('')}</details>`)}
function allSlips(){view(nav()+people().map(e=>slip(e)+rules).join('')+`<p class="np">${btn('印刷・PDF','print()')}${btn('一覧へ','list()')}</p>`)}
async function approve(id){const r=D.recs.find(r=>r.id==id);r.ok=!r.ok;r.log.push(`${new Date().toLocaleString('ja-JP')} ${ymd(r.in)} 時間外を${r.ok?'承認':'承認取消'}`);await save();detail(r.eid)}
function rec(eid,id){const r=D.recs.find(r=>r.id==id)||{};
 view(`<h2>${esc(emp(eid).name)}さん 打刻の${id?'修正':'追加'}</h2><label>出勤 <input type="datetime-local" id="ri" value="${local(r.in)}"></label><label>退勤 <input type="datetime-local" id="ro" value="${local(r.out)}"></label><label>この日の休憩（分・空欄は通常どおり）<input type="number" id="rb" min="0" value="${r.brk??''}"></label><label>理由（必須）<input id="why"></label>${id?'<label><input type="checkbox" id="rc"> 現在の時給・予定時間で計算し直す</label>':''}${btn('保存',`saveRec('${eid}','${id||''}')`)}${btn('やめる',`detail('${eid}')`)}${id?btn('この記録を削除',`saveRec('${eid}','${id}',1)`):''}`)}
async function saveRec(eid,id,del){let r=D.recs.find(r=>r.id==id);const why=val('#why').trim();
 const i=val('#ri')?+new Date(val('#ri')):null,o=val('#ro')?+new Date(val('#ro')):null;
 if(!why)return alert('理由を入力してください');
 if(del){if(!confirm('削除しますか？'))return}else{
  if(!i)return alert('出勤時刻を入力してください');
  if(o&&(o<=i||o-i>864e5))return alert('退勤は出勤より後、24時間以内にしてください（夜勤は翌日の日付）');
  if(D.recs.some(x=>!x.del&&x.eid==eid&&x.id!=id&&x.in<(o||i+1)&&(x.out||x.in+1)>i))return alert('他の記録と時間が重なっています')}
 const show=(a,b)=>(local(a)||'なし')+'〜'+(local(b)||'なし');
 const text=`${new Date().toLocaleString('ja-JP')} ${del?'削除 '+show(r.in,r.out):(r?'修正 '+show(r.in,r.out):'追加')+' → '+show(i,o)+' 休憩'+(val('#rb')||'通常')} 理由:${why}`;
 if(!r){r={id:uid(),eid,log:[],c:structuredClone(emp(eid))};D.recs.push(r)}
 if(del)r.del=true;else{if($('#rc')?.checked)r.c=structuredClone(emp(eid));if(r.in!==i||r.out!==o)r.ok=false;r.in=i;r.out=o;r.brk=val('#rb')===''?null:+val('#rb')}
 r.log.push(text);await save();detail(eid)}

function staff(){view(nav()+'<h2>従業員</h2>'+live().map(e=>btn(esc(e.name),`empForm('${e.id}')`,'big')).join('')+btn('＋ 従業員を追加','empForm()','big in'))}
const inp=(l,id,v,t='text',x='')=>`<label>${l} <input id="${id}" type="${t}" value="${esc(v)}" ${x}></label>`;
function empForm(id){const e=emp(id)||{name:'',pin:'',st:'09:00',en:'18:00',brk:60,bs:'',type:'h',wage:'',night:'',ns:'22:00',ne:'05:00',os:'',oe:'',ow:'',days:[0,1,2,3,4,5,6].map(d=>({on:d>0&&d<6,st:'',en:''}))};
 view(`<h2>従業員の${id?'編集':'追加'}</h2>${inp('名前','name',e.name)}${inp('暗証番号（4桁）','pin',e.pin,'text','inputmode="numeric" maxlength="4"')}${inp('出勤時間','st',e.st,'time')}${inp('退勤時間','en',e.en,'time')}<p>出勤する曜日（時間が違う日だけ入力）</p>${e.days.map((x,d)=>`<label><input type="checkbox" id="on${d}" ${x.on?'checked':''}> ${'日月火水木金土'[d]} <input type="time" id="s${d}" value="${x.st}">〜<input type="time" id="e${d}" value="${x.en}"></label>`).join('')}${inp('休憩（分）','brk',e.brk,'number','min="0"')}${inp('休憩開始（任意）','bs',e.bs,'time')}<label>給与形態 <select id="type"><option value="h">時給</option><option value="m" ${e.type=='m'?'selected':''}>固定月給</option></select></label>${inp('時給 または 月給（円）','wage',e.wage,'number','min="0"')}${inp('深夜時給（円・割増込み。手当がない人は空欄）','night',e.night||'','number','min="0"')}${inp('深夜の開始','ns',e.ns,'time')}${inp('深夜の終了','ne',e.ne,'time')}<h3>深夜残業（使わない場合は空欄）</h3>${inp('深夜残業の開始','os',e.os||'','time')}${inp('深夜残業の終了','oe',e.oe||'','time')}${inp('深夜残業の時給（円・割増込みの金額）','ow',e.ow||'','number','min="0"')}<p><small>変更は次の打刻から反映します。過去の記録は、修正画面で「計算し直す」を選んだ場合だけ変わります。固定月給の額はすぐ反映されます。</small></p>${btn('保存',`saveEmp('${id||''}')`)}${btn('やめる','staff()')}${id?btn('従業員を削除',`delEmp('${id}')`):''}`)}
async function saveEmp(id){const e={id:id||uid(),name:val('#name').trim(),pin:val('#pin'),type:val('#type')};
 for(const k of['st','en','bs','ns','ne','os','oe'])e[k]=val('#'+k);
 for(const k of['brk','wage','night','ow'])e[k]=+val('#'+k);
 e.days=[0,1,2,3,4,5,6].map(d=>({on:$('#on'+d).checked,st:val('#s'+d),en:val('#e'+d)}));
 if(!e.name||!/^\d{4}$/.test(e.pin)||!e.st||!e.en||e.wage<=0||e.brk<0||e.night<0)return alert('名前、4桁の暗証番号、時間、金額を確認してください');
 if(e.night&&(!e.ns||!e.ne)){e.ns='22:00';e.ne='05:00'}
 if(!e.ow)e.os=e.oe='';
 else if(!(e.os&&e.oe&&e.os!=e.oe&&e.ow>0))return alert('深夜残業の時給を入れる場合は、開始と終了の時間も入力してください');
 const n=D.emps.findIndex(x=>x.id==id);n<0?D.emps.push(e):D.emps[n]=e;await save();staff()}
async function delEmp(id){if(!confirm('削除しますか？過去の勤怠は残ります'))return;emp(id).del=true;await save();staff()}

async function file(name,text,type){const f=new File([text],name,{type});
 try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return true}}catch(x){return false}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();return true}
function csv(){const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const out=[['名前','日付','出勤','退勤','休憩分','通常分','深夜分','深夜残業分','日額','承認','月の支給額','給与形態']];
 for(const e of people()){const s=sum(e),l=rows(e.id);for(const r of l.length?l:[null]){const z=r&&calc(r);
  out.push([e.name,...(r?[ymd(r.in||r.out),local(r.in),local(r.out),z.brk,z.n,z.g,z.o,+z.pay.toFixed(2),r.ok?'済':'']:['','','','','','','','','']),s.pay,s.kind])}}
 file(`kintai-${month}.csv`,'\ufeff'+out.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv')}
function backup(){view(nav()+`<h2>バックアップと復元</h2><p>最終：${D.bk?new Date(D.bk).toLocaleString('ja-JP'):'まだありません'}</p>${btn('バックアップを保存','doBackup()','big in')}<p><small>ファイルには給与と暗証番号が入ります。管理者だけが開ける場所に保存してください。</small></p><label>復元（現在のデータは置き換わります）<input type="file" accept=".json,application/json" onchange="restore(this)"></label><h2>管理者パスワードの変更</h2>${[['p0','今のパスワード'],['p1','新しいパスワード（4文字以上）'],['p2','新しいパスワード（確認）']].map(([i,l])=>`<label>${l} <input type="password" id="${i}"></label>`).join('')}${btn('パスワードを変更','changePw()')}`)}
async function changePw(){const p=val('#p1');
 if(await hash(val('#p0'))!=D.pw)return alert('今のパスワードが違います');
 if(p.length<4||p!=val('#p2'))return alert('新しいパスワードは4文字以上で、同じものを2回入力してください');
 D.pw=await hash(p);await save();backup();alert('パスワードを変更しました')}
async function doBackup(){const old=D.bk;D.bk=Date.now();if(await file(`kintai-backup-${ymd(D.bk)}.json`,JSON.stringify(D),'application/json'))await save();else D.bk=old;backup()}
async function restore(el){try{const x=JSON.parse(await el.files[0].text());
 if(!Array.isArray(x.emps)||!Array.isArray(x.recs)||!x.pw)throw 0;
 if(!confirm('現在のデータを置き換えますか？'))return;D=x;await save();alert('復元しました');home()}catch{alert('このファイルは復元できません')}}

// 管理画面などは3分操作がなければ最初に戻る
for(const t of['click','input','touchstart'])addEventListener(t,()=>{clearTimeout(idle);idle=setTimeout(home,180000)});
const q=indexedDB.open('kintai',1);
q.onupgradeneeded=()=>q.result.createObjectStore('s');
q.onerror=()=>view('データを開けません。アプリを開き直してください');
q.onsuccess=()=>{idb=q.result;const g=idb.transaction('s').objectStore('s').get('d');g.onsuccess=()=>{D=g.result||D;home()}};
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
