/* Instruction Pipeline Diagram page: a Konata-style chart (https://github.com/shioyadan/Konata) of RVV memcpy, other ready-made programs, or the user's own code.
   Used by pipeline-chart/index.html (V2) and v3/pipeline-chart/index.html (V3).
   Data: memcpy-data.js (window.XS_PIPE), written by a script from simulation output; the cycle values are never edited.
   Charts: r2 and r3 = memcpy on the V2 and V3 designs (RTL, simulated with Verilator); u = any other program: one of the list
   (listed in programs.js, window.XS_PROGRAMS; the data is in lib/ and read by own.js) or the user's own code. P.user is the one that is shown.

   ---------------- notes.js format (window.XS_PIPE_NOTES) ----------------
   {
    watch: [{                         // "What to look for": one card each; a click marks the rows and cycles and scrolls there
      title:  'text',                 // plain text
      text:   'HTML',                 // trusted HTML from this site (b, i, code, a)
      br:     'r2' | 'r3' | 'u',      // the chart it is about; listed only while that chart is shown
      p:      'memset',               // with br 'u': the program of the list it is about, or several in [], 'lib': all except memset, or 'any': all and the user's own code. Without p: the user's own code
      run:    'warm' | 'cold' | null, // the run it is about; a click switches to that run. null: any run
      rows:   [2, 3, ...],            // row indices in program order: the index in XS_PIPE.traces[br][run].rows
                                      //   r3 (86 rows): 0 = mv; trip k = 1-4: 21*k-20 = vsetvli, then 8 vle8 pieces,
                                      //   8 vse8 pieces, add, add, sub, bnez; 85 = ret
                                      //   r2 (98 rows): 0 = mv; trip k: 24*k-23 = vsetvli (2 rows), then the vle8 address row
                                      //   and 8 pieces, the vse8 address row and 8 pieces, add, add, sub, bnez; 97 = ret
      cycles: [from, to]              // first and last cycle marked, both included; cycle 0 = fetch of the mv. null: no cycles
    }],
    trust: [{                         // "How far to trust this"
      title: 'text', text: 'HTML',
      br:    'r2' | 'r3' | 'rtl' (both designs together) | 'u' (as above, with p) | null (always),
      ub:    'v2' | 'v3',             // optional, with br 'u': only when the code ran on that design
      src:   [['link text', 'href'], ...]   // optional
    }]
   }

   ---------------- URL parameters ----------------
   run=cold       the 1st copy (default: warm: the 12th copy)
   m=memset       a program of the list (default: memcpy)
   g=1            the whole loop, the 8 pieces of each vle8 / vse8 as lanes in one row (default: every piece on its own row)
   z=fit | 3..28  pixels per cycle (default: whole loop: fit; every piece: fits when there is room, else 12)
   rr=N  c=N      selected row (index as above; 0..97 on V2, 0..85 on V3) and cycle, in the memcpy chart
   m=user         the user's own code (own.js keeps the last result in this browser tab)
   Compare is not in the URL: it is the site-wide switch (localStorage 'xs-compare', event 'xs-compare' from compare.js). */
