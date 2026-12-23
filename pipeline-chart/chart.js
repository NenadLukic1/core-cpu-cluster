/* Instruction Pipeline Diagram page: a Konata-style chart (https://github.com/shioyadan/Konata) of the RVV memcpy loop.
   Used by pipeline-chart/index.html (V2) and v3/pipeline-chart/index.html (V3).
   Data: memcpy-data.js (window.XS_PIPE), written by a script from simulation output; the cycle values are never edited.
   Four charts exist: r2 and r3 = the V2 and V3 designs (RTL, simulated with Verilator), v2 and v3 = XiangShan's GEM5 models.

   ---------------- notes.js format (window.XS_PIPE_NOTES) ----------------
   {
    watch: [{                         // "What to look for": one card each; a click marks the rows and cycles and scrolls there
      title:  'text',                 // plain text
      text:   'HTML',                 // trusted HTML from this site (b, i, code, a)
      br:     'r2' | 'r3' | 'v2' | 'v3', // the chart it is about; listed only while that chart is shown
      run:    'warm' | 'cold' | null, // the run it is about; a click switches to that run. null: any run
      rows:   [2, 3, ...],            // row indices in program order: the index in XS_PIPE.traces[br][run].rows
                                      //   r3, v2, v3 (86 rows): 0 = mv; trip k = 1-4: 21*k-20 = vsetvli, then 8 vle8 pieces,
                                      //   8 vse8 pieces, add, add, sub, bnez; 85 = ret
                                      //   r2 (98 rows): 0 = mv; trip k: 24*k-23 = vsetvli (2 rows), then the vle8 address row
                                      //   and 8 pieces, the vse8 address row and 8 pieces, add, add, sub, bnez; 97 = ret
      cycles: [from, to]              // first and last cycle marked, both included; cycle 0 = fetch of the mv. null: no cycles
    }],
    trust: [{                         // "How far to trust this"
      title: 'text', text: 'HTML',
      br:    'r2' | 'r3' | 'v2' | 'v3' | 'gem5' (either model) | 'rtl' (both designs together) | 'u' (own code) | null (always),
      ub:    'v2' | 'v3',             // optional, with br 'u': only when the code ran on that design
      src:   [['link text', 'href'], ...]   // optional
    }]
   }

   ---------------- URL parameters ----------------
   run=cold       the 1st copy (default: warm: the 12th copy in the RTL, the 4th in the models)
   m=gem5 | both  the GEM5 model, or both charts (default: the RTL)
   g=0            every piece on its own row (default: the whole loop, the 8 pieces of each vle8 / vse8 as lanes in one row)
   z=fit | 3..28  pixels per cycle (default: whole loop: fit; every piece: fits when there is room, else 12)
   r=0..85  c=N   selected row (index as above) and cycle, in a GEM5 chart; rr=0..97 (V2) or 0..85 (V3) in the RTL chart
   m=user         the user's own code (own.js keeps the last result in this browser tab)
   Compare is not in the URL: it is the site-wide switch (localStorage 'xs-compare', event 'xs-compare' from compare.js). */
(function(){
'use strict';
const P=window.XS_PIPE,NT=window.XS_PIPE_NOTES||{},CFG=window.XS_PIPECFG||{},BR=CFG.br==='v3'?'v3':'v2',OT=BR==='v3'?'v2':'v3',SITE=CFG.site||'../';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=h=>{h=String(h||'');return /^https?:\/\//i.test(h)||/^[\w.\/#?=&%-]+$/.test(h)?h:'#'};
const GB=b=>b==='u'?P.user&&P.user.design||BR:b==='v3'||b==='r3'?'v3':'v2',RB=BR==='v3'?'r3':'r2',RO=BR==='v3'?'r2':'r3';
/* GB: the guide branch of a chart (the user's own log says which design it is from). RB, RO: the RTL charts of this and of the other branch */
const RTL=b=>b==='r2'||b==='r3'||b==='u';                 /* u: the user's own code, simulated on the V2 or V3 RTL */
const R3L=b=>b==='r3'||b==='u'&&GB(b)==='v3';             /* a chart of the V3 RTL */
const brN=b=>S.cmp?GB(b).toUpperCase():RTL(b)?'RTL':'GEM5',full=b=>GB(b).toUpperCase()+(RTL(b)?' design (RTL)':' GEM5 model');
const XS='https://github.com/OpenXiangShan/XiangShan/';
const GH='https://github.com/OpenXiangShan/GEM5/';

/* ---------- stages, in pipeline order; w8: the instruction mostly waits here (drawn as an outline) ---------- */
const ST=[
 ['f','Fetch and instruction buffer','Fetched, or waiting in the instruction buffer.',1],
 ['d','Decode','In decode.',0],
 ['r','Rename','In rename.',0],
 ['D','Dispatch queue','In the dispatch queue.',0],
 ['i','Issue queue','Waiting in an issue queue until its sources are ready and it is selected.',1],
 ['a','Issue arbitration (og0)','Selected to issue. In the V2 model it also competes for register read ports here; the V3 config turns that off.',0],
 ['g','Register read (og1, og2)','Reading its source registers.',0],
 ['e','In the functional unit','Executing. For a load this includes the cache access.',0],
 ['b','Bypass','The cycle before writeback, when the result can be bypassed.',0],
 ['w','Written back, waiting','Done, and waiting for older instructions to commit.',1],
 ['c','Commit','Leaves the ROB.',0]];
/* what the letters mean in the RTL trace, where that differs */
const RT={f:'Sent to the instruction buffer, or waiting in it.',d:'At the decoder: decoded, or waiting for its turn.',r:'At rename or dispatch, until it enters an issue queue.',a:'Selected for the first time and competing for register read ports.',
 e:'Executing. For a vector load or store: in the load or store pipe, then in the merge buffer.',b:'The result leaves the unit and can be bypassed.',g:'Reading its source registers. A vector load or store then also passes the split buffer.'};
/* V3: register read is part of a; a store row shows the address half of the store */
const R3={a:'Selected for the first time, then reading its registers. The register-read stage (g) of this trace names the wrong instruction, so it is left out.',e:'Executing. For a vector load: in the load pipe. For a store: its address is in the store pipe.'};
const STX=(b,k)=>R3L(b)&&R3[k]||RTL(b)&&RT[k]||ST[SI[k]][2];
const SI={};ST.forEach((s,i)=>SI[s[0]]=i);
const WAIT={f:1,i:1,w:1};
/* one word per stage for the legend above the chart */
const LN={f:'fetch',d:'decode',r:'rename',D:'dispatch',i:'queue',a:'issue',g:'read regs',e:'execute',b:'bypass',w:'done',c:'commit'};
/* shorter names for the table in the panel */
const SN={f:'Fetch, buffer',a:'Issue arbitration',g:'Register read',e:'Functional unit',w:'Written, waiting'};
/* the blocks shown for one row: a stage lasts until the next recorded one; of two entered in the same cycle the later wins; commit takes one cycle */
/* in time order: in V3 the data part of a store can be written back before its address part enters the store pipe */
function segs(at){const by=[];for(const [k,t] of ST.map(s=>[s[0],at[s[0]]]).filter(s=>s[1]!=null).sort((p,q)=>p[1]-q[1])){const l=by[by.length-1];if(l&&l.x===t)l.k=k;else by.push({k,x:t})}
 by.forEach((s,i)=>s.d=i+1<by.length?by[i+1].x-s.x:1);return by}
const SEG={};for(const b of ['r2','r3','v2','v3']){SEG[b]={};for(const r of ['warm','cold'])SEG[b][r]=P.traces[b][r].rows.map(x=>segs(x.at))}
const last=(b,r)=>(P.traces[b][r].total||P.traces[b][r].cycles)-1;

/* ---------- rows ---------- */
const KIND=['mv','vset','vl','vs','alu','alu','alu','br','br'];
const KN={mv:'mv',vset:'vsetvli',...(BR==='v2'?{va:'address micro-ops'}:{}),vl:'vle8.v',vs:'vse8.v',alu:'add, sub',br:'bnez, ret'};
const src=n=>P.src[n].replace(/ +/g,' ');
const PT={0:'t0',1:'vl',addr:'address'};
const txt=r=>r.text||src(r.n),grp=r=>r.text?r.uops>2:!!r.uops;
const label=r=>txt(r)+(r.uops?` [${r.uop+1}/${r.uops}]`:r.part!=null?` [${PT[r.part]}]`:'');
const kind=r=>r.kind?r.kind:r.part==='addr'?'va':KIND[r.n];
/* the vse8 piece that stores the data of a vle8 piece, and back: same loop trip, same register, in the same loop trip */
const pairOf=(b,r)=>{if(b==='u')return null;const x=rowsOf(b)[r],d=b==='r2'?9:8;return x.uop==null?null:x.n===2?r+d:r-d};
/* the row of chart b2 that shows the same work as row r of chart b1; null: that chart has no such row */
function mapRow(b1,r,b2,run){if(b1===b2)return r;if(b1==='u'||b2==='u')return null;const x=P.traces[b1][run||S.run].rows[r],i=P.traces[b2][run||S.run].rows.findIndex(y=>y.n===x.n&&y.iter===x.iter&&y.uop===x.uop&&(x.part===y.part||x.n===1));return i<0?null:i}
const where=r=>r.text?r.sec:r.iter?`loop trip ${r.iter} of 4`:r.n===0?'before the loop':'after the loop';

/* ---------- links into the guide: branch, kind of instruction, stage -> [[text, page]] (paths from the branch root) ---------- */
const cb=(b,u)=>`core-blocks/index.html?b=${b}`+(u?`&u=${u}`:''),sg=(s,q)=>`scheduler-guide/index.html?s=${s}`+(q?`&q=${q}`:'');
function links(b,kind,st){
 /* own code: instructions the guide has no exact route for get the general pages only */
 if(kind==='x'||kind==='ld'||kind==='st')switch(st){
  case 'd':case 'r':return [];
  case 'D':case 'i':case 'a':case 'g':return [['Scheduler overview',sg('overview')]];
  case 'b':return [['Scheduler overview: bypass network',sg('overview')]];
  case 'e':return kind==='ld'?[['Load pipes: cache answer',cb('ld','s2')],['L1 data cache',cb('dc','ldp')]]:kind==='st'?[['Store pipes: address to the store queue',cb('st','s1')],['Store queue',cb('lsq','sq')]]:[];
  case 'w':return [['ROB: writeback',cb('rob','wb')]];
  case 'c':return [['ROB: commit',cb('rob','cmt')]].concat(kind==='st'?[['Store buffer, after commit',cb('lsq','sbuf')]]:[])}
 const v3=GB(b)==='v3',mem=kind==='vl'||kind==='vs',iq=kind==='vset'||kind==='va'?(v3?['Int IQ3',sg('iq','int3')]:['Int IQ2',sg('iq','int2')]):kind==='vl'?(v3?['Load queue LDU0, one of 3',sg('iq','ldu0')]:['Vector memory queue VLSU0, one of 2',sg('iq','vlsu0')]):kind==='vs'?(v3?['Store-address queue STA0, one of 2',sg('iq','sta0')]:['Vector memory queue VLSU0, one of 2',sg('iq','vlsu0')]):[`Int IQ0, one of ${kind==='br'?3:v3?6:4} it can use`,sg('iq','int0')];
 const sch=mem?(v3?['Integer scheduler, which holds the memory queues',sg('int')]:['Memory scheduler',sg('mem')]):['Integer scheduler',sg('int')];
 switch(st){
 case 'f':return [['Instruction buffer',cb('ibuf','store')],['ICache and fetch unit',cb('ic','mp')],['Fetch target queue',cb('ftq','send')]];
 case 'd':return [kind==='vset'||kind==='va'?(v3?['Decode: vset decoder',cb('dec','vset')]:['Decode: complex decoder',cb('dec','comp')]):mem?(v3?['Decode: vector channel',cb('dec','vec')]:['Decode: complex decoder',cb('dec','comp')]):['Decode: simple '+(v3?'channel':'decoders'),cb('dec','du')]];
 case 'r':return [kind==='mv'?['Rename: move elimination',cb('ren','me')]:mem||kind==='va'?['Rename: vector rename',cb('ren','vecRat')]:['Rename: integer rename',cb('ren','intRat')]];
 case 'D':return [['Scheduler overview: dispatch',sg('overview')]];
 case 'i':{const l=[iq];if(kind==='vs'&&v3)l.push(['Store-data queue VSTD0, one of 2',sg('iq','vstd0')]);l.push(sch);return l}
 case 'a':return [[sch[0]+': queues and DataPath',sch[1]],['Wakeup and select, cycle by cycle',sg(mem&&!v3?'mem':'int')+'#wake']];
 case 'g':return [[sch[0]+': queues and DataPath',sch[1]]].concat(kind==='vs'&&v3?[['Vector register reads',cb('vecx','vrf')]]:mem?[]:[['Integer units: operand sources',cb('intx','byp')]]);
 case 'e':return kind==='va'?[['Integer units: BJU2, with the int-to-vector unit',cb('intx','BJU2')]]:kind==='vset'?[v3?['Integer units: ALU3, with the vset unit',cb('intx','ALU3')]:['Integer units: BJU2, with the vset units',cb('intx','BJU2')]]:
  kind==='vl'?(v3?[]:[['Vector load/store: load pipes',cb('vls','ldu')]]).concat([['Load pipes: cache answer',cb('ld','s2')],['L1 data cache',cb('dc','ldp')]]):
  kind==='vs'?[v3?['Store pipes: vector store data',cb('st','vstd')]:['Vector load/store: store pipes',cb('vls','stu')],['Store pipes: address to the store queue',cb('st','s1')],['Store queue',cb('lsq','sq')]]:
  [kind==='br'?['Integer units: BJU0, one of 3 for branches',cb('intx','BJU0')]:[`Integer units: ALU0, one of ${v3?6:4}`,cb('intx','ALU0')]];
 case 'b':return mem?[['Scheduler overview: bypass network',sg('overview')]]:[['Integer units: operand sources',cb('intx','byp')]];
 case 'w':return [['ROB: writeback',cb('rob','wb')]].concat(kind==='vl'&&!v3?[['Vector load/store: load merge buffer',cb('vls','vlmb')]]:[]);
 case 'c':return [['ROB: commit',cb('rob','cmt')]].concat(kind==='vs'?[['Store buffer, after commit',cb('lsq','sbuf')]]:[]);
 }return []}
const broot=b=>GB(b)===BR?'../':b==='v3'?'../v3/':'../../';
const linkUL=(b,l)=>l.length?`<ul class="glk">${l.map(([t,h])=>`<li><a href="${broot(b)+h}">${esc(t)} ›</a></li>`).join('')}</ul>`:'';
window.XS_PIPELINKS={links,kinds:Object.keys(KN),stages:ST.map(s=>s[0])};   /* for tests */

/* ---------- state ---------- */
const Q=new URLSearchParams(location.search);
const S={run:Q.get('run')==='cold'?'cold':'warm',m:Q.get('m')==='gem5'?'gem5':Q.get('m')==='both'?'both':'rtl',g:Q.get('g')!=='0',z:null,cmp:false,sel:null,st:null,note:null,src:null,hov:null};
{const z=Q.get('z');if(z==='fit')S.z='fit';else if(z!=null&&+z>=3&&+z<=28)S.z=+z;
 try{S.cmp=localStorage.getItem('xs-compare')==='1'}catch(e){}
 /* a row number of the other kind of chart is translated; its cycle is dropped */
 for(const [k,b] of [['r',BR],['rr',RB]]){const r=Q.get(k),M=main();if(S.sel||r==null||!/^\d+$/.test(r)||+r>=P.traces[b][S.run].rows.length)continue;const c=Q.get('c'),same=(k==='rr')===RTL(M),q=same?+r:mapRow(b,+r,M);
  if(q!=null)S.sel={b:M,r:q,c:same&&c!=null&&/^\d+$/.test(c)?clampC(M,q,+c):null}}}
function clampC(b,r,c){const g=SEG[b][S.run][r],e=g[g.length-1];return Math.max(g[0].x,Math.min(c,e.x+e.d-1))}
function setURL(){try{const u=new URL(location.href),p=u.searchParams,put=(k,v)=>v==null?p.delete(k):p.set(k,v);
 put('run',S.run==='cold'?'cold':null);put('g',S.g?null:'0');put('z',S.z==null?null:S.z==='fit'?'fit':String(+S.z.toFixed(2)));put('m',S.m==='rtl'?null:S.m);const M=S.sel&&S.sel.b!=='u'?S.sel.b:null;put('r',M&&!RTL(M)?S.sel.r:null);put('rr',M&&RTL(M)?S.sel.r:null);put('c',M&&S.sel.c!=null?S.sel.c:null);
 history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}}
/* Compare (V2 with V3) shows the two designs, or the two models; never a design next to the model of the other branch */
function shown(){return S.cmp?(S.m==='gem5'?[BR,OT]:[RB,RO]):S.m==='user'?['u']:S.m==='rtl'?[RB]:S.m==='both'?[RB,BR]:[BR]}
function main(){return shown()[0]}
const two=()=>shown().length>1,copy=b=>b==='u'?(S.run==='cold'?'first run':'last run'):S.run==='cold'?'1st copy':RTL(b)?'12th copy':'4th copy';
/* keep the selection when the chart it was made in goes away */
function rebase(){if(S.sel&&!shown().includes(S.sel.b)){const M=main(),q=mapRow(S.sel.b,S.sel.r,M);S.sel=q==null?null:{b:M,r:q,c:S.sel.c==null?null:clampC(M,q,S.sel.c)};S.selK=null}
 if(S.note&&!forMe(S.note))S.note=null}
const rowsOf=b=>P.traces[b][S.run].rows;
const segAt=(b,r,c)=>c==null?null:SEG[b][S.run][r].find(s=>c>=s.x&&c<s.x+s.d)||null;

/* ---------- drawing ---------- */
const zoom=$('#zoom'),pread=$('#pread'),panel=$('#panel'),fig=$('#zfig');
const N=()=>Math.max(...shown().map(b=>P.traces[b][S.run].cycles));
let cw=12;
const segHTML=(b,r,s,l)=>`<span class="s s-${s.k}${WAIT[s.k]?' w8':''}" id="x-${b}-${r}-${s.k}" role="gridcell" aria-label="${esc(ST[SI[s.k]][1])}, ${s.d>1?`cycles ${s.x} to ${s.x+s.d-1}`:'cycle '+s.x}" data-r="${r}" data-k="${s.k}" data-x="${s.x}" data-d="${s.d}" style="--x:${s.x};--d:${s.d}${l==null?'':';--l:'+l}">${s.k.repeat(s.d)}</span>`;
const lab=r=>{const t=r.text?r.text:r.n===1?src(1).split(', ').slice(0,2).join(', '):src(r.n),i=t.indexOf(' ');return i<0?esc(t):`${esc(t.slice(0,i))}<span class="op">${esc(t.slice(i))}</span>`};
/* printed once: in the chart's header, or above both charts with Compare on */
const design=b=>{const k=b==='u'?'r'+GB(b)[1]:b;return `<a href="${XS}tree/${P.rtl[k]}">XiangShan ${P.rtl[k].slice(0,8)}</a>, ${P.rtlcfg[k]}`};
const honest=()=>(RTL(main())?`<p class="hon">${two()&&!S.cmp?'<b>RTL:</b> ':''}The real ${S.cmp?'designs':GB(main()).toUpperCase()+' design'}, simulated clock by clock with Verilator. ${order().filter(RTL).map(b=>(S.cmp?brN(b)+': ':'')+design(b)).join('; ')}. The memory behind the caches is a simple model.${shown().some(R3L)?' The register-read stage (g) is left out of the V3 chart, because its log is faulty: <a href="#trust">why</a>.':''}</p>`:'')+(shown().some(b=>!RTL(b))?`<p class="hon">${S.m==='both'&&!S.cmp?'<b>GEM5:</b> ':''}Simulated with XiangShan's GEM5 model of Kunminghu, not the RTL. Cycle counts are approximate. <a href="${GH}tree/${P.commit}">GEM5 ${P.commit.slice(0,8)}</a>, ${shown().filter(b=>!RTL(b)).map(b=>`<a href="${GH}blob/${P.commit}/${P.configs[b]}">${P.configs[b]}</a>`).join(', ')}.</p>`:'');
function chart(b){const R=rowsOf(b),G=SEG[b][S.run];let h='',it=null;
 for(let i=0;i<R.length;i++){const r=R[i];
  if(r.text){if(r.sk!==it){it=r.sk;if(it||r.loops)h+=`<div class="ptr" role="presentation"><span>${esc(r.sec[0].toUpperCase()+r.sec.slice(1))}</span></div>`}}
  else if(r.iter!==it){it=r.iter;if(it||!S.g)h+=`<div class="ptr" role="presentation"><span>${it?`Loop trip ${it}`:i?'After the loop':'Before the loop'}</span></div>`}
  if(S.g&&grp(r)){const n=r.uops,u=r.text?' style="height:'+Math.max(34,n*4+2)+'px;--lh:'+Math.max(4,32/n)+'px"':'',w=r.text?'micro-ops':'pieces',g=G.slice(i,i+n),rep=R.slice(i,i+n).some(x=>x.replay);
   h+=`<div class="pr g" role="row" data-r="${i}" data-n="${n}"${u}><div class="pl" role="rowheader" title="${esc(txt(r))}, ${n} ${w}">${lab(r)}<em>${n} ${w}${rep?' <u>↻</u>':''}</em></div><div class="pt" role="presentation">${g.map((x,l)=>x.map(s=>segHTML(b,i+l,s,l)).join('')).join('')}</div></div>`;i+=n-1;continue}
  h+=`<div class="pr" role="row" data-r="${i}"><div class="pl" role="rowheader" title="${esc(label(r))}">${r.replay?'<u title="replayed">↻</u>':''}${lab(r)}${r.uops?` <em>[${r.uop+1}/${r.uops}]</em>`:r.part!=null?` <em>[${PT[r.part]}]</em>`:''}</div><div class="pt" role="presentation">${G[i].map(s=>segHTML(b,i,s)).join('')}</div></div>`}
 return `<div class="pc" data-br="${b}"><div class="phead"><p><b>${b==='u'?'Your code on the':'Kunminghu'} ${full(b)}, ${S.run} (${copy(b)}):</b> ${last(b,S.run)} cycles from first fetch to last commit.</p>${P.traces[b][S.run].cut?`<p><b>Only the first ${R.length.toLocaleString('en')} of ${P.traces[b][S.run].cut.toLocaleString('en')} rows are drawn.</b> The Konata log has all of them; or use a smaller size.</p>`:''}
${two()?'':honest()}</div>
<div class="psw"><div class="ps" tabindex="0" role="grid" aria-readonly="true" aria-label="Pipeline chart, ${full(b)}, ${S.run} run. Arrow keys move, plus and minus zoom." data-br="${b}"><div class="pi"><div class="prul" aria-hidden="true"><div class="co">Cycle</div><div class="tk"></div></div>${h}</div></div></div></div>`}
function draw(keep){const old=keep&&$('.ps'),sc=old?[old.scrollLeft,old.scrollTop]:null;
 {const k=new Set(shown().flatMap(b=>SEG[b][S.run].flatMap(x=>x.map(s=>s.k))));for(const b of $$('#pleg button')){b.hidden=!k.has(b.dataset.k)&&b.dataset.k!=='b';if(b.hidden&&S.st===b.dataset.k)S.st=null}}   /* no key for a stage that these charts do not have */
 fig.classList.toggle('cmp',two());fig.classList.toggle('grpd',S.g);fig.classList.toggle('big',main()==='u'&&rowsOf('u').length>60);
 const Lx=b=>last(b,S.run),how='<a href="#trust">How far to trust this</a>';
 zoom.innerHTML=(S.cmp&&RTL(main())?`<div class="pcaut"><p><b>The same program on both real designs.</b> V2 needs ${Lx('r2')} cycles, V3 needs ${Lx('r3')}. <span class="more">Each runs in its own full-size configuration, so cache sizes differ too. This is one small loop, not a general speed ratio. </span>${how}</p></div>${honest()}`:S.cmp?`<div class="pcaut"><p><b>These charts compare two models, not two chips.</b> The models need ${Lx('v2')} (V2) and ${Lx('v3')} (V3) cycles, the real designs ${Lx('r2')} and ${Lx('r3')}. ${how}</p></div>${honest()}`:two()?`<div class="pcaut"><p><b>The same ${BR.toUpperCase()} core, the same program.</b> The real design needs ${Lx(RB)} cycles, the GEM5 model ${Lx(BR)}. The model differs from the real design in several ways. ${how}</p></div>${honest()}`:'')+shown().map(chart).join('');
 for(const p of $$('.ps')){p.addEventListener('scroll',()=>{for(const q of $$('.ps'))if(q!==p){if(q.scrollLeft!==p.scrollLeft)q.scrollLeft=p.scrollLeft;if(q.scrollTop!==p.scrollTop)q.scrollTop=p.scrollTop}},{passive:true})}
 size();if(sc)for(const p of $$('.ps')){p.scrollLeft=sc[0];p.scrollTop=sc[1]}
 mark()}
function fitW(){const p=$('.ps');if(!p)return 12;const l=parseFloat(getComputedStyle(p).getPropertyValue('--lab'))||206;return Math.max(3,(p.clientWidth-l-2)/N())}
const isFit=()=>S.z==='fit'||S.z==null&&(S.g||fitW()>=9);
/* with Compare on, both charts share what is left of the window height */
function heights(){const ps=$$('.ps');if(!two()){fig.style.removeProperty('--mh');return}
 fig.style.setProperty('--mh',Math.max(S.g?170:Math.min(innerHeight*.46,460),Math.floor((innerHeight-(fig.offsetHeight-ps.reduce((a,p)=>a+p.offsetHeight,0)-$('#pleg2').offsetHeight)-(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)-4)/2))+'px')}
function size(){const f=fitW(),n=N();cw=S.z==='fit'||S.z==null&&S.g?f:S.z==null?(f>=9?Math.min(f,28):12):S.z;
 const fs=Math.max(6,Math.min(13,cw*1.05)),lt=cw>=5.5,step=cw*5>=24?5:n>2000?50:10;
 for(const p of $$('.ps')){p.style.setProperty('--cw',cw+'px');p.style.setProperty('--n',n);p.style.setProperty('--fs',fs+'px');p.classList.toggle('nolet',!lt);
  let t='';for(let c=0;c<n;c+=step)if((n-c)*cw>=(c>9?19:12))t+=`<span style="--x:${c}">${c}</span>`;p.querySelector('.tk').innerHTML=t}
 $('#zout').disabled=cw<=3.01;$('#zin').disabled=cw>=27.9;$('#zfit').setAttribute('aria-pressed',String(isFit()));heights();
 $('#legz').textContent=lt?'':'Zoom in to see the letters.'}
/* zoom around the middle of the view (or the selected cell) */
function setZoom(z){const p=$('.ps'),l=p.querySelector('.co').offsetWidth,vw=p.clientWidth-l;let mid=(p.scrollLeft+vw/2)/cw,at=vw/2;
 if(S.sel&&S.sel.c!=null){const x=(S.sel.c+.5)*cw-p.scrollLeft;if(x>0&&x<vw){mid=S.sel.c+.5;at=x}}
 S.z=z;size();p.scrollLeft=mid*cw-at;mark();setURL()}
/* Fit, and back to the place it was pressed from */
let back=0;function toggleFit(){const p=$('.ps');if(!isFit()){back=p.scrollLeft;setZoom('fit');return}
 const keep=S.sel&&S.sel.c!=null;setZoom(Math.min(28,Math.max(12,fitW()*1.25)));if(!keep)p.scrollLeft=back}
const step=k=>setZoom(Math.max(3,Math.min(28,cw*k)));

/* ---------- marks: selected row and cell, source line, note ---------- */
const rowEl=(p,r)=>p.querySelector(`.pr[data-r="${r}"]`)||[...p.querySelectorAll('.pr.g')].find(e=>r>=+e.dataset.r&&r<+e.dataset.r+ +e.dataset.n);
/* the line from a load piece (enters w) to the store piece that stores its data (enters a). Not in r3: there a is the store address, which does not wait for the data */
function link(p,b,l,t){const y=(r,k)=>{const e=document.getElementById(`x-${b}-${r}-${k}`);return e&&[rowEl(p,r).offsetTop+e.offsetTop,e.offsetHeight]},A=y(l,'w'),Z=y(t,'a');if(!A||!Z)return;
 const L=p.querySelector('.co').offsetWidth,x1=L+rowsOf(b)[l].at.w*cw+1,x2=L+rowsOf(b)[t].at.a*cw+Math.min(cw/2,6),y1=A[0]+A[1]/2,y2=Z[0]-1,m=(y1+y2)/2,d=`M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2-4}`;
 p.firstElementChild.insertAdjacentHTML('beforeend',`<svg class="plink" aria-hidden="true" width="1" height="1"><path class="h" d="${d}"/><path d="${d}"/><path class="a" d="M${x2-4} ${y2-6}h8l-4 6.5z"/><circle cx="${x1}" cy="${y1}" r="3"/></svg>`)}
function mark(){const x=S.note,hl=new Set(x?x.rows||[]:[]);
 if(S.st)zoom.dataset.st=S.st;else delete zoom.dataset.st;
 for(const p of $$('.ps')){const b=p.dataset.br,mine=x&&(!x.br||x.br===b),pi=p.firstElementChild;
  const sr=S.sel?mapRow(S.sel.b,S.sel.r,b):null,pr=sr==null?null:pairOf(b,sr);
  p.querySelectorAll('.pcur,.pband,.now,.plink').forEach(e=>e.remove());p.removeAttribute('aria-activedescendant');
  for(const e of p.querySelectorAll('.pr')){const r=+e.dataset.r,n=+e.dataset.n||1;let on=false;if(mine)for(let i=0;i<n;i++)on=on||hl.has(r+i);
   const R=rowsOf(b)[r];e.classList.toggle('hl',on||S.src===R.n);
   /* a note about some of the lanes in a grouped row: the others are faded */
   if(n>1){let k=0;if(on)for(let i=0;i<n;i++)k+=hl.has(r+i);for(const x of e.querySelectorAll('.s'))x.classList.toggle('dim',on&&k<n&&!hl.has(+x.dataset.r))}
   e.classList.toggle('pair',pr!=null&&pr>=r&&pr<r+n);const s=sr!=null&&sr>=r&&sr<r+n;e.classList.toggle('on',s);if(s)e.setAttribute('aria-selected','true');else e.removeAttribute('aria-selected')}
  const tk=(c,cls,d)=>{const e=document.createElement('span');e.className=cls;e.style.setProperty('--x',c);if(d)e.style.minWidth=`calc(${d}*var(--cw))`;e.textContent=d?`${c}–${c+d-1}`:c;p.querySelector('.tk').appendChild(e)};
  if(mine&&x.cycles){const [a,z]=x.cycles,e=document.createElement('div');e.className='pband';e.style.left=`calc(var(--lab) + ${a}*var(--cw))`;e.style.width=`calc(${z-a+1}*var(--cw))`;pi.appendChild(e)}
  if(pr!=null&&b!=='r3')link(p,b,Math.min(sr,pr),Math.max(sr,pr));
  if(S.sel){const {r,c}=S.sel;/* in the other chart: the same row; the cell only in the chart that was used */
   if(b===S.sel.b&&c!=null){const s=segAt(b,r,c);tk(c,'now');
    if(s){const el=document.getElementById(`x-${b}-${r}-${s.k}`),ro=rowEl(p,r);p.setAttribute('aria-activedescendant',el.id);
     const e=document.createElement('div');e.className='pcur';e.style.left=`calc(var(--lab) + ${c}*var(--cw) - 1px)`;e.style.width='calc(var(--cw) + 2px)';e.style.top=ro.offsetTop+el.offsetTop-2+'px';e.style.height=el.offsetHeight+4+'px';pi.appendChild(e)}}}}
 for(const e of $$('#pcode button[data-n]'))e.classList.toggle('on',S.sel?rowsOf(S.sel.b)[S.sel.r].n===+e.dataset.n:S.src===+e.dataset.n);
 for(const e of $$('#pleg button'))e.setAttribute('aria-pressed',String(S.st===e.dataset.k));
 for(const e of $$('#watchL button'))e.setAttribute('aria-pressed',String(!!x&&WL[+e.dataset.i]===x))}
function reveal(b,r,c0,c1){const p=$(`.ps[data-br="${b}"]`);if(!p)return;const e=rowEl(p,r);if(!e)return;const top=24,l=p.querySelector('.co').offsetWidth;
 let y=e.offsetTop,h=e.offsetHeight;if(y-top-22<p.scrollTop)p.scrollTop=y-top-22;else if(y+h+8>p.scrollTop+p.clientHeight)p.scrollTop=y+h+8-p.clientHeight;
 if(c0!=null){const a=c0*cw,z=(c1==null?c0:c1)*cw+cw,vw=p.clientWidth-l;if(a<p.scrollLeft||z-a>vw)p.scrollLeft=Math.max(0,a-cw);else if(z>p.scrollLeft+vw)p.scrollLeft=z-vw+cw}}
/* the whole-loop chart has no scroll bar of its own, so the page scrolls when a row is outside the window */
function pageTo(b,r){const p=$(`.ps[data-br="${b}"]`),e=p&&rowEl(p,r);if(!e)return;const q=e.getBoundingClientRect(),t=pread.offsetHeight+26,k=q.top<t?q.top-t:q.bottom>innerHeight-8?q.bottom-innerHeight+8:0;if(k)scrollBy({top:k,behavior:'instant'})}

/* ---------- one line under the chart ---------- */
function say(b,r,c){const R=rowsOf(b)[r],s=segAt(b,r,c);return `${two()?brN(b)+' · ':''}${esc(label(R))} · ${where(R)}`+(c==null||c<0?'':` · cycle ${c}`+(s?` · <b>${s.k}</b> ${esc(ST[SI[s.k]][1])}${s.d>1?`, cycle ${c-s.x+1} of ${s.d}`:''}${R.replay&&s.k==='g'?' (includes a first try that was not recorded)':''}`:''))}
const TOUCH=matchMedia('(hover:none)').matches;
function readout(h){pread.innerHTML=h?say(h.b,h.r,h.c):S.sel?say(S.sel.b,S.sel.r,S.sel.c):S.note?'Note: '+esc(S.note.title):S.st?`<b>${S.st}</b> ${esc(ST[SI[S.st]][1])}`:TOUCH?'Tap a cell.':'Hover over or select a cell.'}

/* ---------- the details panel ---------- */
const key=k=>`<span class="s k s-${k}${WAIT[k]?' w8':''}" aria-hidden="true">${k}</span>`;
/* V2 before V3, RTL before the model */
function order(){return shown().slice().sort()}
function stageRows(b,r,cur){const bs=order(),G=S.g&&!two()&&grp(rowsOf(b)[r])&&rowsOf(b)[r].uops,R0=rowsOf(b)[r],f=R0.uops?r-R0.uop:r;
 let h=`<table class="pst"><thead><tr><th scope="col">Stage</th>`+(two()?bs.map(x=>`<th scope="col">${brN(x)} in at</th><th scope="col">Cycles</th>`).join(''):`<th scope="col">Entered</th><th scope="col">Cycles</th>`+(G?'<th scope="col">All '+G+' enter</th>':''))+'</tr></thead><tbody>';
 for(const s of ST){const k=s[0],c=(two()?bs:[b]).map(x=>{const q=mapRow(b,r,x);if(q==null)return ['–',null];const at=rowsOf(x)[q].at,g=SEG[x][S.run][q].find(y=>y.k===k);if(at[k]==null)return ['–',null];return [at[k],g?g.d:0]});
  if(c.every(x=>x[1]===null)&&k==='D')continue;
  const own=rowsOf(b)[r].at[k]!=null;
  h+=`<tr${cur===k?' class="on"':''}><th scope="row"><button type="button" data-go="${k}"${own?'':' disabled'}${cur===k?' aria-current="true"':''}>${key(k)}${esc(SN[k]||s[1])}</button></th>`+c.map(x=>x[1]===null?`<td class="no" colspan="2">not recorded</td>`:`<td>${x[0]}</td><td${x[1]?'':' class="no"'}>${x[1]}</td>`).join('');
  if(G){const v=[];for(let i=f;i<f+G;i++){const t=rowsOf(b)[i].at[k];if(t!=null)v.push(t)}const a=Math.min(...v),z=Math.max(...v);h+=`<td>${v.length?a===z?a:`${a}–${z}`:'–'}</td>`}
  h+='</tr>'}
 return h+'</tbody></table>'}
/* load piece <-> store piece: the micro-ops of one trip name the same register */
function dataLine(b,r){const q=pairOf(b,r);if(q==null)return '';const ld=q>r,R=rowsOf(b),v=RTL(b)?'v'+R[r].uop:R[r].gem5.split(/[ ,]+/)[1],l=ld?r:q,t=ld?q:r;
 const w=order().map(x=>{const a=rowsOf(x)[mapRow(b,l,x)].at.w,z=rowsOf(x)[mapRow(b,t,x)].at.a;if(x==='r3')return `${two()?brN(x)+': l':'L'}oad written back in ${a}. The store issues its address in ${z}, without waiting for the data; when the data follows is not recorded.`;return `${two()?brN(x)+': l':'L'}oad written back in ${a}, store issues in ${z}${z<a?' (the model can wake a store early)':''}.`}).join('<br>');
 return `<dt>Data</dt><dd>${ld?'Stored by':'Loaded by'} <button type="button" class="lnk" data-a="pair">${esc(label(R[q]))}</button> through <code>${esc(v)}</code>.<br>${w}</dd>`}
function rowPanel(b,r,c,live){const R=rowsOf(b)[r],k=kind(R),rt=RTL(b),at=R.at,s=segAt(b,r,c),cur=S.selK&&live&&at[S.selK]===c?S.selK:s?s.k:null;
 const zero=ST.some(x=>at[x[0]]!=null&&!SEG[b][S.run][r].some(y=>y.k===x[0]));
 return `<div class="tag"><b style="--c:var(--${{f:'sF',d:'sF',r:'sF',D:'sF',i:'sI',a:'sI',g:'sI',e:'sX',b:'sX',w:'sW',c:'sW'}[cur||'e']})"></b><span>${esc(txt(R))}</span></div>
<p class="sub">${R.text?(R.uops?`Micro-op ${R.uop+1} of ${R.uops}, `:''):R.uops?`Piece ${R.uop+1} of ${R.uops}, `:R.part==='addr'?'Address micro-op, ':R.part!=null?`Micro-op ${R.part+1} of 2, `:''}${R.text&&!R.uops?where(R)[0].toUpperCase()+where(R).slice(1):where(R)}. Row ${r+1} of ${rowsOf(b).length}.</p>
<dl>${R.text?(R.n>=0&&P.user.code?`<dt>Your line</dt><dd>${R.n+1}: <code>${esc(P.user.asm[R.n][0].trim())}</code></dd>`:'')+(R.fused?'<dt>Joined</dt><dd>The core joined two instructions into one micro-op.</dd>':''):`<dt>Micro-op</dt><dd>${rt?esc(R.op[0].toUpperCase()+R.op.slice(1)):`<code>${esc(R.gem5)}</code>`}</dd>`}<dt>PC</dt><dd><code>0x${R.pc.toString(16)}</code></dd>${R.addr!=null?`<dt>Address</dt><dd><code>0x${R.addr.toString(16)}</code></dd>`:R.n===3&&!rt?'<dt>Address</dt><dd>not recorded for stores</dd>':''}
${order().map(x=>{const q=mapRow(b,r,x),y=q==null?null:rowsOf(x)[q].replay;return y?`<dt>Replay${two()?' '+brN(x):''}</dt><dd>${y==='B'?'Bank conflict (B): another load held a data-cache bank it needed, so it was replayed':esc(y)}</dd>`:''}).join('')}
${c!=null&&s?`<dt>Cycle ${c}</dt><dd>${R.replay&&s.k==='g'&&c>s.x?'In register read, or in the first try in the functional unit, which was not recorded.':esc(STX(b,s.k))}</dd>`:''}${dataLine(b,r)}</dl>
${stageRows(b,r,cur)}
${R.replay?'<p class="note">Only the last try in the functional unit is recorded, so register read looks longer than it was.</p>':''}${zero?'<p class="note">0 cycles: the next stage was entered in the same cycle, so the chart shows that one.</p>':''}${b==='u'&&R3L(b)&&at.a!=null&&at.e==null?'<p class="note">V3 does not log when floating-point and vector arithmetic starts to execute, so issue (<b>a</b>) includes it.</p>':''}${k==='mv'?'<p class="note">No issue or execute stage was recorded for this move.</p>':''}
${cur?(links(b,k,cur).length?`<h3>${esc(ST[SI[cur]][1])} in the ${GB(b).toUpperCase()} guide</h3>${linkUL(b,links(b,k,cur))}`:''):'<p class="note">Select a stage to get links to its blocks in the guide.</p>'}`}
function stagePanel(k){const s=ST[SI[k]],by=new Map();for(const x of Object.keys(KN))for(const [t,h] of links(BR,x,k)){const e=by.get(h)||{t,k:[]};if(!e.k.includes(KN[x]))e.k.push(KN[x]);by.set(h,e)}
 const all=Object.keys(KN).length;
 return `<div class="tag">${key(k)}<span>${esc(s[1])}</span></div><p>${esc(STX(main(),k))}</p><h3>In the ${BR.toUpperCase()} guide</h3><ul class="glk">${[...by].map(([h,e])=>`<li><a href="../${h}">${esc(e.t)} ›</a>${e.k.length<all?` <span>${esc(e.k.join(', '))}</span>`:''}</li>`).join('')}</ul><p class="note">The other stages are faded in the chart.</p>`}
function notePanel(n){return `<div class="tag"><b style="--c:var(--blue)"></b><span>${esc(n.title)}</span></div><p>${n.text}</p><p class="note">${[n.br&&full(n.br),n.run&&n.run+' run',n.cycles&&`cycles ${n.cycles[0]} to ${n.cycles[1]}`].filter(Boolean).join(', ')}</p>`}
function userPanel(){const U=P.user,t=P.traces.u;return `<div class="tag"><b style="--c:var(--mute)"></b><span>${U.code?'Your code':esc(U.name||'Your log')}, cycle by cycle</span></div>
<table class="pst"><thead><tr><th scope="col">Cycles</th><th scope="col">RTL</th></tr></thead><tbody>${['warm','cold'].filter(q=>t[q]).map(q=>`<tr><th scope="row">${q==='cold'?'Cold, first run':'Warm, last run'}</th><td>${last('u',q)}</td></tr>`).join('')}</tbody></table>
${U.runs?`<p>Every run: ${esc(U.runs)} cycles.</p>`:''}<p class="note">First fetch to last commit. The warm run is usually the one to look at: caches and branch prediction have seen the code before.</p>
<p>Read each row from left to right. A solid block is work, a pale outlined one is waiting. A long <b>i</b> means an instruction waits for its data or for a free unit; a long <b>w</b> means it is done but an older one is not.</p>`}
function homePanel(){if(main()==='u')return userPanel();const bs=order(),r=bs.some(RTL),g=bs.some(b=>!RTL(b)),T=[];
 if(bs.includes('r2'))T.push('The V2 design splits each <code>vle8.v</code> and <code>vse8.v</code> into 9 micro-ops: one copies the address, then 8 pieces move 16 bytes each. With <code>vsetvli</code> as 2 micro-ops, that makes 98 rows.');
 if(bs.includes('r3'))T.push('The V3 design splits each <code>vle8.v</code> and <code>vse8.v</code> into 8 pieces of 16 bytes, so 86 rows in all.');
 if(g)T.push(bs.includes('r3')?'The GEM5 model splits them the same way.':`The ${r?'GEM5 ':''}model splits each ${r?'one':'<code>vle8.v</code> and <code>vse8.v</code>'} into 8 pieces of 16 bytes, so 86 rows in all.`);
 return `<div class="tag"><b style="--c:var(--mute)"></b><span>The memcpy loop, cycle by cycle</span></div><p>The program copies 512 bytes, 128 per loop trip. ${T.join(' ')}</p>
<table class="pst"><thead><tr><th scope="col">Cycles</th>${bs.map(b=>`<th scope="col">${brN(b)}</th>`).join('')}</tr></thead><tbody>${['warm','cold'].map(q=>`<tr><th scope="row">${q==='cold'?'Cold, 1st copy':'Warm, '+(r&&g?'loop branches learned':r?'12th copy':'4th copy')}</th>${bs.map(b=>`<td>${last(b,q)}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">Warm: first load of each trip issues in</th>${bs.map(b=>`<td${two()?'':' class="nw"'}>${[1,2,3,4].map(t=>P.traces[b].warm.rows.find(x=>x.iter===t&&x.n===2&&x.uop===0).at.a).join(', ')}</td>`).join('')}</tr></tbody></table>
<p class="note">Copy times are first fetch to last commit.${g?` ${r?'The GEM5 numbers are':'Approximate, and'} a property of the model: do not read ${r?'them':'it'} as the speed of the hardware.`:' One program, one configuration: other code around the copy can move it by a few cycles.'}</p>
<p>Read each row from left to right. A solid block is work, a pale outlined one is waiting. A long <b>i</b> means an instruction waits for its data or for a free unit; a long <b>w</b> means it is done but an older one is not.</p>`}
function renderPanel(h){let m,nav='';
 if(h&&!S.sel&&!S.note&&!S.st)m=rowPanel(h.b,h.r,h.c)+'<p class="note">Click to keep this.</p>';
 else if(S.sel){m=rowPanel(S.sel.b,S.sel.r,S.sel.c,1);nav=`<button type="button" class="btn" data-a="up"${S.sel.r?'':' disabled'}>‹ Row above</button><button type="button" class="btn" data-a="down"${S.sel.r<rowsOf(S.sel.b).length-1?'':' disabled'}>Row below ›</button>`}
 else if(S.note){m=notePanel(S.note);const i=WL.indexOf(S.note);nav=(i+1<WL.length?'<button type="button" class="btn" data-a="nextn">Next note ›</button>':'')}
 else if(S.st)m=stagePanel(S.st);else m=homePanel();
 panel.innerHTML=m+(S.sel||S.note||S.st?`<div class="nav">${nav}<button type="button" class="btn" data-a="clear">Clear</button></div>`:'')}

/* ---------- actions ---------- */
let sayT=0,inPanel=false;function live(){clearTimeout(sayT);sayT=setTimeout(()=>{$('#plive').textContent=pread.textContent},150)}
function select(b,r,c,k){S.sel={b,r,c};S.selK=k||null;S.note=S.st=S.src=null;S.hov=null;mark();reveal(b,r,c);renderPanel();readout();if(!inPanel||panel.getBoundingClientRect().left>=fig.getBoundingClientRect().right)pageTo(b,r);setURL();live()}
function clear(){S.sel=S.note=S.st=S.src=S.selK=null;S.hov=null;mark();renderPanel();readout();setURL()}
function setRun(r){if(r===S.run)return;S.run=r;if(S.sel&&S.sel.c!=null)S.sel.c=clampC(S.sel.b,S.sel.r,S.sel.c);S.selK=null;bar();draw();if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c);renderPanel();readout();konata();setURL()}
function setCmp(v){if(v===S.cmp)return;S.cmp=v;rebase();source(true)}
function setM(m){if(m==='user'&&!P.user){window.XSOwn&&XSOwn.edit(true);return}if(m===S.m||S.cmp&&m!=='rtl'&&m!=='gem5')return;S.m=m;if(m==='user'&&!P.traces.u[S.run])S.run=P.traces.u.warm?'warm':'cold';rebase();source()}
/* own.js calls this with {warm, cold: {cycles, rows}, asm: [[line, n]], code, name, runs} */
function setUser(u,quiet){
 /* Compare has no place for a third chart: a new result turns it off, like a click on the button */
 if(S.cmp&&!quiet){const c=$('#xscmp');if(c&&c.getAttribute('aria-pressed')==='true')c.click();S.cmp=false}
 P.user=u;P.traces.u={};SEG.u={};for(const r of ['warm','cold'])if(u[r]){P.traces.u[r]=u[r];SEG.u[r]=u[r].rows.map(x=>segs(x.at))}
 S.sel=S.note=S.st=S.src=S.selK=null;S.m='user';S.z=null;if(!u[S.run])S.run=u.warm?'warm':'cold';source()}
function source(keep){prog();
 draw(keep);made();if(S.sel&&!keep)reveal(S.sel.b,S.sel.r,S.sel.c);notes();renderPanel();readout();konata();setURL()}
function pick(e){const row=e.target.closest('.pr');if(!row)return null;const p=row.closest('.ps'),b=p.dataset.br,t=row.querySelector('.pt').getBoundingClientRect();let r=+row.dataset.r;const s=e.target.closest('.s');
 if(row.dataset.n)r+=s?+s.dataset.r-r:Math.max(0,Math.min(+row.dataset.n-1,Math.floor((e.clientY-t.top-1)/(parseFloat(row.style.getPropertyValue('--lh'))||4))));
 let c=e.target.closest('.pl')?null:Math.floor((e.clientX-t.left)/cw);if(c!=null&&(c<0||c>=P.traces[b][S.run].cycles))c=null;return {b,r,c}}
zoom.addEventListener('click',e=>{const h=pick(e);if(!h)return;const s=segAt(h.b,h.r,h.c);select(h.b,h.r,s?h.c:null)});
zoom.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const h=pick(e);if(!h){if(S.hov){S.hov=null;readout()}return}
 if(S.hov&&S.hov.b===h.b&&S.hov.r===h.r&&S.hov.c===h.c)return;S.hov=h;readout(h);if(!S.sel&&!S.note&&!S.st)renderPanel(h)});
zoom.addEventListener('pointerleave',()=>{if(!S.hov)return;S.hov=null;readout();if(!S.sel&&!S.note&&!S.st)renderPanel()});
zoom.addEventListener('keydown',e=>{const p=e.target.closest&&e.target.closest('.ps');if(!p||e.target!==p||e.altKey||e.metaKey)return;const b=p.dataset.br,n=rowsOf(b).length,k=e.key;
 if(k==='+'||k==='='){e.preventDefault();step(1.25);return}if(k==='-'){e.preventDefault();step(.8);return}if(k==='0'){e.preventDefault();if(!isFit())toggleFit();return}
 if(k==='Escape'){if(S.sel||S.note||S.st||S.src!=null){e.preventDefault();clear()}return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(k))return;e.preventDefault();
 if(!S.sel){select(b,0,SEG[b][S.run][0][0].x);return}
 let {r,c}=S.sel;const g=SEG[b][S.run];if(c==null)c=g[r][0].x;
 if(k==='ArrowUp'||k==='ArrowDown'||k==='PageUp'||k==='PageDown'){const d={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10}[k];r=Math.max(0,Math.min(n-1,r+d));c=clampC(b,r,c)}
 else if(k==='Home')c=g[r][0].x;else if(k==='End')c=g[r][g[r].length-1].x;
 else if(e.shiftKey||e.ctrlKey){const i=g[r].findIndex(s=>c>=s.x&&c<s.x+s.d);c=g[r][Math.max(0,Math.min(g[r].length-1,k==='ArrowRight'?i+1:c>g[r][i].x?i:i-1))].x}
 else c=clampC(b,r,c+(k==='ArrowRight'?1:-1));
 select(b,r,c)});
/* on narrow screens the panel is below the chart: its buttons must not scroll the page away from them */
panel.addEventListener('click',()=>{inPanel=true},true);panel.addEventListener('click',()=>setTimeout(()=>{inPanel=false}));
panel.addEventListener('click',e=>{const g=e.target.closest('[data-go]');
 if(g&&g.dataset.go){const h=S.sel;if(!h)return;const k=g.dataset.go;select(h.b,h.r,rowsOf(h.b)[h.r].at[k],k);const n=panel.querySelector(`[data-go="${k}"]`);n&&n.focus({preventScroll:true});return}
 const a=e.target.closest('[data-a]');if(!a)return;const w=a.dataset.a;
 if(w==='clear'){clear();const p=$('.ps');p&&p.focus({preventScroll:true})}
 else if(w==='pair'){const s=S.sel;if(s){const q=pairOf(s.b,s.r),at=rowsOf(s.b)[q].at;select(s.b,q,q>s.r?at.a:at.w)}}
 else if(w==='nextn')showNote(WL.indexOf(S.note)+1,true);
 else{const s=S.sel,r=s.r+(w==='up'?-1:1);select(s.b,r,s.c==null?null:clampC(s.b,r,s.c))}
 if(w!=='clear'){const n=panel.querySelector(`[data-a="${w}"]:not([disabled])`)||panel.querySelector('[data-a=clear]');n&&n.focus({preventScroll:true})}});

/* ---------- controls above the chart, and the legend ---------- */
$('#pbar').innerHTML=`<span class="pgrp" role="group" aria-label="Where the cycles come from" id="psrc"><button type="button" class="chip" data-m="rtl" title="The real design (RTL), simulated with Verilator">Real design</button><button type="button" class="chip" data-m="gem5" title="XiangShan's GEM5 model: approximate">GEM5 model</button><button type="button" class="chip" data-m="both" title="Real design and model on one cycle scale">Both</button>`+`<button type="button" class="chip" data-m="user" title="Run your own assembly on the real ${BR.toUpperCase()} design">Your code</button>`+'</span>'+`<span class="pgrp" role="group" aria-label="Which copy"><button type="button" class="chip" data-run="warm" title="A later copy: the loop branches are predicted">Warm</button><button type="button" class="chip" data-run="cold" title="The 1st copy">Cold</button></span>
<span class="pgrp" role="group" aria-label="View"><button type="button" class="chip" data-view="loop" title="All 4 trips; the 8 pieces of each vle8 and vse8 as thin lanes in one row">Whole loop</button><button type="button" class="chip" data-view="all" title="Each piece on its own row, with letters">Every piece</button></span>
<span class="pgrp" role="group" aria-label="Zoom"><button type="button" class="btn sq" id="zout" aria-label="Zoom out">−</button><button type="button" class="btn sq" id="zin" aria-label="Zoom in">+</button><button type="button" class="chip" id="zfit">Fit</button></span>
<a class="btn" id="dl" download>Konata log</a>`;
function bar(){const own=main()==='u';for(const b of $$('#pbar [data-run]')){b.setAttribute('aria-pressed',String(b.dataset.run===S.run));b.disabled=own&&!P.traces.u[b.dataset.run]}
 $('#pbar [data-view=loop]').textContent=own?'Compact':'Whole loop';$('#pbar [data-view=all]').textContent=own?'Every micro-op':'Every piece';
 for(const b of $$('#pbar [data-view]'))b.setAttribute('aria-pressed',String((b.dataset.view==='loop')===S.g));
 for(const b of $$('#pbar [data-m]')){const m=b.dataset.m;b.dataset.t=b.dataset.t||b.title;b.setAttribute('aria-pressed',String(m===(S.cmp?S.m==='gem5'?'gem5':'rtl':S.m)));b.disabled=S.cmp&&(m==='both'||m==='user');b.title=b.disabled?'Not while Compare is on: it shows V2 and V3, either both designs or both models':b.dataset.t}
 const f=file(main());$('#dl').href=href(main());$('#dl').download=f;$('#dl').title=f}
const href=b=>b==='u'?P.user.url(S.run):SITE+'pipeline-chart/'+file(b);
const file=b=>b==='u'?`mycode-${S.run}.log`:`memcpy-${RTL(b)?'rtl-kmh'+GB(b):'gem5-kmh'+b}-${S.run}.log`;
$('#pbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m){setM(b.dataset.m);return}if(b.dataset.run){const n=S.note;if(n&&n.run&&n.run!==b.dataset.run)S.note=null;setRun(b.dataset.run)}
 else if(b.dataset.view){const g=b.dataset.view==='loop';if(g===S.g&&S.z==null)return;S.g=g;S.z=null;bar();draw();if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c);else if(S.note&&(S.note.rows||[]).length)reveal(S.note.br||main(),S.note.rows[0],...(S.note.cycles||[]));renderPanel();setURL()}
 else if(b.id==='zin')step(1.25);else if(b.id==='zout')step(.8);else toggleFit()});