(function(){
'use strict';
const P=window.XS_PIPE,NT=window.XS_PIPE_NOTES||{},CFG=window.XS_PIPECFG||{},BR=CFG.br==='v3'?'v3':'v2',SITE=CFG.site||'../';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=h=>{h=String(h||'');return /^https?:\/\//i.test(h)||/^[\w.\/#?=&%-]+$/.test(h)?h:'#'};
const GB=b=>b==='u'?P.user&&P.user.design||BR:b==='r3'?'v3':'v2',RB=BR==='v3'?'r3':'r2',RO=BR==='v3'?'r2':'r3';
/* GB: the guide branch of a chart (the user's own log says which design it is from). RB, RO: the RTL charts of this and of the other branch */
const ANY=b=>b==='u'&&!!P.user.any,R3L=b=>b==='r3'||b==='u'&&!P.user.any&&GB(b)==='v3';             /* a chart of the V3 RTL */
const brN=b=>GB(b).toUpperCase(),full=b=>brN(b)+' design (RTL)';
const XS='https://github.com/OpenXiangShan/XiangShan/';

/* ---------- stages, in pipeline order; w8: the instruction mostly waits here (drawn as an outline) ---------- */
const ST=[
 ['f','Fetch and instruction buffer','Sent to the instruction buffer, or waiting in it.',1],
 ['d','Decode','At the decoder: decoded, or waiting for its turn.',0],
 ['r','Rename','At rename or dispatch, until it enters an issue queue.',0],
 ['D','Dispatch queue','In the dispatch queue.',0],
 ['i','Issue queue','Waiting in an issue queue until its sources are ready and it is selected.',1],
 ['a','Issue arbitration (og0)','Selected for the first time and competing for register read ports.',0],
 ['g','Register read (og1, og2)','Reading its source registers. A vector load or store then also passes the split buffer.',0],
 ['e','In the functional unit','Executing. For a vector load or store: in the load or store pipe, then in the merge buffer.',0],
 ['b','Bypass','The result leaves the unit and can be bypassed.',0],
 ['w','Done, waiting to commit','Done, and waiting for older instructions to commit.',1],
 ['c','Commit','Leaves the ROB.',0]];
/* V3: register read is part of a; a store row shows the address half of the store */
const R3={a:'Selected for the first time, then reading its registers. The register-read stage (g) of this trace names the wrong instruction, so it is left out.',e:'Executing. For a vector load: in the load pipe. For a store: its address is in the store pipe.'};
const STX=(b,k)=>R3L(b)&&R3[k]||ST[SI[k]][2];
const SI={};ST.forEach((s,i)=>SI[s[0]]=i);
const WAIT={f:1,i:1,w:1};
/* one word per stage for the legend above the chart */
const LN={f:'fetch',d:'decode',r:'rename',D:'dispatch',i:'queue',a:'issue',g:'read regs',e:'execute',b:'bypass',w:'done',c:'commit'};
/* shorter names for the table in the panel */
const SN={f:'Fetch, buffer',a:'Issue arbitration',g:'Register read',e:'Functional unit',w:'Done, waiting'};
/* the blocks shown for one row: a stage lasts until the next recorded one; of two entered in the same cycle the later wins; commit takes one cycle */
/* in time order: in V3 the data part of a store can be written back before its address part enters the store pipe */
function segs(at,end){const by=[];for(const [k,t] of ST.map(s=>[s[0],at[s[0]]]).filter(s=>s[1]!=null).sort((p,q)=>p[1]-q[1])){const l=by[by.length-1];if(l&&l.x===t)l.k=k;else by.push({k,x:t})}
 by.forEach((s,i)=>s.d=i+1<by.length?by[i+1].x-s.x:end?Math.max(1,end-s.x):1);return by}
/* a register copy is done at rename and never enters a queue, so its next recorded stage is commit. The cycles between are drawn as waiting (w), not as a long r */
function atRename(x){const a=x.at;if(!x.elim&&a.r!=null&&a.c!=null&&!['D','i','a','g','e','b','w'].some(k=>a[k]!=null)){x.elim=true;if(a.c>a.r+1)a.w=a.r+1}return x}
const SEG={};for(const b of ['r2','r3']){SEG[b]={};for(const r of ['warm','cold'])SEG[b][r]=P.traces[b][r].rows.map(x=>segs(atRename(x).at))}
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
 case 'w':return [kind==='mv'?['ROB: commit',cb('rob','cmt')]:['ROB: writeback',cb('rob','wb')]].concat(kind==='vl'&&!v3?[['Vector load/store: load merge buffer',cb('vls','vlmb')]]:[]);
 case 'c':return [['ROB: commit',cb('rob','cmt')]].concat(kind==='vs'?[['Store buffer, after commit',cb('lsq','sbuf')]]:[]);
 }return []}
const broot=b=>GB(b)===BR?'../':b==='v3'?'../v3/':'../../';
const linkUL=(b,l)=>l.length?`<ul class="glk">${l.map(([t,h])=>`<li><a href="${broot(b)+h}">${esc(t)} ›</a></li>`).join('')}</ul>`:'';
window.XS_PIPELINKS={links,kinds:Object.keys(KN),stages:ST.map(s=>s[0])};   /* for tests */

/* ---------- state ---------- */
const Q=new URLSearchParams(location.search);
const S={run:Q.get('run')==='cold'?'cold':'warm',m:'memcpy',g:Q.get('g')==='1',z:null,cmp:false,sel:null,st:null,note:null,src:null,hov:null};
const ZMAX=64;   /* px per cycle, at most */
{const z=Q.get('z');if(z==='fit')S.z='fit';else if(z!=null&&+z>=3&&+z<=ZMAX)S.z=+z;
 try{S.cmp=localStorage.getItem('xs-compare')==='1'}catch(e){}
 const r=Q.get('rr'),c=Q.get('c'),M=main();if(r!=null&&/^\d+$/.test(r)&&+r<P.traces[M][S.run].rows.length)S.sel={b:M,r:+r,c:c!=null&&/^\d+$/.test(c)?clampC(M,+r,+c):null}}
function clampC(b,r,c){const g=SEG[b][S.run][r],e=g[g.length-1];return Math.max(g[0].x,Math.min(c,e.x+e.d-1))}
function setURL(){try{const u=new URL(location.href),p=u.searchParams,put=(k,v)=>v==null?p.delete(k):p.set(k,v);
 put('run',S.run==='cold'?'cold':null);put('g',S.g?'1':null);put('z',S.z==null?null:S.z==='fit'?'fit':String(+S.z.toFixed(2)));put('m',S.m==='memcpy'?null:S.m);const M=S.sel&&S.sel.b!=='u'?S.sel.b:null;put('r',null);put('rr',M?S.sel.r:null);put('c',M&&S.sel.c!=null?S.sel.c:null);
 history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}}
/* Compare (V2 with V3) shows memcpy, the program that ran on both designs */
function shown(){return S.cmp?[RB,RO]:S.m==='memcpy'?[RB]:['u']}
function main(){return shown()[0]}
const two=()=>shown().length>1,copy=b=>b==='u'?(S.run==='cold'?'first run':'last run'):S.run==='cold'?'1st copy':'12th copy';
/* keep the selection when the chart it was made in goes away */
function rebase(){if(S.sel&&!shown().includes(S.sel.b)){const M=main(),q=mapRow(S.sel.b,S.sel.r,M);S.sel=q==null?null:{b:M,r:q,c:S.sel.c==null?null:clampC(M,q,S.sel.c)};S.selK=null}
 if(S.note&&!forMe(S.note))S.note=null}
const rowsOf=b=>P.traces[b][S.run].rows;
const segAt=(b,r,c)=>c==null?null:SEG[b][S.run][r].find(s=>c>=s.x&&c<s.x+s.d)||null;

/* ---------- drawing ---------- */
const zoom=$('#zoom'),pread=$('#pread'),panel=$('#panel'),fig=$('#zfig');
const N=()=>Math.max(...shown().map(b=>P.traces[b][S.run].cycles));
let cw=12;
/* the text of a stage, as in Konata: its letter in the first cycle, then how many cycles have passed since: F 1 2 3. Numbers with 2, 3 or 4 digits
   are runs of their own (class n2, n3, n4), because one letter-spacing fits one width */
const NUM=['','123456789'],nums=d=>{let h=NUM[1].slice(0,d-1);for(let k=2,a=10;a<d;k++,a*=10){const z=Math.min(d,a*10);h+=`<i class="n${k}">`+(NUM[k]||=Array.from({length:a*9},(_,i)=>a+i).join(' ')).slice(0,(z-a)*(k+1)-1)+'</i>'}return h};
const segHTML=(b,r,s,l)=>`<span class="s s-${s.k}${WAIT[s.k]?' w8':''}" id="x-${b}-${r}-${s.k}" role="gridcell" aria-label="${esc(ST[SI[s.k]][1])}, ${s.d>1?`cycles ${s.x} to ${s.x+s.d-1}`:'cycle '+s.x}" data-r="${r}" data-k="${s.k}" data-x="${s.x}" data-d="${s.d}" style="--x:${s.x};--d:${s.d}${l==null?'':';--l:'+l}">${s.k+(l==null?nums(s.d):'')}</span>`;
const lab=r=>{const t=r.text?r.text:r.n===1?src(1).split(', ').slice(0,2).join(', '):src(r.n),i=t.indexOf(' ');return i<0?esc(t):`${esc(t.slice(0,i))}<span class="op">${esc(t.slice(i))}</span>`};
/* printed once: in the chart's header, or above both charts with Compare on */
/* the name of the program in chart u */
const progN=()=>P.user.title||(P.user.code?'Your code':P.user.log?P.user.name:'Your log');
/* a log from elsewhere: what was done to it */
const info=()=>P.traces.u[S.run].info;
function source1(){const f=info(),L=['Drawn from your file. Its stage names are translated to the ones of this guide; see the table in the panel.'];if(f.t0)L.push(`Cycle 0 is cycle ${f.t0.toLocaleString('en')} in the file.`);if(f.flushed)L.push(`${f.flushed.toLocaleString('en')} row${f.flushed>1?'s were':' was'} thrown away by the core (✕).`);if(f.none)L.push(`${f.none.toLocaleString('en')} without any stage ${f.none>1?'are':'is'} left out.`);if(f.lanes)L.push('Extra lanes, such as stalls, are not drawn.');if(f.again)L.push('Some stages are entered more than once; the first time is drawn.');return `<p class="hon">${L.join(' ')}</p>`}
const design=b=>{const k=b==='u'?'r'+GB(b)[1]:b;return `<a href="${XS}tree/${P.rtl[k]}">XiangShan ${P.rtl[k].slice(0,8)}</a>, ${P.rtlcfg[k]}`};
const honest=()=>ANY(main())?source1():`<p class="hon">The real ${S.cmp?'designs':GB(main()).toUpperCase()+' design'}, simulated clock by clock with Verilator. ${order().map(b=>(S.cmp?brN(b)+': ':'')+design(b)).join('; ')}. The memory behind the caches is a simple model.${shown().some(R3L)?' The register-read stage (g) is left out of the V3 chart, because its log is faulty: <a href="#trust">why</a>.':''}</p>`;
/* a wrong branch guess: the cycles before this row in which the core fetched instructions that it threw away. gap: {a, z: first and last cycle, would: the guess, x: cycle in which the branch executed} */
const wpHTML=r=>{const g=r.gap;return g?`<span class="wp" role="gridcell" aria-label="Wrong path, cycles ${g.a} to ${g.z}" title="Cycles ${g.a} to ${g.z}: wrong branch guess, wrong path fetched" style="--x:${g.a};--d:${g.z-g.a+1}"><b>wrong path</b></span>`:''};
const gapsOf=b=>rowsOf(b).filter(r=>r.gap).length;
function chart(b){const R=rowsOf(b),G=SEG[b][S.run];let h='',it=null;
 for(let i=0;i<R.length;i++){const r=R[i];
  if(r.text){if(r.sk!==it){it=r.sk;if(it||r.loops)h+=`<div class="ptr" role="presentation"><span>${esc(r.sec[0].toUpperCase()+r.sec.slice(1))}</span></div>`}}
  else if(r.iter!==it){it=r.iter;if(it||!S.g)h+=`<div class="ptr" role="presentation"><span>${it?`Loop trip ${it}`:i?'After the loop':'Before the loop'}</span></div>`}
  if(S.g&&grp(r)){const n=r.uops,u=r.text?' style="height:'+Math.max(34,n*4+2)+'px;--lh:'+Math.max(4,32/n)+'px"':'',w=r.text?'micro-ops':'pieces',g=G.slice(i,i+n);
   h+=`<div class="pr g" role="row" data-r="${i}" data-n="${n}"${u}><div class="pl" role="rowheader" title="${esc(txt(r))}, ${n} ${w}">${lab(r)}<em>${n} ${w}</em></div><div class="pt" role="presentation">${wpHTML(r)}${g.map((x,l)=>x.map(s=>segHTML(b,i+l,s,l)).join('')).join('')}</div></div>`;i+=n-1;continue}
  h+=`<div class="pr" role="row" data-r="${i}"><div class="pl" role="rowheader" title="${esc(label(r))}${r.flushed?', thrown away':''}">${r.flushed?'<u>✕</u> ':''}${lab(r)}${r.uops?` <em>[${r.uop+1}/${r.uops}]</em>`:r.part!=null?` <em>[${PT[r.part]}]</em>`:''}</div><div class="pt" role="presentation">${wpHTML(r)}${G[i].map(s=>segHTML(b,i,s)).join('')}</div></div>`}
 return `<div class="pc" data-br="${b}"><div class="phead"><p><b>${ANY(b)?esc(progN())+(P.traces.u.warm&&P.traces.u.cold?', '+S.run:''):`${b==='u'?esc(progN())+' on the':'memcpy on the'} ${full(b)}, ${S.run} (${copy(b)})`}:</b> ${last(b,S.run)} cycles ${ANY(b)&&!info().hasC?'from the first stage to the end of the last':'from first fetch to last commit'}.</p>${P.traces[b][S.run].cut?`<p><b>Only the first ${R.length.toLocaleString('en')} of ${P.traces[b][S.run].cut.toLocaleString('en')} rows are drawn.</b> The Konata log has all of them; or use a smaller size.</p>`:''}
${two()?'':honest()}</div>
<div class="psw"><div class="ps" tabindex="0" role="grid" aria-readonly="true" aria-label="Pipeline chart, ${full(b)}, ${S.run} run. Arrow keys move, plus and minus zoom." data-br="${b}"><div class="pi"><div class="prul" aria-hidden="true"><div class="co">Cycle</div><div class="tk"></div></div>${h}</div></div></div></div>`}
function draw(keep){ZB=[];zback();const old=keep&&$('.ps'),sc=old?[old.scrollLeft,old.scrollTop]:null;
 {const k=new Set(shown().flatMap(b=>SEG[b][S.run].flatMap(x=>x.map(s=>s.k))));for(const b of $$('#pleg button')){b.hidden=!k.has(b.dataset.k)&&b.dataset.k!=='b';if(b.hidden&&S.st===b.dataset.k)S.st=null}}   /* no key for a stage that these charts do not have */
 $('#legw').hidden=!shown().some(gapsOf);
 fig.classList.toggle('cmp',two());fig.classList.toggle('grpd',S.g);fig.classList.toggle('few',main()==='u'&&rowsOf('u').length<=24);fig.classList.toggle('big',main()==='u'&&rowsOf('u').length>60);
 const Lx=b=>last(b,S.run);
 zoom.innerHTML=(S.cmp?`<div class="pcaut"><p><b>The same program on both real designs.</b> V2 needs ${Lx('r2')} cycles, V3 needs ${Lx('r3')}. <span class="more">Each runs in its own full-size configuration, so cache sizes differ too. This is one small loop, not a general speed ratio. </span><a href="#trust">How far to trust this</a></p></div>${honest()}`:'')+shown().map(chart).join('');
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
 for(const p of $$('.ps')){p.style.setProperty('--cw',cw+'px');p.style.setProperty('--n',n);p.style.setProperty('--fs',fs+'px');p.classList.toggle('nolet',!lt);for(const k of [2,3,4])p.classList.toggle('no'+k,cw<k*4.4);
  let t='';for(let c=0;c<n;c+=step)if((n-c)*cw>=(c>9?19:12))t+=`<span style="--x:${c}">${c}</span>`;p.querySelector('.tk').innerHTML=t}
 $('#zout').disabled=cw<=3.01;$('#zin').disabled=cw>=ZMAX-.1;$('#zfit').setAttribute('aria-pressed',String(isFit()));heights();
 $('#legz').textContent=lt&&!S.g?'The letter is the first cycle of a stage; the numbers count the cycles since then.':lt?'':'Zoom in to see the letters and numbers.'}
/* zoom around the middle of the view (or the selected cell) */
function setZoom(z){const p=$('.ps'),l=p.querySelector('.co').offsetWidth,vw=p.clientWidth-l;let mid=(p.scrollLeft+vw/2)/cw,at=vw/2;
 if(S.sel&&S.sel.c!=null){const x=(S.sel.c+.5)*cw-p.scrollLeft;if(x>0&&x<vw){mid=S.sel.c+.5;at=x}}
 S.z=z;size();p.scrollLeft=mid*cw-at;mark();setURL()}
/* Fit, and back to the place it was pressed from */
let FS=false,back=0;function toggleFit(){const p=$('.ps');if(!isFit()){back=p.scrollLeft;setZoom('fit');return}
 const keep=S.sel&&S.sel.c!=null;setZoom(Math.min(28,Math.max(12,fitW()*1.25)));if(!keep)p.scrollLeft=back}
const step=k=>setZoom(Math.max(3,Math.min(ZMAX,cw*k)));
/* zoom to a section of cycles, a up to (not including) z, drawn with the mouse; "Undo zoom" goes back view by view */
let ZB=[];const zback=()=>{$('#zback').hidden=!ZB.length};
function zoomTo(a,z,from){const p=$('.ps'),n=N();if(z-a<4){a=Math.max(0,a-(4-z+a>>1));z=Math.min(n,a+4);a=Math.max(0,z-4)}
 const l=p.querySelector('.co').offsetWidth,vw=p.clientWidth-l-2;ZB.push([S.z,from==null?p.scrollLeft/cw:from,p.scrollTop]);zback();
 S.z=Math.max(3,Math.min(ZMAX,vw/(z-a)));size();p.scrollLeft=a*cw-Math.max(0,(vw-(z-a)*cw)/2);
 /* a section with next to nothing in the rows on screen: go to its first row */
 const b=p.dataset.br,g=SEG[b][S.run],hit=r=>g[r].length&&(rowsOf(b)[r].gap?Math.min(rowsOf(b)[r].gap.a,g[r][0].x):g[r][0].x)<z&&g[r].at(-1).x+g[r].at(-1).d>a,q=p.getBoundingClientRect(),T=Math.max(q.top+24,0),B=Math.min(q.bottom,innerHeight);
 let vis=0,on=0;for(const e of p.querySelectorAll('.pr')){const y=e.getBoundingClientRect();if(y.bottom<=T)continue;if(y.top>=B)break;vis++;for(let i=0,r=+e.dataset.r;i<(+e.dataset.n||1);i++)if(hit(r+i)){on++;break}}
 if(on<Math.max(2,vis*.1)){const r=g.findIndex((x,i)=>hit(i)),e=r>=0&&rowEl(p,r);if(e){p.scrollTop=e.offsetTop-24;pageTo(b,r)}}
 mark();setURL()}
function unzoom(){const v=ZB.pop();if(!v)return;zback();S.z=v[0];size();const p=$('.ps');p.scrollLeft=v[1]*cw;p.scrollTop=v[2];mark();setURL();if(!ZB.length)$('#zfit').focus({preventScroll:true})}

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
function pageTo(b,r){if(FS)return;const p=$(`.ps[data-br="${b}"]`),e=p&&rowEl(p,r);if(!e)return;const q=e.getBoundingClientRect(),t=pread.offsetHeight+26,k=q.top<t?q.top-t:q.bottom>innerHeight-8?q.bottom-innerHeight+8:0;if(k)scrollBy({top:k,behavior:'instant'})}

/* ---------- one line under the chart ---------- */
const inGap=(R,c)=>R.gap&&c>=R.gap.a&&c<=R.gap.z;
function say(b,r,c){const R=rowsOf(b)[r],s=segAt(b,r,c);return `${two()?brN(b)+' · ':''}${esc(label(R))} · ${where(R)}`+(c==null||c<0?'':` · cycle ${c}`+(s?` · <b>${s.k}</b> ${esc(ST[SI[s.k]][1])}${s.d>1?`, cycle ${c-s.x+1} of ${s.d}`:''}`:inGap(R,c)?' · wrong path: fetched after a wrong branch guess, then thrown away':''))}
const TOUCH=matchMedia('(hover:none)').matches;
function readout(h){pread.innerHTML=h?say(h.b,h.r,h.c):S.sel?say(S.sel.b,S.sel.r,S.sel.c):S.note?'Note: '+esc(S.note.title):S.st?`<b>${S.st}</b> ${esc(ST[SI[S.st]][1])}`:TOUCH?'Tap a cell.':'Hover over or select a cell, or drag across the chart to zoom in.'}

/* ---------- the details panel ---------- */
const key=k=>`<span class="s k s-${k}${WAIT[k]?' w8':''}" aria-hidden="true">${k}</span>`;
/* V2 before V3 */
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
function dataLine(b,r){const q=pairOf(b,r);if(q==null)return '';const ld=q>r,R=rowsOf(b),v='v'+R[r].uop,l=ld?r:q,t=ld?q:r;
 const w=order().map(x=>{const a=rowsOf(x)[mapRow(b,l,x)].at.w,z=rowsOf(x)[mapRow(b,t,x)].at.a;if(x==='r3')return `${two()?brN(x)+': l':'L'}oad written back in ${a}. The store issues its address in ${z}, without waiting for the data; when the data follows is not recorded.`;return `${two()?brN(x)+': l':'L'}oad written back in ${a}, store issues in ${z}.`}).join('<br>');
 return `<dt>Data</dt><dd>${ld?'Stored by':'Loaded by'} <button type="button" class="lnk" data-a="pair">${esc(label(R[q]))}</button> through <code>${esc(v)}</code>.<br>${w}</dd>`}
/* on the row after a wrong guess, and on the branch itself */
function guess(b,r){const A=rowsOf(b),g=A[r].gap,n=A[r+1]&&A[r+1].gap,go=(q,t)=>`<button type="button" class="lnk" data-row="${q}">${esc(t)}</button>`;
 return (g?`<dt>Before it</dt><dd>Wrong path in cycles ${g.a} to ${g.z}. The core guessed that ${go(r-1,label(A[r-1]))} would ${esc(g.would)}. ${g.x==null?'':`The branch executed in cycle ${g.x} and showed that this was wrong. `}The instructions fetched after it were thrown away, and the core started again here.</dd>`:'')
 +(n?`<dt>Guess</dt><dd>Wrong: the core guessed that it would ${esc(n.would)}, and fetched the wrong path in cycles ${n.a} to ${n.z}. ${go(r+1,'Right path')} starts in cycle ${A[r+1].at.f}.</dd>`:'')}
function rowPanel(b,r,c,live){const R=rowsOf(b)[r],k=kind(R),at=R.at,s=segAt(b,r,c),cur=S.selK&&live&&at[S.selK]===c?S.selK:s?s.k:null;
 const zero=ST.some(x=>at[x[0]]!=null&&!SEG[b][S.run][r].some(y=>y.k===x[0]));
 return `<div class="tag"><b style="--c:var(--${{f:'sF',d:'sF',r:'sF',D:'sF',i:'sI',a:'sI',g:'sI',e:'sX',b:'sX',w:'sW',c:'sW'}[cur||'e']})"></b><span>${esc(txt(R))}</span></div>
<p class="sub">${R.text?(R.uops?`Micro-op ${R.uop+1} of ${R.uops}, `:''):R.uops?`Piece ${R.uop+1} of ${R.uops}, `:R.part==='addr'?'Address micro-op, ':R.part!=null?`Micro-op ${R.part+1} of 2, `:''}${R.text&&!R.uops?where(R)[0].toUpperCase()+where(R).slice(1):where(R)}. Row ${r+1} of ${rowsOf(b).length}.</p>
<dl>${R.text?(R.n>=0&&P.user.code?`<dt>${P.user.lib?'Line':'Your line'}</dt><dd>${R.n+1}: <code>${esc(P.user.asm[R.n][0].trim())}</code></dd>`:'')+(R.fused?'<dt>Joined</dt><dd>The core joined two instructions into one micro-op.</dd>':''):`<dt>Micro-op</dt><dd>${esc(R.op[0].toUpperCase()+R.op.slice(1))}</dd>`}<dt>PC</dt><dd>${R.pcx===null?'not in the log':`<code>0x${R.pcx||R.pc.toString(16)}</code>`}</dd>${R.flushed?'<dt>Thrown away</dt><dd>The core fetched this instruction but did not commit it.</dd>':''}${R.addr!=null?`<dt>Address</dt><dd><code>0x${R.addr.toString(16)}</code></dd>`:''}
${c!=null&&s?`<dt>Cycle ${c}</dt><dd>${esc(STX(b,s.k))}</dd>`:''}${dataLine(b,r)}${guess(b,r)}</dl>
${stageRows(b,r,cur)}
${zero?'<p class="note">0 cycles: the next stage was entered in the same cycle, so the chart shows that one.</p>':''}${b==='u'&&R3L(b)&&at.a!=null&&at.e==null?'<p class="note">V3 does not log when floating-point and vector arithmetic starts to execute, so issue (<b>a</b>) includes it.</p>':''}${R.elim?`<p class="note">Done at rename: it only copies a register or sets it to 0, so the core gives the value a second name and nothing has to execute.${at.w!=null?' The trace has no stage for the wait after that. It is drawn as <b>w</b>, from the cycle after rename until commit.':''}</p>`:k==='mv'&&at.a==null?'<p class="note">No issue or execute stage was recorded for this move.</p>':''}
${cur?(links(b,k,cur).length?`<h3>${esc(ST[SI[cur]][1])} in the ${GB(b).toUpperCase()} guide</h3>${linkUL(b,links(b,k,cur))}`:''):'<p class="note">Select a stage to get links to its blocks in the guide.</p>'}`}
function stagePanel(k){const s=ST[SI[k]],by=new Map();for(const x of Object.keys(KN))for(const [t,h] of links(BR,x,k)){const e=by.get(h)||{t,k:[]};if(!e.k.includes(KN[x]))e.k.push(KN[x]);by.set(h,e)}
 const all=Object.keys(KN).length;
 return `<div class="tag">${key(k)}<span>${esc(s[1])}</span></div><p>${esc(STX(main(),k))}</p><h3>In the ${BR.toUpperCase()} guide</h3><ul class="glk">${[...by].map(([h,e])=>`<li><a href="../${h}">${esc(e.t)} ›</a>${e.k.length<all?` <span>${esc(e.k.join(', '))}</span>`:''}</li>`).join('')}</ul><p class="note">The other stages are faded in the chart.</p>`}
function notePanel(n){return `<div class="tag"><b style="--c:var(--blue)"></b><span>${esc(n.title)}</span></div><p>${n.text}</p><p class="note">${[n.br&&full(n.br),n.run&&n.run+' run',n.cycles&&`cycles ${n.cycles[0]} to ${n.cycles[1]}`].filter(Boolean).join(', ')}</p>`}
/* stage names of the file -> stages of the guide; a change redraws the chart */
function mapTable(){const f=info();return `<h3>Stage names</h3><table class="pst pmap"><thead><tr><th scope="col">In your file</th><th scope="col">In the guide</th></tr></thead><tbody>${f.names.map(([n,k],i)=>`<tr><th scope="row"><code>${esc(n)}</code></th><td><select data-map="${i}" aria-label="${esc(n)} in the guide"${P.user.remap?'':' disabled'}><option value="">part of the stage before</option>${ST.map(s=>`<option value="${s[0]}"${s[0]===k?' selected':''}>${s[0]}: ${esc(SN[s[0]]||s[1])}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table><p class="note">Translated by name, so a stage can be wrong if your core uses a name differently. Change it here. Names with the same stage are drawn as one block.</p>`}
panel.addEventListener('change',e=>{const i=e.target.dataset.map;if(i==null)return;P.user.remap(info().names[i][0],e.target.value);const x=panel.querySelector(`[data-map="${i}"]`);x&&x.focus({preventScroll:true})});
const gapLine=()=>{const L=order().map(b=>[b,gapsOf(b)]);return L.some(x=>x[1])?`<p>${L.map(([b,n])=>`${two()?brN(b)+': ':''}${n} wrong branch guess${n===1?'':'es'} in this run`).join('; ')}. ${L.some(x=>x[1]>1)||two()?'Each hatched block':'The hatched block'} is time spent on the wrong path.</p>`:''};
function userPanel(){const U=P.user,t=P.traces.u;return `<div class="tag"><b style="--c:var(--mute)"></b><span>${esc(U.title||(U.code?'Your code':U.name||'Your log'))}, cycle by cycle</span></div>${U.about?`<p>${U.about}</p>`:''}
<table class="pst"><thead><tr><th scope="col">Cycles</th><th scope="col">${U.any?'Log':GB('u').toUpperCase()}</th></tr></thead><tbody>${['warm','cold'].filter(q=>t[q]).map(q=>`<tr><th scope="row">${U.any&&!(t.warm&&t.cold)?'Whole log':q==='cold'?'Cold, first run':'Warm, last run'}</th><td>${last('u',q)}</td></tr>`).join('')}</tbody></table>
${U.any?mapTable():''}${U.runs?`<p>Every run: ${esc(U.runs)} cycles.</p>`:''}${U.any?'':'<p class="note">First fetch to last commit. The warm run is usually the one to look at: caches and branch prediction have seen the code before.</p>'}
${gapLine()}<p>Read each row from left to right. A solid block is work, a pale outlined one is waiting. A long <b>i</b> means an instruction waits for its data or for a free unit; a long <b>w</b> means it is done but an older one is not.</p>`}
function homePanel(){if(main()==='u')return userPanel();const bs=order(),T=[];
 if(bs.includes('r2'))T.push('The V2 design splits each <code>vle8.v</code> and <code>vse8.v</code> into 9 micro-ops: one copies the address, then 8 pieces move 16 bytes each. With <code>vsetvli</code> as 2 micro-ops, that makes 98 rows.');
 if(bs.includes('r3'))T.push('The V3 design splits each <code>vle8.v</code> and <code>vse8.v</code> into 8 pieces of 16 bytes, so 86 rows in all.');
 return `<div class="tag"><b style="--c:var(--mute)"></b><span>The memcpy loop, cycle by cycle</span></div><p>The program copies 512 bytes, 128 per loop trip. ${T.join(' ')}</p>
<table class="pst"><thead><tr><th scope="col">Cycles</th>${bs.map(b=>`<th scope="col">${brN(b)}</th>`).join('')}</tr></thead><tbody>${['warm','cold'].map(q=>`<tr><th scope="row">${q==='cold'?'Cold, 1st copy':'Warm, 12th copy'}</th>${bs.map(b=>`<td>${last(b,q)}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">Warm: first load of each trip issues in</th>${bs.map(b=>`<td${two()?'':' class="nw"'}>${[1,2,3,4].map(t=>P.traces[b].warm.rows.find(x=>x.iter===t&&x.n===2&&x.uop===0).at.a).join(', ')}</td>`).join('')}</tr></tbody></table>
${gapLine()}<p class="note">Copy times are first fetch to last commit. One program, one configuration: other code around the copy can move it by a few cycles.</p>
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
/* the program of the list: 'memcpy', the id of a ready-made one (its data is loaded when it is chosen), or 'user' */
const PROG={},LIB=m=>m==='memcpy'?null:(window.XS_PROGRAMS||[]).find(p=>p.id===m);let want=null;
function use(m){const u=PROG[m];P.user=u;P.traces.u={};SEG.u={};for(const r of ['warm','cold'])if(u[r]){P.traces.u[r]=u[r];SEG.u[r]=u[r].rows.map(x=>segs((u.any?x:atRename(x)).at,x.end))}
 if(!u[S.run])S.run=u.warm?'warm':'cold'}
/* Compare shows memcpy only: another program turns it off, like a click on the button */
function cmpOff(){if(!S.cmp)return;const c=$('#xscmp');if(c&&c.getAttribute('aria-pressed')==='true')c.click();S.cmp=false}
function setM(m,again){const l=LIB(m);want=m;
 if(l&&!PROG[m]){if(!l.on.includes(BR)||!window.XSOwn)return;pread.textContent=`Loading ${l.name}…`;fig.setAttribute('aria-busy','true');XSOwn.load(m).then(()=>want===m&&setM(m,again),()=>{if(want===m)pread.textContent=`${l.name} could not be loaded. Check the connection and choose it again.`}).finally(()=>want===m&&fig.removeAttribute('aria-busy'));return}
 fig.removeAttribute('aria-busy');if(m==='user'&&!PROG.user){fullScr(false);bar();CAN()&&XSOwn.edit(true);return}if(m!=='memcpy'&&!PROG[m]||m===S.m&&!S.cmp&&!again)return;
 if(m!=='memcpy'){cmpOff();use(m)}S.m=m;S.sel=S.note=S.st=S.src=S.selK=null;S.z=null;if(window.XSOwn){XSOwn.shut();again||XSOwn.clearMsg()}source()}
/* own.js calls these with {warm, cold: {cycles, rows}, asm: [[line, n]], code, name, runs, lib} */
function addProgram(id,u){PROG[id]=u;bar()}
function setUser(u,quiet){want='user';if(!quiet)cmpOff();PROG.user=u;use('user');S.sel=S.note=S.st=S.src=S.selK=null;S.m='user';S.z=null;source()}
function source(keep){prog();
 draw(keep);made();if(S.sel&&!keep)reveal(S.sel.b,S.sel.r,S.sel.c);notes();renderPanel();readout();konata();setURL()}
function pick(e){const row=e.target.closest('.pr');if(!row)return null;const p=row.closest('.ps'),b=p.dataset.br,t=row.querySelector('.pt').getBoundingClientRect();let r=+row.dataset.r;const s=e.target.closest('.s');
 if(row.dataset.n)r+=s?+s.dataset.r-r:Math.max(0,Math.min(+row.dataset.n-1,Math.floor((e.clientY-t.top-1)/(parseFloat(row.style.getPropertyValue('--lh'))||4))));
 let c=e.target.closest('.pl')?null:Math.floor((e.clientX-t.left)/cw);if(c!=null&&(c<0||c>=P.traces[b][S.run].cycles))c=null;return {b,r,c}}
/* drag with the left mouse button: a band of whole cycles between two lines; letting go zooms in to it, Esc drops it. A press without moving stays a click */
let DR=null,noClick=false;
const cycAt=x=>{const p=DR.p,l=p.getBoundingClientRect().left+DR.lab;return Math.max(0,Math.min(N(),(x-l+p.scrollLeft)/cw))};
const span=()=>{const a=Math.min(DR.c0,DR.c1),z=Math.max(DR.c0,DR.c1);return [Math.floor(a+1e-6),Math.min(N(),Math.max(Math.floor(a+1e-6)+1,Math.ceil(z-1e-6)))]};
function band(){const [a,z]=span();for(const p of $$('.ps')){let e=p.querySelector('.pdrag');if(!e){e=document.createElement('div');e.className='pdrag';p.firstElementChild.appendChild(e)}
  e.style.left=`calc(var(--lab) + ${a}*var(--cw))`;e.style.width=`calc(${z-a}*var(--cw))`}
 pread.innerHTML=`<b>Cycles ${a}–${z-1}</b> (${z-a} cycle${z-a>1?'s':''}). Let go to zoom in to them; Esc cancels.`}
function dragEnd(ok){const d=DR;if(!d)return;const v=d.on&&span();DR=null;cancelAnimationFrame(d.raf);fig.classList.remove('drag');for(const e of $$('.pdrag'))e.remove();
 if(!d.on)return;try{zoom.releasePointerCapture(d.id)}catch(e){}noClick=true;setTimeout(()=>{noClick=false});S.hov=null;if(ok)zoomTo(...v,d.from);else for(const p of $$('.ps'))p.scrollLeft=d.from*cw;readout()}
zoom.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;const t=e.target.closest('.pt,.prul .tk,.ptr'),p=t&&t.closest('.ps');if(!p)return;
 const lab=p.querySelector('.co').offsetWidth,r=p.getBoundingClientRect();if(e.clientX<r.left+lab||e.clientX>r.left+p.clientWidth||e.clientY>r.top+p.clientHeight)return;
 DR={p,lab,from:p.scrollLeft/cw,id:e.pointerId,x0:e.clientX,x:e.clientX,on:false};DR.c0=DR.c1=cycAt(e.clientX)});
zoom.addEventListener('pointermove',e=>{if(!DR||e.pointerId!==DR.id)return;if(!(e.buttons&1)){dragEnd(false);return}DR.x=e.clientX;
 if(!DR.on){if(Math.abs(DR.x-DR.x0)<6)return;DR.on=true;fig.classList.add('drag');try{zoom.setPointerCapture(DR.id)}catch(x){}
  /* past the edge of the view, the chart scrolls on */
  const f=()=>{if(!DR)return;const r=DR.p.getBoundingClientRect(),L=r.left+DR.lab,R=r.left+DR.p.clientWidth,k=DR.x<L?DR.x-L:DR.x>R?DR.x-R:0;if(k){DR.p.scrollLeft+=Math.max(-24,Math.min(24,k/3));DR.c1=cycAt(Math.max(L,Math.min(R,DR.x)));band()}DR.raf=requestAnimationFrame(f)};DR.raf=requestAnimationFrame(f)}
 const r=DR.p.getBoundingClientRect();DR.c1=cycAt(Math.max(r.left+DR.lab,Math.min(r.left+DR.p.clientWidth,DR.x)));band();e.stopImmediatePropagation()});
zoom.addEventListener('pointerup',e=>{if(DR&&e.pointerId===DR.id)dragEnd(true)});zoom.addEventListener('pointercancel',()=>dragEnd(false));addEventListener('blur',()=>dragEnd(false));
addEventListener('pointerup',()=>{if(DR&&!DR.on)DR=null});
addEventListener('keydown',e=>{if(e.key==='Escape'&&DR&&DR.on){e.preventDefault();e.stopImmediatePropagation();dragEnd(false)}},true);
addEventListener('click',e=>{if(noClick){noClick=false;e.stopPropagation();e.preventDefault()}},true);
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
 const w0=e.target.closest('[data-row]');if(w0){const h=S.sel||S.hov;if(h)select(h.b,+w0.dataset.row,null);return}
 if(g&&g.dataset.go){const h=S.sel;if(!h)return;const k=g.dataset.go;select(h.b,h.r,rowsOf(h.b)[h.r].at[k],k);const n=panel.querySelector(`[data-go="${k}"]`);n&&n.focus({preventScroll:true});return}
 const a=e.target.closest('[data-a]');if(!a)return;const w=a.dataset.a;
 if(w==='clear'){clear();const p=$('.ps');p&&p.focus({preventScroll:true})}
 else if(w==='pair'){const s=S.sel;if(s){const q=pairOf(s.b,s.r),at=rowsOf(s.b)[q].at;select(s.b,q,q>s.r?at.a:at.w)}}
 else if(w==='nextn')showNote(WL.indexOf(S.note)+1,true);
 else{const s=S.sel,r=s.r+(w==='up'?-1:1);select(s.b,r,s.c==null?null:clampC(s.b,r,s.c))}
 if(w!=='clear'){const n=panel.querySelector(`[data-a="${w}"]:not([disabled])`)||panel.querySelector('[data-a=clear]');n&&n.focus({preventScroll:true})}});

/* ---------- controls above the chart, and the legend ---------- */
$('#pbar').innerHTML=`<span class="psel"><span id="progl">Program</span> <button type="button" id="prog" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="progl progn"><span id="progn"></span></button></span><span class="pgrp" role="group" aria-label="Which run"><button type="button" class="chip" data-run="warm" title="A later run: caches are filled and most branches are predicted">Warm</button><button type="button" class="chip" data-run="cold" title="The 1st run">Cold</button></span>
<span class="pgrp" role="group" aria-label="View"><button type="button" class="chip" data-view="all" title="Each piece on its own row, with letters">Every piece</button><button type="button" class="chip" data-view="loop" title="All 4 trips; the 8 pieces of each vle8 and vse8 as thin lanes in one row">Whole loop</button></span>
<span class="pgrp" role="group" aria-label="Zoom"><button type="button" class="btn sq" id="zout" aria-label="Zoom out">−</button><button type="button" class="btn sq" id="zin" aria-label="Zoom in">+</button><button type="button" class="chip" id="zfit">Fit</button><button type="button" class="chip" id="zback" title="Back to the view before the last zoom by dragging" hidden>Undo zoom</button></span>
<a class="btn" id="dl" download>Konata log</a>
<button type="button" class="btn" id="popen" title="Draw a Konata log from your computer. It is read in this browser only. You can also drop it on the chart.">Open log</button>
<span class="pgrp pfull"><button type="button" class="chip" id="fdet" aria-pressed="false" aria-controls="panel" title="Show the stages and links of the selected instruction beside the chart" hidden>Details</button><button type="button" class="btn" id="full" title="Only the diagram, over the whole screen">Full screen</button></span>`;
/* running code needs a server that the page knows (own.js) */
function CAN(){return !!(window.XSOwn&&XSOwn.can)}
function bar(){const own=main()==='u';for(const b of $$('#pbar [data-run]')){b.setAttribute('aria-pressed',String(b.dataset.run===S.run));b.disabled=own&&!P.traces.u[b.dataset.run]}
 $('#pbar [data-run]').parentNode.hidden=own&&P.user.any&&!(P.traces.u.warm&&P.traces.u.cold);
 $('#pbar [data-view=loop]').textContent=own?'Compact':'Whole loop';$('#pbar [data-view=all]').textContent=own?'Every micro-op':'Every piece';
 for(const b of $$('#pbar [data-view]'))b.setAttribute('aria-pressed',String((b.dataset.view==='loop')===S.g));
 const u=PROG.user,m=S.cmp?'memcpy':S.m,t=title(m);$('#progn').textContent=t;$('#prog').dataset.value=m;$('#prog').title=t;if(!pop.hidden)items();
 const f=file(main());$('#dl').href=href(main());$('#dl').download=f;$('#dl').title=f}
const href=b=>b==='u'?P.user.url(S.run):SITE+'pipeline-chart/'+file(b);
const file=b=>b==='u'&&P.user.log?P.user.name.replace(/[^\w.-]+/g,'_')+(P.traces.u.warm&&P.traces.u.cold?'-'+S.run:'')+'.log':b==='u'&&!P.user.lib?`mycode-${S.run}.log`:`${b==='u'?P.user.lib:'memcpy'}-rtl-kmh${GB(b)}-${S.run}.log`;
/* the list of programs opens under the button, with a search box on top: ready-made ones by group, opened logs, the user's own code */
function title(m){const p=LIB(m);return m==='memcpy'?'memcpy, vector':p?p.name:m==='user'?(PROG.user?PROG.user.code?'Your code':PROG.user.name||'Your log':'Run your own code…'):PROG[m]?PROG[m].name:m}
const pop=document.createElement('div');pop.className='pmenu';pop.id='pmenu';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Choose a program');
pop.innerHTML='<input type="search" id="progq" placeholder="Search functions" aria-label="Search functions" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="progs" aria-autocomplete="list"><div id="progs" role="listbox" aria-label="Programs" tabindex="-1"></div>';document.body.appendChild(pop);
const pq=$('#progq'),pl=$('#progs');let act=null;
function items(){const words=pq.value.toLowerCase().split(/[\s,]+/).filter(Boolean),G=new Map(),put=(g,m,name,sub,off,more)=>{if(!words.every(w=>`${g} ${name} ${sub} ${more||''}`.toLowerCase().includes(w)))return;if(!G.has(g))G.set(g,[]);G.get(g).push({m,name,sub,off})};
 for(const p of window.XS_PROGRAMS||[])if(p.id==='memcpy')put(p.group,'memcpy',p.name,p.size,false,p.find);else{const on=p.on.includes(BR);put(p.group,p.id,p.name,on?p.size:`${p.on.map(v=>v.toUpperCase()).join(', ')} only: ${p.only}`,!on,p.find)}
 for(const k of Object.keys(PROG))if(PROG[k].log)put('Your own',k,PROG[k].name,'opened log');
 if(PROG.user||CAN())put('Your own','user',title('user'),PROG.user?'':'on the real design');
 const cur=S.cmp?'memcpy':S.m;let h='',n=0;for(const [g,l] of G){h+=`<div role="group" aria-label="${esc(g)}"><div class="pg" aria-hidden="true">${esc(g)}</div>`+l.map(x=>`<div role="option" id="po${n++}" data-m="${esc(x.m)}" aria-selected="${x.m===cur}"${x.off?' aria-disabled="true"':''}><span>${esc(x.name)}</span>${x.sub?`<small>${esc(x.sub)}</small>`:''}</div>`).join('')+'</div>'}
 pl.innerHTML=h||'<p class="pnone">No functions match.</p>';const o=opts();go(words.length?o[0]:o.find(e=>e.dataset.m===cur)||o[0])}
const opts=()=>[...pl.querySelectorAll('[role=option]:not([aria-disabled])')];
function go(e){if(act)act.classList.remove('act');act=e||null;if(!e){pq.removeAttribute('aria-activedescendant');return}e.classList.add('act');pq.setAttribute('aria-activedescendant',e.id);
 const g=pl.getBoundingClientRect(),q=e.getBoundingClientRect(),f=opts()[0]===e;if(f)pl.scrollTop=0;else if(q.top<g.top+30)pl.scrollTop-=g.top+30-q.top;else if(q.bottom>g.bottom)pl.scrollTop+=q.bottom-g.bottom+4}
function place(){const b=$('#prog').getBoundingClientRect(),w=Math.min(400,innerWidth-16),dn=innerHeight-b.bottom-14,up=b.top-14,flip=dn<260&&up>dn;pop.style.width=w+'px';pop.style.left=Math.max(8,Math.min(b.left,innerWidth-w-8))+'px';pop.style.maxHeight=Math.max(180,Math.min(520,flip?up:dn))+'px';pop.style.top=flip?'auto':b.bottom+6+'px';pop.style.bottom=flip?innerHeight-b.top+6+'px':'auto'}
function menu(on,back){if(on===!pop.hidden)return;pop.hidden=!on;$('#prog').setAttribute('aria-expanded',String(on));if(on){pq.value='';place();items();pq.focus({preventScroll:true})}else{act=null;pl.innerHTML='';if(back)$('#prog').focus({preventScroll:true})}}
$('#prog').addEventListener('click',()=>menu(pop.hidden));$('#prog').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();menu(true)}});
const take=e=>{const m=e.dataset.m;menu(false,m!=='user');setM(m)};
pl.addEventListener('mousedown',e=>e.preventDefault());pl.addEventListener('click',e=>{const o=e.target.closest('[role=option]');if(o&&!o.hasAttribute('aria-disabled'))take(o)});
pl.addEventListener('pointermove',e=>{const o=e.target.closest('[role=option]:not([aria-disabled])');if(o&&o!==act&&e.pointerType!=='touch'){if(act)act.classList.remove('act');act=o;o.classList.add('act');pq.setAttribute('aria-activedescendant',o.id)}});
pq.addEventListener('input',items);
pq.addEventListener('keydown',e=>{const o=opts(),i=o.indexOf(act),k=e.key;if(k==='Escape'){e.preventDefault();e.stopPropagation();if(pq.value){pq.value='';items()}else menu(false,true)}else if(k==='Enter'){e.preventDefault();act&&take(act)}else if(k==='Tab')menu(false,true);
 else if(k==='ArrowDown'||k==='ArrowUp'||k==='PageDown'||k==='PageUp'){e.preventDefault();o.length&&go(o[Math.max(0,Math.min(o.length-1,i+({ArrowDown:1,ArrowUp:-1,PageDown:8,PageUp:-8})[k]))])}});
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!e.target.closest('#pmenu,#prog'))menu(false)});
addEventListener('resize',()=>pop.hidden||place());addEventListener('scroll',e=>{if(!pop.hidden&&e.target!==pl)place()},true);
$('#pbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.run){const n=S.note;if(n&&n.run&&n.run!==b.dataset.run)S.note=null;setRun(b.dataset.run)}
 else if(b.dataset.view){const g=b.dataset.view==='loop';if(g===S.g&&S.z==null)return;S.g=g;S.z=null;bar();draw();if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c);else if(S.note&&(S.note.rows||[]).length)reveal(S.note.br||main(),S.note.rows[0],...(S.note.cycles||[]));renderPanel();setURL()}
 else if(b.id==='zin')step(1.25);else if(b.id==='zout')step(.8);else if(b.id==='zfit')toggleFit();else if(b.id==='zback')unzoom();else if(b.id==='full')fullScr(!FS);else if(b.id==='fdet')details()});
/* only stages that show up somewhere in the traces */
const USED=new Set(['D']);for(const b in SEG)for(const r in SEG[b])for(const x of SEG[b][r])for(const s of x)USED.add(s.k);
$('#pleg').innerHTML=ST.filter(s=>USED.has(s[0])).map(s=>`<button type="button" data-k="${s[0]}" aria-pressed="false" title="${esc(s[1])}">${key(s[0])}${LN[s[0]]}</button>`).join('');
$('#pleg2').innerHTML='Solid: work. Pale: mostly waiting. <span id="legw" hidden>Hatched: the core guessed a branch wrong and fetched the wrong path. </span><span id="legz"></span>';
$('#pleg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=S.st===b.dataset.k?null:b.dataset.k;S.sel=S.note=S.src=null;S.st=k;mark();renderPanel();readout();setURL()});

/* ---------- the program: the user's code, line by line ---------- */
/* a comment after an instruction goes on its own line above it: the box is narrow */
function prog(){const own=main()==='u',used=own&&new Set(rowsOf('u').map(r=>r.n));
 $('#pcode').innerHTML=`<div class="pch"><h2>${own?P.user.title||(P.user.code?'Your code':'The instructions'):'memcpy, vector'}</h2>${CAN()?`<button type="button" class="btn" id="pedit">${own&&P.user.code&&!P.user.lib?'Edit':'Run your own code'}</button>`:''}</div><pre>`+(own?P.user.asm.map(([l,n])=>[l,used.has(n)?n:null]):P.asm).map(([l,n])=>{const i=l.indexOf('#'),t=esc(i<0?l:l.slice(0,i).trimEnd()),k=i<0?'':`<span class="lb">${esc(l.match(/^ */)[0]+l.slice(i))}</span>`;return k+(k&&!t.trim()?'':n==null?`<span class="lb">${t}</span>`:`<button type="button" data-n="${n}">${t}</button>`)}).join('')+'</pre>'}
$('#pcode').addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('button[data-n]'),n=b?+b.dataset.n:null;if(n!==S.src){S.src=n;mark()}});
$('#pcode').addEventListener('pointerleave',()=>{if(S.src!=null&&!(document.activeElement&&document.activeElement.closest('#pcode'))){S.src=null;mark()}});
$('#pcode').addEventListener('focusin',e=>{const b=e.target.closest('button[data-n]');if(b){S.src=+b.dataset.n;mark()}});
$('#pcode').addEventListener('focusout',()=>{S.src=null;mark()});
/* a click goes to the line's first row, a second click to the same line in the next loop trip */
$('#pcode').addEventListener('click',e=>{if(e.target.closest('#pedit')){window.XSOwn&&XSOwn.edit(true);return}const b=e.target.closest('button[data-n]');if(!b)return;const n=+b.dataset.n,M=main(),R=rowsOf(M);let r=R.findIndex(x=>x.n===n);
 if(S.sel&&rowsOf(S.sel.b)[S.sel.r].n===n){const y=rowsOf(S.sel.b)[S.sel.r],q=R.findIndex(x=>x.n===n&&(M==='u'?x.inst>y.inst:x.iter>y.iter));if(q>=0)r=q}select(M,r,null);S.src=n;mark();reveal(M,r,(SEG[M][S.run][r][1]||SEG[M][S.run][r][0]).x)});

/* ---------- notes ---------- */
let WL=[];function forMe(n){return main()==='u'?n.br==='u'&&(n.p==='any'?!P.user.any:n.p==='lib'?!!P.user.lib&&P.user.lib!=='memset':Array.isArray(n.p)?n.p.includes(P.user.lib):n.p===(P.user.any?'log':P.user.lib))&&(!n.ub||n.ub===GB('u')):!n.br||shown().includes(n.br)||n.br==='rtl'&&S.cmp}
function notes(){WL=(NT.watch||[]).filter(forMe);
 $('#watchL').innerHTML=WL.map((n,i)=>`<button type="button" data-i="${i}" aria-pressed="${n===S.note}"><b class="t">${esc(n.title)}</b><span>${n.text.replace(/<a\b[^>]*>|<\/a>/gi,'')}</span><small>${[n.br?full(n.br):'',n.run?n.run+' run':'',n.cycles?`cycles ${n.cycles[0]} to ${n.cycles[1]}`:''].filter(Boolean).join(' · ')}</small></button>`).join('')||(main()==='u'?`<p>${P.user.lib?'There are no notes for this program yet.':'These notes are written by hand for some of the ready-made programs.'} Programs with notes: <b>memcpy, vector</b>${[...new Set((NT.watch||[]).filter(n=>n.br==='u'&&n.p&&n.p!=='log'&&(!n.ub||n.ub===BR)).map(n=>n.p))].filter(p=>LIB(p)&&LIB(p).on.includes(BR)).map(p=>`, <b>${esc(LIB(p).name)}</b>`).join('')}.</p>`:'<p>No notes yet.</p>');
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
function konata(){bar();$('#konataL').innerHTML=`<ol style="margin:0 0 10px;padding-left:1.3em"><li>Download the trace: ${shown().map(b=>`<a href="${href(b)}" download="${file(b)}" data-b="${b}">${DLS?file(b).replace(/\.log$/,'.txt'):file(b)}</a>`).join(', ')}.</li><li>Go to <a href="https://shioyadan.github.io/Konata/" target="_blank" rel="noopener">shioyadan.github.io/Konata</a> and open the file there.</li></ol><p class="note">Konata is a pipeline viewer by Ryota Shioya. The files hold the same cycles as this chart and follow the run selected above the chart. Konata shows each letter once and then counts the cycles, and it picks its own colours for each file. It also counts the commit cycle, so its total is one higher.</p>`}
/* where each stage is logged, V2 and V3 RTL */
const LOG={r2:[['f','frontend/IFU.scala',997],['d','backend/decode/DecodeStage.scala',90],['r','backend/rename/Rename.scala',99],['i','backend/issue/IssueQueue.scala',117],['a','backend/datapath/DataPath.scala',604],['g','backend/datapath/DataPath.scala',605],['e','backend/fu/FuncUnit.scala',109],['b','backend/fu/FuncUnit.scala',110],['w','backend/rob/Rob.scala',154],['c','backend/rob/Rob.scala',820]],
 r3:[['f','frontend/ifu/Ifu.scala',638],['d','backend/vector/Decoder/DecodeStage.scala',103],['r','backend/rename/Rename.scala',108],['i','backend/issue/IssueQueue.scala',99],['a','backend/datapath/DataPath.scala',610],['e','backend/fu/FuncUnit.scala',176],['b','backend/fu/FuncUnit.scala',177],['w','backend/rob/Rob.scala',2116],['c','backend/rob/Rob.scala',2100]]};
const RUNS={r2:'In copies 2 to 4 the loop branch is still mispredicted and the copy takes 101 to 109 cycles; from the 5th on it takes 94 or 95.',r3:'The first four copies take 88, 46, 89 and 90 cycles, because loop branches are still mispredicted; from the 5th on a copy takes 36 or 37.'};
const PATCH={r2:'As shipped, that trace keeps only the first micro-op of a split instruction, so a small patch adds the others. The patch changes only the log: with and without it, every instruction is fetched and committed in the same cycle.',
 r3:'As shipped, that trace does not log when an instruction reaches the decoder or when a store address enters its pipe, so a small patch adds both. The patch only adds log lines. The register-read stage is logged, but for the wrong instruction, so it is left out here.'};
function made(){if(ANY(main())){$('#madeL').innerHTML='<p>This chart was drawn in your browser from the log you opened. The guide did not simulate anything and does not know which design the log comes from.</p>';return}
 const own=main()==='u',D=own?['r'+GB('u')[1]]:order(),loop='The loop is the RVV memcpy shown next to the chart: 512 bytes, VLEN 128, <code>e8, m8</code>, so 128 bytes per trip and 4 trips.',F=(d,f,l)=>`<a href="${XS}blob/${P.rtl[d]}/src/main/scala/xiangshan/${f}#L${l}">${f.split('/').pop()}</a>`,vh=d=>D.length>1?`<h3>${GB(d).toUpperCase()} design</h3>`:'';
$('#madeL').innerHTML=(own?`<p>${P.user.lib?esc(P.user.title):'Your code'} ran on the same simulator as the memcpy example. A small wrapper calls it ${P.user.lib?'8':'several'} times, with a wait between the runs. Cold is the first run, warm the last.${P.user.made?' '+P.user.made:''}</p>`:`<p>${loop} A small bare-metal program copies the same buffers 12 times, with a wait between the copies, and checks the result at the end. Cold is the 1st copy, warm the 12th.${D.length>1?' V2 and V3 run the same program file.':''}</p>`)+``+D.map(d=>`${vh(d)}
<p>${own?'':RUNS[d]+' '}The design is <a href="${XS}tree/${P.rtl[d]}">XiangShan kunminghu-${GB(d)} at ${P.rtl[d].slice(0,8)}</a> in its full-size configuration, ${P.rtlcfg[d]}, one core, compiled to a simulator with Verilator. The cycles come from XiangShan's own lifetime trace (PerfCCT). ${PATCH[d]} <a href="https://github.com/NenadLukic1/kmh_core_cpu_guide/tree/main/rtl-sim">Patches and programs</a>.</p>
<table class="ptab"><thead><tr><th scope="col">Stage</th><th scope="col">Meaning in the RTL trace</th></tr></thead><tbody>${LOG[d].map(([k,f,l])=>`<tr><th scope="row">${key(k)}${esc(ST[SI[k]][1])}</th><td>${esc(STX(d,k))} <span class="note">${F(d,f,l)}${d==='r3'&&k==='d'?', logged by our patch':''}</span></td></tr>`).join('')}</tbody></table>`).join('')+`
<p class="note">A stage lasts until the next recorded one. The trace keeps the first time an instruction reaches a stage, so a retry makes the stage before the next one look longer.</p>`}

/* ---------- sidebar (as on the other guide pages) ---------- */
const SIDE=[
 {g:'The chart',it:[['explore','Explore the chart'],['watch','What to look for'],['trust','How far to trust this']]},
 {g:'The traces',it:[['konata','Open it in Konata'],['made','How the traces were made']]},
 {g:'Related guides',ln:[['../index.html','kmh_core_cpu_guide'],['../scheduler-guide/index.html','Inside the schedulers'],['../core-blocks/index.html','Inside each core block'],['../l2-chi-l3-guide/index.html','CHI Link']]}];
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
document.addEventListener('click',e=>{if(e.button||e.defaultPrevented||!(S.sel||S.note||S.st))return;const t=e.target;if(!t.closest||!t.isConnected||t.closest('a,button,input,select,label,table,.pcode,.panel,.pc,.pleg,.pbar,.pread,.side,.sidefab,.sidebk,.xsbr,.pmenu,.xsh-menu,.xsh-back,#xsh-tour'))return;const s=getSelection&&getSelection();if(s&&!s.isCollapsed)return;clear()});

/* ---------- start ---------- */
addEventListener('xs-compare',e=>setCmp(!!(e.detail&&e.detail.on)));
prog();bar();draw();notes();renderPanel();readout();konata();made();
{const x=LIB(Q.get('m'));if(x&&!x.on.includes(BR))pread.textContent=`${x.name} is only here for ${x.on.map(v=>v.toUpperCase()).join(', ')}: ${x.only}. This is memcpy.`}
if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c);
addEventListener('resize',()=>{if(two())heights()});

/* ---------- full screen: only the diagram ---------- */
/* the chart covers the window; where the browser allows it, the window also covers the screen. The rest of the page is inert meanwhile */
let hid=[],fsY=0,fsOwn=false;const ex=$('#explore'),H=document.documentElement;
function keepPlace(f){const v=$$('.ps').map(p=>[p.scrollLeft/cw,p.scrollTop]);f();size();$$('.ps').forEach((p,i)=>{if(v[i]){p.scrollLeft=v[i][0]*cw;p.scrollTop=v[i][1]}});mark()}
function details(){const on=!ex.classList.contains('det');keepPlace(()=>ex.classList.toggle('det',on));$('#fdet').setAttribute('aria-pressed',String(on));if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c)}
/* a link to a part of this page leaves full screen first */
ex.addEventListener('click',e=>{if(FS&&e.target.closest('a[href^="#"]'))fullScr(false)});
function fullScr(on){if(on===FS)return;FS=on;menu(false);if(on)fsY=scrollY;
 keepPlace(()=>{H.classList.toggle('pfs',on);$('#fdet').hidden=!on;$('#full').textContent=on?'Exit full screen':'Full screen';$('#full').title=on?'Back to the page (Esc)':'Only the diagram, over the whole screen'});
 if(on){for(let e=ex;e!==document.body;e=e.parentNode)for(const s of e.parentNode.children)if(s!==e&&!s.inert&&!s.matches('.pmenu,.sr,script,style,dialog')){s.inert=true;hid.push(s)}
  if(H.requestFullscreen)try{H.requestFullscreen().then(()=>{fsOwn=true;if(!FS)document.exitFullscreen().catch(()=>{})},()=>{})}catch(e){}}
 else{for(const s of hid)s.inert=false;hid=[];scrollTo({top:fsY,behavior:'instant'});if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});fsOwn=false;if(S.sel)reveal(S.sel.b,S.sel.r,S.sel.c)}
 const p=$('.ps');on&&p?p.focus({preventScroll:true}):$('#full').focus({preventScroll:true})}
/* full screen: Ctrl + wheel moves the diagram sideways, down = to later cycles, instead of the zoom of the browser. A pinch on a touchpad arrives as the same event */
addEventListener('wheel',e=>{if(!FS||!e.ctrlKey)return;e.preventDefault();const p=$('.ps');if(p)p.scrollLeft+=(e.deltaY||e.deltaX)*(e.deltaMode===1?33:e.deltaMode===2?p.clientWidth:1)},{passive:false,capture:true});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&FS&&fsOwn)fullScr(false)});
/* Esc: the browser ends its own full screen itself; where the chart only fills the window, this does */
document.addEventListener('keydown',e=>{if(FS&&e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopPropagation();if(!pop.hidden){menu(false,true);return}fullScr(false)}},true);
let fw=0;new ResizeObserver(()=>{const w=fig.clientWidth;if(w===fw)return;fw=w;size();mark()}).observe(fig);
/* the tour changes the chart: this remembers what the reader had, and returns the way back to it */
function keep(){const o=Object.assign({},S),p=$('.ps'),at=p?[p.scrollLeft,p.scrollTop]:[0,0],zb=ZB,sel=S.sel&&{...S.sel},k=S.selK;
 return ()=>{if(S.cmp!==o.cmp)return;if(S.m!==o.m)setM(o.m);if(S.m!==o.m)return;setRun(o.run);S.g=o.g;S.st=o.st;S.src=o.src;S.note=o.note;S.sel=sel;S.selK=k;bar();draw();ZB=zb;zback();S.z=o.z;size();const p=$('.ps');if(p){p.scrollLeft=at[0];p.scrollTop=at[1]}mark();renderPanel();readout();setURL()}}
window.XSPipe={keep,fullScr,redraw:()=>{bar();prog()},S,SEG,setUser,setM,get cw(){return cw},select,clear,addProgram,program:m=>PROG[m]};
})();