/* only stages that show up somewhere in the traces */
const USED=new Set();for(const b in SEG)for(const r in SEG[b])for(const x of SEG[b][r])for(const s of x)USED.add(s.k);
$('#pleg').innerHTML=ST.filter(s=>USED.has(s[0])).map(s=>`<button type="button" data-k="${s[0]}" aria-pressed="false" title="${esc(s[1])}">${key(s[0])}${LN[s[0]]}</button>`).join('');
$('#pleg2').innerHTML='Solid: work. Pale: mostly waiting. ↻: replayed. <span id="legz"></span>';
$('#pleg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=S.st===b.dataset.k?null:b.dataset.k;S.sel=S.note=S.src=null;S.st=k;mark();renderPanel();readout();setURL()});

/* ---------- the program: the user's code, line by line ---------- */
/* a comment after an instruction goes on its own line above it: the box is narrow */
function prog(){const own=main()==='u',used=own&&new Set(rowsOf('u').map(r=>r.n));
 $('#pcode').innerHTML=`<div class="pch"><h2>${own?(P.user.code?'Your code':'The instructions'):'The program'}</h2><button type="button" class="btn" id="pedit">${own&&P.user.code?'Edit':'Run your own code'}</button></div><pre>`+(own?P.user.asm.map(([l,n])=>[l,used.has(n)?n:null]):P.asm).map(([l,n])=>{const i=l.indexOf('#'),t=esc(i<0?l:l.slice(0,i).trimEnd()),k=i<0?'':`<span class="lb">${esc(l.match(/^ */)[0]+l.slice(i))}</span>`;return k+(k&&!t.trim()?'':n==null?`<span class="lb">${t}</span>`:`<button type="button" data-n="${n}">${t}</button>`)}).join('')+'</pre>'}
$('#pcode').addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('button[data-n]'),n=b?+b.dataset.n:null;if(n!==S.src){S.src=n;mark()}});
$('#pcode').addEventListener('pointerleave',()=>{if(S.src!=null&&!(document.activeElement&&document.activeElement.closest('#pcode'))){S.src=null;mark()}});
$('#pcode').addEventListener('focusin',e=>{const b=e.target.closest('button[data-n]');if(b){S.src=+b.dataset.n;mark()}});
$('#pcode').addEventListener('focusout',()=>{S.src=null;mark()});
/* a click goes to the line's first row, a second click to the same line in the next loop trip */
$('#pcode').addEventListener('click',e=>{if(e.target.closest('#pedit')){window.XSOwn&&XSOwn.edit(true);return}const b=e.target.closest('button[data-n]');if(!b)return;const n=+b.dataset.n,M=main(),R=rowsOf(M);let r=R.findIndex(x=>x.n===n);
 if(S.sel&&rowsOf(S.sel.b)[S.sel.r].n===n){const y=rowsOf(S.sel.b)[S.sel.r],q=R.findIndex(x=>x.n===n&&(M==='u'?x.inst>y.inst:x.iter>y.iter));if(q>=0)r=q}select(M,r,null);S.src=n;mark();reveal(M,r,(SEG[M][S.run][r][1]||SEG[M][S.run][r][0]).x)});

/* ---------- notes ---------- */
let WL=[];function forMe(n){return main()==='u'?n.br==='u'&&(!n.ub||n.ub===GB('u')):!n.br||shown().includes(n.br)||n.br==='gem5'&&shown().some(b=>!RTL(b))||n.br==='rtl'&&S.cmp&&RTL(main())}
function notes(){WL=(NT.watch||[]).filter(forMe);
 $('#watchL').innerHTML=WL.map((n,i)=>`<button type="button" data-i="${i}" aria-pressed="${n===S.note}"><b class="t">${esc(n.title)}</b><span>${n.text.replace(/<a\b[^>]*>|<\/a>/gi,'')}</span><small>${[n.br?full(n.br):'',n.run?n.run+' run':'',n.cycles?`cycles ${n.cycles[0]} to ${n.cycles[1]}`:''].filter(Boolean).join(' · ')}</small></button>`).join('')||(main()==='u'?'<p>These notes are written by hand for the memcpy example. Select Real design above the chart to see them.</p>':'<p>No notes yet.</p>');
 $('#trustL').innerHTML=(NT.trust||[]).filter(forMe).map(n=>`<div><h3>${esc(n.title)}</h3><p>${n.text}</p>${(n.src||[]).length?`<p class="src">Source: ${n.src.map(([t,h])=>`<a href="${esc(safe(h))}">${esc(t)}</a>`).join(', ')}</p>`:''}</div>`).join('')||'<p>No notes yet.</p>'}
function showNote(i,stay){const n=WL[i];if(!n)return;S.sel=S.st=S.src=null;S.note=n;if(n.run&&n.run!==S.run)setRun(n.run);mark();const b=n.br||main(),rs=n.rows||[];
 if(rs.length){const lo=Math.min(...rs),hi=Math.max(...rs);reveal(b,hi);reveal(b,lo,...(n.cycles||[]))}
 else if(n.cycles){const p=$(`.ps[data-br="${b}"]`);reveal(b,0,...n.cycles);p.scrollTop=0}
 renderPanel();readout();setURL();live();
 if(!stay){const p=$(`.pc[data-br="${b}"]`);fig.scrollIntoView({block:'start',behavior:'instant'});if(two()&&b!==main())p.scrollIntoView({block:'start',behavior:'instant'});if(rs.length){pageTo(b,Math.max(...rs));pageTo(b,Math.min(...rs))}p.querySelector('.ps').focus({preventScroll:true})}}
$('#watchL').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(WL[i]===S.note){clear();return}showNote(i)});

/* ---------- saving a log inside claude.ai ---------- */
/* there a plain download link is blocked: the page hands the file to the viewer, which saves .txt but not .log. On every other site the links work by themselves */
let DLS=null,LOGS=null;
function logText(b){if(b==='u')return Promise.resolve(P.user.text(S.run));const f=file(b);
 return LOGS||(LOGS=new Promise((ok,no)=>{const s=document.createElement('script');s.src=SITE+'pipeline-chart/memcpy-logs.js';s.onload=ok;s.onerror=()=>{LOGS=null;no(new Error('load'))};document.head.appendChild(s)})),LOGS.then(()=>window.XS_PIPELOGS[f])}
if(window.claude&&claude.use)claude.use('downloads').then(d=>{if(d){DLS=d;konata()}}).catch(()=>{});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(!a||!DLS)return;e.preventDefault();
 const b=a.dataset.b||main(),f=file(b).replace(/\.log$/,'.txt');
 logText(b).then(t=>DLS.save({filename:f,data:t})).then(()=>{pread.textContent='Saved '+f+'. Konata opens it like a .log file.'},x=>{if(x&&x.code==='declined')return;pread.textContent=x&&x.code==='rate_limited'?'A save is already open. Try again in a moment.':'This view cannot save files. The log is on the GitHub version of this page.'})});

/* ---------- Konata, and how the traces were made ---------- */
function konata(){bar();$('#konataL').innerHTML=`<ol style="margin:0 0 10px;padding-left:1.3em"><li>Download the trace: ${shown().map(b=>`<a href="${href(b)}" download="${file(b)}" data-b="${b}">${DLS?file(b).replace(/\.log$/,'.txt'):file(b)}</a>`).join(', ')}.</li><li>Go to <a href="https://shioyadan.github.io/Konata/" target="_blank" rel="noopener">shioyadan.github.io/Konata</a> and open the file there.</li></ol><p class="note">Konata is a pipeline viewer by Ryota Shioya. The files hold the same cycles as this chart and follow the copy selected above the chart. Konata shows each letter once and then counts the cycles, and it picks its own colours for each file. It also counts the commit cycle, so its total is one higher.</p>`}
/* where each stage is logged, V2 and V3 RTL */
const LOG={r2:[['f','frontend/IFU.scala',997],['d','backend/decode/DecodeStage.scala',90],['r','backend/rename/Rename.scala',99],['i','backend/issue/IssueQueue.scala',117],['a','backend/datapath/DataPath.scala',604],['g','backend/datapath/DataPath.scala',605],['e','backend/fu/FuncUnit.scala',109],['b','backend/fu/FuncUnit.scala',110],['w','backend/rob/Rob.scala',154],['c','backend/rob/Rob.scala',820]],
 r3:[['f','frontend/ifu/Ifu.scala',638],['d','backend/vector/Decoder/DecodeStage.scala',103],['r','backend/rename/Rename.scala',108],['i','backend/issue/IssueQueue.scala',99],['a','backend/datapath/DataPath.scala',610],['e','backend/fu/FuncUnit.scala',176],['b','backend/fu/FuncUnit.scala',177],['w','backend/rob/Rob.scala',2116],['c','backend/rob/Rob.scala',2100]]};
const RUNS={r2:'In copies 2 to 4 the loop branch is still mispredicted and the copy takes 101 to 109 cycles; from the 5th on it takes 94 or 95.',r3:'The first four copies take 88, 46, 89 and 90 cycles, because loop branches are still mispredicted; from the 5th on a copy takes 36 or 37.'};
const PATCH={r2:'As shipped, that trace keeps only the first micro-op of a split instruction, so a small patch adds the others. The patch changes only the log: with and without it, every instruction is fetched and committed in the same cycle.',
 r3:'As shipped, that trace does not log when an instruction reaches the decoder or when a store address enters its pipe, so a small patch adds both. The patch only adds log lines. The register-read stage is logged, but for the wrong instruction, so it is left out here.'};
function made(){const own=main()==='u',r=RTL(main()),D=own?['r'+GB('u')[1]]:order().filter(RTL),g=shown().some(b=>!RTL(b)),loop='The loop is the RVV memcpy shown next to the chart: 512 bytes, VLEN 128, <code>e8, m8</code>, so 128 bytes per trip and 4 trips.',F=(d,f,l)=>`<a href="${XS}blob/${P.rtl[d]}/src/main/scala/xiangshan/${f}#L${l}">${f.split('/').pop()}</a>`,vh=d=>D.length>1?`<h3>${GB(d).toUpperCase()} design</h3>`:'';
$('#madeL').innerHTML=(r?(own?`<p>Your code ran on the same simulator as the memcpy example. A small wrapper calls it several times, with a wait between the runs. Cold is the first run, warm the last.</p>`:`<p>${loop} A small bare-metal program copies the same buffers 12 times, with a wait between the copies, and checks the result at the end. Cold is the 1st copy, warm the 12th.${D.length>1?' V2 and V3 run the same program file.':''}</p>`)+``+D.map(d=>`${vh(d)}
<p>${own?'':RUNS[d]+' '}The design is <a href="${XS}tree/${P.rtl[d]}">XiangShan kunminghu-${GB(d)} at ${P.rtl[d].slice(0,8)}</a> in its full-size configuration, ${P.rtlcfg[d]}, one core, compiled to a simulator with Verilator. The cycles come from XiangShan's own lifetime trace (PerfCCT). ${PATCH[d]} <a href="https://github.com/NenadLukic1/core-cpu-cluster/tree/main/rtl-sim">Patch, program and build steps</a>.</p>
<table class="ptab"><thead><tr><th scope="col">Stage</th><th scope="col">Meaning in the RTL trace</th></tr></thead><tbody>${LOG[d].map(([k,f,l])=>`<tr><th scope="row">${key(k)}${esc(ST[SI[k]][1])}</th><td>${esc(STX(d,k))} <span class="note">${F(d,f,l)}${d==='r3'&&k==='d'?', logged by our patch':''}</span></td></tr>`).join('')}</tbody></table>`).join('')+`
<p class="note">A stage lasts until the next recorded one. The trace keeps the first time an instruction reaches a stage, so a retry makes the stage before the next one look longer.</p>`:'')+(r&&g?'<h3>The GEM5 model</h3>':'')+(g?`<p>The loop is the RVV memcpy shown next to the chart: 512 bytes, VLEN 128, <code>e8, m8</code>, so 128 bytes per trip and 4 trips. A small bare-metal program copies the same buffers 4 times, with a wait between the copies. Cold is the 1st copy. Warm is the 4th. The loads are as fast in the 1st copy as in the 4th, because the program has just filled the source buffer; the extra cycles come mainly from mispredicted loop branches. The 3rd copy ends in the same cycle as the 4th; only some commit times and the <code>ret</code> differ.</p>
<p>The model is <a href="${GH}tree/${P.commit}">XiangShan GEM5 at ${P.commit.slice(0,8)}</a> with <a href="${GH}blob/${P.commit}/${P.configs.v2}">${P.configs.v2}</a> for V2 and <a href="${GH}blob/${P.commit}/${P.configs.v3}">${P.configs.v3}</a> for V3, both unmodified. Its lifetime trace records the cycle in which each instruction enters each stage. Cycle 0 is the fetch of the first instruction.</p>
<table class="ptab"><thead><tr><th scope="col">Stage</th><th scope="col">Meaning in the model</th></tr></thead><tbody>${ST.map(s=>`<tr><th scope="row">${key(s[0])}${esc(s[1])}</th><td>${esc(s[2])}${s[0]==='D'?' Never recorded in these runs.':s[0]==='b'?' In these runs always the same cycle as writeback, so the chart shows w.':''}</td></tr>`).join('')}</tbody></table>
<p class="note">Stage names: <a href="${GH}blob/${P.commit}/docs/tools/alignToRTL/PerfCCT_usage.md">PerfCCT_usage.md</a>. A stage lasts until the next recorded one. If two are entered in the same cycle, the later one is drawn.</p>`:'')}

/* ---------- sidebar (as on the other guide pages) ---------- */
const SIDE=[
 {g:'The chart',it:[['explore','Explore the chart'],['watch','What to look for'],['trust','How far to trust this']]},
 {g:'The traces',it:[['konata','Open it in Konata'],['made','How the traces were made']]},
 {g:'Related guides',ln:[['../index.html',`XiangShan Kunminghu ${BR.toUpperCase()} Interactive Guide`],['../scheduler-guide/index.html','Inside the schedulers'],['../core-blocks/index.html','Inside each core block'],['../l2-chi-l3-guide/index.html','CHI Link']]}];
const side=$('#side'),sl=$('#sideL'),sT=$('#sideT'),fab=$('#sideF'),bk=$('#sideB');
sl.innerHTML=SIDE.map((g,gi)=>`<div class="sideg" data-gi="${gi}">${esc(g.g)}</div>`+(g.ln?g.ln.map(([h,t])=>`<a href="${h}" data-gi="${gi}">${esc(t)}</a>`):g.it.map(([id,t])=>`<a href="#${id}" data-t="${id}" data-gi="${gi}">${esc(t)}</a>`)).join('')).join('')+'<p class="sidenone" id="sideX" hidden>No sections match.</p>';
$('#sideQ').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let n=0;const on=new Set();$$('#sideL a').forEach(a=>{a.hidden=!!q&&!a.textContent.toLowerCase().includes(q)&&!SIDE[a.dataset.gi].g.toLowerCase().includes(q);if(!a.hidden){n++;on.add(a.dataset.gi)}});$$('#sideL .sideg').forEach(h=>h.hidden=!on.has(h.dataset.gi));$('#sideX').hidden=!!n});
$('#sideQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const a=$$('#sideL a').find(x=>!x.hidden);if(a){e.preventDefault();a.click()}}});
function openSide(o){side.classList.toggle('open',o);bk.hidden=!o;fab.setAttribute('aria-expanded',o);if(o)$('#sideQ').focus();else if(document.activeElement&&side.contains(document.activeElement))fab.focus()}
const sc=c=>{side.classList.toggle('col',c);document.body.classList.toggle('sidecol',c);sT.setAttribute('aria-expanded',!c);sT.setAttribute('aria-label',c?'Expand the sections sidebar':'Collapse the sections sidebar')};
try{if(localStorage.getItem('ccc-side')==='1'&&innerWidth>=1100)sc(true)}catch(e){}
sT.onclick=()=>{if(innerWidth<1100){openSide(false);return}const c=!side.classList.contains('col');sc(c);try{localStorage.setItem('ccc-side',c?'1':'0')}catch(e){}};
fab.onclick=()=>openSide(true);bk.onclick=()=>openSide(false);
sl.addEventListener('click',e=>{if(e.target.closest('a')&&innerWidth<1100)openSide(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&side.classList.contains('open'))openSide(false)});
const io=new IntersectionObserver(es=>{for(const en of es)if(en.isIntersecting){const id=en.target.id;$$('#sideL a[data-t]').forEach(a=>a.setAttribute('aria-current',a.dataset.t===id))}},{rootMargin:'-30% 0px -60% 0px'});
$$('#sideL a[data-t]').forEach(a=>{const t=document.getElementById(a.dataset.t);t&&io.observe(t)});
/* a click on empty space clears the selection */
document.addEventListener('click',e=>{if(e.button||e.defaultPrevented||!(S.sel||S.note||S.st))return;const t=e.target;if(!t.closest||!t.isConnected||t.closest('a,button,input,select,label,table,.pcode,.panel,.pc,.pleg,.pbar,.pread,.side,.sidefab,.sidebk,.xsbr,.xsh-menu,.xsh-back,#xsh-tour'))return;const s=getSelection&&getSelection();if(s&&!s.isCollapsed)return;clear()});

/* ---------- start ---------- */
addEventListener('xs-compare',e=>setCmp(!!(e.detail&&e.detail.on)));
prog();bar();draw();notes();renderPanel();readout();konata();made();
if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c);
addEventListener('resize',()=>{if(two())heights()});
let fw=0;new ResizeObserver(()=>{const w=fig.clientWidth;if(w===fw)return;fw=w;size();mark()}).observe(fig);
window.XSPipe={S,SEG,setUser,setM,get cw(){return cw},select,clear};
})();
