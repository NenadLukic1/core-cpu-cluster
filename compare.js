/* Compare mode for the XiangShan Kunminghu guide.
   A "Compare" switch next to the Branch picker marks, on every diagram, what differs from the other branch
   (kunminghu-v2 against kunminghu-v3). Data: compare-data.js (window.XS_DIFF), large, so it is fetched only the first
   time the switch is on (or on load when the stored state is on); until it arrives nothing is marked. The switch state is kept in
   localStorage 'xs-compare', so it survives page and branch changes.
   The Instruction Pipeline Diagram page ('pipe') has no blocks to mark: there the switch only sends the event 'xs-compare'
   {detail:{on}}, and the page itself shows the other branch's chart too; compare-data.js is not fetched.
   Everything here works on the rendered page: after each re-render of the drawing (#zoom) or the panel, a
   MutationObserver re-applies the marks. With the switch off, nothing on the page is changed. */
(function(){
'use strict';
const svg=document.getElementById('zoom'),btn=document.getElementById('xscmp'),panel=document.getElementById('panel');
if(!svg||!btn)return;
const fig=svg.closest('.fig')||svg;
const CFG=window.XS_BRCFG||{},BR=CFG.br||(/\/v3\//.test(location.pathname)?'v3':'v2'),OT=BR==='v3'?'v2':'v3';
const PATH=location.pathname,PAGE=/\/core-blocks\//.test(PATH)?'cb':/\/scheduler-guide\//.test(PATH)?'sched':/\/l2-chi-l3-guide\//.test(PATH)?'chi':/\/pipeline-chart\//.test(PATH)?'pipe':'main';
const NS='http://www.w3.org/2000/svg';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeHref=h=>{h=String(h||'');return /^(https?:)?\/\//i.test(h)||/^[\w.\/#?=&%-]+$/.test(h)?h:'#'};

/* ---------- styles (all scoped to html.xsc-on or to elements this script adds) ---------- */
const css=`
:root{--xsc-n:light-dark(#00804f,#3fd08e);--xsc-c:light-dark(#b45f00,#ffb547);--xsc-g:light-dark(#c8261c,#ff7268);--xsc-nT:light-dark(#dff5ea,#0f2e20);--xsc-cT:light-dark(#fff0d6,#3a2a08);--xsc-gT:light-dark(#fde3e1,#3a1513)}
html.xsc-on #zoom .xsc-same:not(.dimb):not(.dim):not(.xsc-lit){opacity:.36;transition:opacity .15s}
html.xsc-on #zoom .xsc-same:hover,html.xsc-on #zoom .xsc-same:focus-visible{opacity:.9}
html.xsc-on #zoom .xsc-esame:not(.loff):not(.dim){opacity:.42}
#zoom .xsc-ov{pointer-events:none}
.xsc-col{min-width:0;display:flex;flex-direction:column}
.xsc-top,.xsc-sum{font:14px/1.4 Figtree,system-ui,sans-serif;color:var(--ink)}
.xsc-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 10px}
.xsc-lab{font-weight:800;font-size:13px;color:var(--mute);margin-right:2px}
.xsc-none{color:var(--mute);font-size:13.5px}
.xsc-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:2px 12px;border-radius:18px;border:1.5px solid var(--xsc-s,var(--line));background:var(--card);color:var(--ink);font:600 14px Figtree,system-ui,sans-serif;cursor:pointer;text-align:left}
.xsc-chip b{font-weight:800;color:var(--xsc-s)}
.xsc-chip:hover{background:var(--xsc-sT,var(--tint))}
.xsc-chip[aria-expanded=true]{background:var(--xsc-sT,var(--tint));box-shadow:inset 0 0 0 1px var(--xsc-s)}
.xsc-chip:focus-visible,.xsc-sum button:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.xsc-why{flex-basis:100%;margin:2px 0 0;padding:8px 12px;border-left:3px solid var(--xsc-s,var(--line));background:var(--tint);border-radius:0 8px 8px 0;max-width:none;font-size:14px}
.xsc-why[hidden]{display:none}
.xsc-sum{margin:10px 0 0;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:12px 16px 12px}
.xsc-sumh{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;margin:0 0 6px}
.xsc-sumh b{font-weight:800;font-size:15px}
.xsc-key{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:12.5px;color:var(--mute)}
.xsc-key span{display:inline-flex;align-items:center;gap:5px}
.xsc-m{display:inline-grid;place-items:center;flex:none;width:18px;height:18px;border-radius:50%;border:2px solid var(--xsc-s);background:var(--card);color:var(--xsc-s);font:800 11.5px/1 Figtree,system-ui,sans-serif}
.xsc-sum ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.xsc-sum li button{width:100%;display:flex;gap:8px;align-items:flex-start;text-align:left;min-height:36px;padding:6px 10px;border-radius:9px;border:1.5px solid transparent;background:var(--tint);color:var(--ink);font:500 14px/1.4 Figtree,system-ui,sans-serif;cursor:pointer}
.xsc-sum li button:hover{border-color:var(--line)}
.xsc-sum li button[aria-pressed=true]{border-color:var(--blue);background:color-mix(in srgb,var(--blue) 12%,var(--card))}
.xsc-sum li button i{flex:none;font-style:normal;font-weight:800;color:var(--blue);width:1.1em}
.xsc-sum p{margin:0;color:var(--mute);font-size:13.5px;max-width:none}
.xsc-hid{display:none!important}
.xsc-tab{margin:8px 0 12px;border-top:1px solid var(--line);padding-top:10px}
.xsc-st{display:flex;align-items:center;gap:8px;margin:0 0 4px;font-weight:700;font-size:14px;max-width:none}
.xsc-oth{margin:0 0 6px;font-size:13px;color:var(--mute);max-width:none}
.xsc-tab table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.4}
.xsc-tab th,.xsc-tab td{padding:6px 6px;vertical-align:top;text-align:left;overflow-wrap:anywhere;border-bottom:1px solid var(--line)}
.xsc-tab thead th{font-size:12.5px;font-weight:800;color:var(--mute);text-transform:uppercase;letter-spacing:.05em;border-bottom:1.5px solid var(--line)}
.xsc-tab thead th.xsc-cur{color:var(--ink)}
.xsc-tab tbody th{font-weight:400;color:var(--mute);width:31%}
.xsc-tab td{font-weight:600}
.xsc-tab tr.xsc-chg>*{background:var(--xsc-cT)}
.xsc-tab tr.xsc-chg>th{box-shadow:inset 3px 0 0 var(--xsc-c);color:var(--ink)}
.xsc-tab .xsc-nil{color:var(--mute);font-weight:400}
.xsc-srcs{display:grid;grid-template-columns:31% minmax(0,1fr) minmax(0,1fr);gap:4px 0;margin:8px 0 0;font-size:12.5px;color:var(--mute)}
.xsc-srcs>div{padding:0 6px;overflow-wrap:anywhere}
.xsc-srcs a{color:var(--blue)}
.xsc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media(max-width:560px){.xsc-tab table,.xsc-srcs{font-size:13px}.xsc-tab tbody th{width:28%}.xsc-srcs{grid-template-columns:28% minmax(0,1fr) minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){html.xsc-on #zoom .xsc-same{transition:none}}
`;
const st=document.createElement('style');st.id='xsc-css';st.textContent=css;document.head.appendChild(st);

/* ---------- where we are ---------- */
function levelKey(){const q=new URLSearchParams(location.search);
 if(PAGE==='main'){const up=document.getElementById('lvUp');if(!up)return 'core';return up.style.visibility==='hidden'?'cluster':({cpu:'core',cluster:'cpu'}[up.dataset.to]||'core')}
 if(PAGE==='cb'){const a=document.querySelector('#sideL a[data-b][aria-current="true"]');return a?a.dataset.b:(q.get('b')||'bp')}
 if(PAGE==='sched'){const s=q.get('s')||'overview';if(s!=='iq')return s;const sel=document.getElementById('iqsel');return 'iq:'+(sel&&sel.value||q.get('q')||'int0')}
 if(PAGE==='pipe')return q.get('run')==='cold'?'cold':'warm';
 return (q.get('s')||'path').toLowerCase()}
/* shared with help.js (drawing-change detection for the help button's shine): the page type and this level's key */
window.XS_PAGE=PAGE;window.XS_LEVELKEY=levelKey;
function entryFor(P,k){const E=P[k];if(E&&(E[BR]===undefined||E[BR]===k))return E;
 for(const K in P){const F=P[K];if(F&&F[BR]===k)return F}
 return null}
/* the scheduler and CHI pages show their default level when ?s= names a level they lack (e.g. ?s=mem on V3 after a
   branch switch) without fixing the URL: check the entry against the blocks actually drawn, else use the default level */
function fits(E){const m=E&&E['blocks_'+BR];if(!m||!Object.keys(m).length)return true;return blocks().some(([id])=>id in m)}
function entry(){const D=window.XS_DIFF,P=D&&D.pages&&D.pages[PAGE];if(!P)return null;const k=levelKey(),E=entryFor(P,k);
 if(PAGE!=='sched'&&PAGE!=='chi'||E&&fits(E))return E;
 const d=PAGE==='sched'?'overview':'path',F=k!==d&&!k.startsWith('iq:')?entryFor(P,d):null;return F&&fits(F)?F:E}
/* the level key the marks are for (cache key for the chips and summary rows) */
function curKey(){const E=entry();if(!E)return levelKey();const P=window.XS_DIFF.pages[PAGE];for(const K in P)if(P[K]===E)return K;return levelKey()}
/* block ids as the diff data uses them: on the main page data-k, data-c, 'nd:'+data-nd, or data-go:data-n with #1, #2 ... for repeats */
function blocks(){const out=[],seen={};
 for(const g of svg.querySelectorAll(PAGE==='main'?'g[data-k],g[data-c],g[data-nd],g[data-go][data-n]':'g[data-nd]')){const d=g.dataset;let id;
  if(PAGE!=='main')id=d.nd;
  else if(d.k!=null)id=d.k;else if(d.c!=null)id=d.c;else if(d.nd!=null)id='nd:'+d.nd;else{const b=d.go+':'+d.n,n=seen[b]=(seen[b]||0)+1;id=n>1?b+'#'+(n-1):b}
  out.push([id,g])}
 return out}
const rectOf=g=>{const r=g.querySelector(':scope>rect');if(!r)return null;const v=a=>parseFloat(r.getAttribute(a));const b={x:v('x'),y:v('y'),w:v('width'),h:v('height')};return isFinite(b.x+b.y+b.w+b.h)?b:null};
function edgeKeys(el){const t=(el.dataset.e||'').trim().split(/\s+/).filter(Boolean);if(!t.length)return [];if(t.length===1)return [t[0]+'>'];return t.slice(1).map(b=>t[0]+'>'+b)}
/* the block the page has selected: its own pressed state, the dashed selection ring, or the blue highlight ring (main page) */
function selected(bl){
 const p=svg.querySelector('g[aria-pressed="true"]');if(p){const f=bl.find(x=>x[1]===p);if(f)return f}
 for(const [id,g] of bl){const rs=g.querySelectorAll(':scope>rect[stroke-dasharray="5 4"]');if(rs.length&&rs[rs.length-1]!==g.querySelector(':scope>rect'))return [id,g]}
 const hl=[...svg.querySelectorAll('rect.hl')];
 if(hl.length===1){const v=a=>parseFloat(hl[0].getAttribute(a)),H={x:v('x'),y:v('y'),w:v('width'),h:v('height')};
  for(const x of bl){const r=rectOf(x[1]);if(r&&Math.abs(r.x-H.x-3)<1.6&&Math.abs(r.y-H.y-3)<1.6&&Math.abs(r.w-H.w+6)<1.6&&Math.abs(r.h-H.h+6)<1.6)return x}}
 return null}

/* ---------- state ---------- */
let on=false;try{on=localStorage.getItem('xs-compare')==='1'}catch(e){}
let lastKey=null,hi=null,chip=null,wrap=null;
/* the diff data: fetched once, from the site root, the first time it is needed */
let data=window.XS_DIFF?'ok':'idle';
function load(){if(data!=='idle')return;if(window.XS_DIFF){data='ok';return}
 data='loading';const d=+CFG.depth,pre=d>0?'../'.repeat(d):'./',s=document.createElement('script');s.src=pre+'compare-data.js';s.async=true;
 s.onload=()=>{data=window.XS_DIFF?'ok':'fail';run()};
 s.onerror=()=>{data='fail';s.remove();run()};
 document.head.appendChild(s)}
const top=document.createElement('div');top.className='xsc-top';top.id='xsc-top';
const sum=document.createElement('section');sum.className='xsc-sum';sum.id='xsc-sum';sum.setAttribute('aria-label','What changed here');
const SYM={new:'+',changed:'Δ',gone:'−'},SV={new:'n',changed:'c',gone:'g'};
const mark=s=>`<span class="xsc-m" style="--xsc-s:var(--xsc-${SV[s]})" aria-hidden="true">${SYM[s]}</span>`;
const brN=b=>b==='v3'?'V3':'V2';

function mount(){if(top.isConnected)return;const par=fig.parentElement;
 if(par&&par.classList.contains('figw')){par.insertBefore(top,fig);par.appendChild(sum)}
 else{wrap=document.createElement('div');wrap.className='xsc-col';par.insertBefore(wrap,fig);wrap.append(top,fig,sum)}}
function unmount(){top.remove();sum.remove();if(wrap){wrap.parentElement.insertBefore(fig,wrap);wrap.remove();wrap=null}}

/* blocks of the other branch with no counterpart here: the curated list, else every block the data marks gone (on V2) or new (on V3) */
function chipList(E){const v3=BR==='v3',l=v3?E.gone:E.added;if(l&&l.length)return l;const m=E['blocks_'+OT]||{},want=v3?'gone':'new',out=[];
 for(const id in m)if(m[id]&&m[id].status===want)out.push(v3?{v2id:id,label:m[id].label||id,where:'No note yet on where this job went in V3.'}:{v3id:id,label:m[id].label||id,why:'No note yet on why V3 added it.'});return out}
/* chips above the drawing and the "What changed here" list under it: rebuilt only when the level changes */
function buildText(E,key){lastKey=key;hi=null;chip=null;
 if(!E){top.innerHTML=`<span class="xsc-none">No comparison with ${brN(OT)} for this drawing.</span>`;sum.hidden=true;sum.innerHTML='';return}
 const v3=BR==='v3',list=chipList(E),s=v3?'gone':'new',lab=v3?'Gone in V3:':'New in V3:';
 if(E[OT]===null){top.innerHTML=`<span class="xsc-lab">${v3?'New in V3:':'Gone in V3:'}</span><span class="xsc-none">this whole drawing has no ${brN(OT)} counterpart.</span>`}
 else top.innerHTML=`<span class="xsc-lab" id="xsc-lab">${lab}</span>`+(list.length?list.map((x,i)=>`<button type="button" class="xsc-chip" data-i="${i}" aria-expanded="false" aria-controls="xsc-why" style="--xsc-s:var(--xsc-${SV[s]});--xsc-sT:var(--xsc-${SV[s]}T)"><b aria-hidden="true">${SYM[s]}</b>${esc(x.label)}</button>`).join(''):`<span class="xsc-none">${v3?'nothing: every V2 block here is still in V3.':'nothing: every V3 block here was already in V2.'}</span>`)+`<p class="xsc-why" id="xsc-why" aria-live="polite" hidden></p>`;
 const items=E.summary||[],ks=v3?['new','changed']:['changed','gone'];
 sum.hidden=false;
 sum.innerHTML=`<div class="xsc-sumh"><b>What changed here</b><span class="xsc-key">${ks.map(k=>`<span>${mark(k)}${k==='new'?'new in V3':k==='changed'?'changed':'gone in V3'}</span>`).join('')}<span>faded: same in V2 and V3</span></span></div>`+
  (items.length?`<ul>${items.map((x,i)=>`<li><button type="button" data-s="${i}" aria-pressed="false"><i aria-hidden="true">›</i><span>${esc(x.text)}</span></button></li>`).join('')}</ul>`:`<p>${E[OT]===null?`This drawing exists only in ${brN(BR)}.`:'No summary for this drawing yet. The marks on the blocks show what differs.'}</p>`)}
top.addEventListener('click',e=>{const b=e.target.closest('.xsc-chip');if(!b)return;const E=entry();if(!E)return;const i=+b.dataset.i,v3=BR==='v3',x=chipList(E)[i];if(!x)return;
 chip=chip===i?null:i;top.querySelectorAll('.xsc-chip').forEach(c=>c.setAttribute('aria-expanded',String(+c.dataset.i===chip)));
 const w=top.querySelector('#xsc-why');if(!w)return;w.hidden=chip===null;w.style.setProperty('--xsc-s',`var(--xsc-${v3?'g':'n'})`);
 w.innerHTML=chip===null?'':`<b>${esc(x.label)}</b>${v3?' (V2 only)':' (new in V3)'}: ${esc(v3?x.where:x.why)}`});
sum.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;const i=+b.dataset.s;hi=hi===i?null:i;
 sum.querySelectorAll('button[data-s]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.s===hi)));applySvg()});

/* ---------- the drawing ---------- */
function el(n,a){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e}
function clearSvg(){svg.querySelectorAll('.xsc-ov').forEach(e=>e.remove());
 svg.querySelectorAll('.xsc-same,.xsc-new,.xsc-changed,.xsc-gone,.xsc-lit,.xsc-esame,.xsc-enew,.xsc-egone').forEach(e=>e.classList.remove('xsc-same','xsc-new','xsc-changed','xsc-gone','xsc-lit','xsc-esame','xsc-enew','xsc-egone'))}
function applySvg(){clearSvg();if(!on)return;const E=entry();if(!E)return;
 const map=E['blocks_'+BR]||{},edges=E['edges_'+BR]||{},bl=blocks(),sel=selected(bl),lit=new Set(hi!=null&&E.summary&&E.summary[hi]?(E.summary[hi][BR+'ids']||[]):[]);
 for(const [id,g] of bl){const B=map[id];const r=rectOf(g);
  if(B&&B.status==='same'&&!(sel&&sel[1]===g)&&!lit.has(id))g.classList.add('xsc-same');
  if(B&&B.status!=='same'&&SYM[B.status]&&r){const c=`var(--xsc-${SV[B.status]})`,o=el('g',{class:'xsc-ov','aria-hidden':'true'});
   o.appendChild(el('rect',{x:r.x-2.5,y:r.y-2.5,width:r.w+5,height:r.h+5,rx:9,style:`fill:none;stroke:${c};stroke-width:2.5px${B.status==='gone'?';stroke-dasharray:6 3':''}`}));
   const cx=r.x+1,cy=r.y+1;o.appendChild(el('circle',{cx,cy,r:8.5,style:`fill:var(--card);stroke:${c};stroke-width:2px`}));
   const t=el('text',{x:cx,y:cy+4,style:`fill:${c};font:800 12.5px Figtree,system-ui,sans-serif;text-anchor:middle;paint-order:normal;stroke:none`});t.textContent=SYM[B.status];o.appendChild(t);
   const tt=el('title',{});tt.textContent=(B.status==='new'?'New in V3':B.status==='gone'?'Gone in V3':'Changed in V3')+(B.label?': '+B.label:'');o.appendChild(tt);
   g.appendChild(o)}
  if(lit.has(id)&&r){g.classList.add('xsc-lit');const o=el('g',{class:'xsc-ov','aria-hidden':'true'});o.appendChild(el('rect',{x:r.x-6,y:r.y-6,width:r.w+12,height:r.h+12,rx:12,style:'fill:none;stroke:var(--blue);stroke-width:3.5px'}));g.appendChild(o)}}
 for(const e of svg.querySelectorAll('[data-e]')){if(e.closest('.xsc-ov'))continue;const ks=edgeKeys(e).map(k=>edges[k]).filter(Boolean);if(!ks.length)continue;
  const s=ks.includes('new')?'new':ks.includes('gone')?'gone':'same';
  if(s==='same'){e.classList.add('xsc-esame');continue}
  e.classList.add('xsc-e'+s);const w=parseFloat(getComputedStyle(e).strokeWidth)||2,c=e.cloneNode(false);
  for(const a of ['marker-end','marker-start','data-e','data-w','data-f','id','class','tabindex'])c.removeAttribute(a);
  c.setAttribute('class','xsc-ov');c.setAttribute('aria-hidden','true');
  c.setAttribute('style',`fill:none;stroke:var(--xsc-${SV[s]});stroke-width:${w+7}px;opacity:.38;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:${s==='gone'?'7 5':'none'}`);
  e.parentNode.insertBefore(c,e)}}

/* ---------- the panel: a V2 | V3 table in place of the page's fact list ---------- */
function cell(v){return v==null||v===''?`<span class="xsc-nil">—</span>`:esc(v)}
function srcList(a){return a&&a.length?a.map(([t,h])=>`<a href="${esc(safeHref(h))}">${esc(t)}</a>`).join(', '):'<span class="xsc-nil">—</span>'}
function clearPanel(){if(!panel)return;panel.querySelectorAll('.xsc-tab').forEach(e=>e.remove());panel.querySelectorAll('.xsc-hid').forEach(e=>{e.classList.remove('xsc-hid');if(!e.classList.length)e.removeAttribute('class')})}
function applyPanel(){clearPanel();if(!on||!panel)return;const E=entry();if(!E)return;const s=selected(blocks());if(!s)return;
 const map=E['blocks_'+BR]||{},B=map[s[0]];if(!B)return;
 const om=E['blocks_'+OT]||{},O=B.other!=null?om[B.other]:null,stx={same:'Same in V2 and V3',changed:'Changed in V3',new:'New in V3: no V2 counterpart',gone:'Gone in V3: V2 only'}[B.status]||'';
 const rows=B.rows||[],d=document.createElement('div');d.className='xsc-tab';d.setAttribute('role','group');d.setAttribute('aria-label','V2 and V3 compared');
 d.innerHTML=`<p class="xsc-st">${B.status==='same'?'':mark(B.status)}${esc(stx)}</p>`+
  (O&&O.label&&O.label!==B.label?`<p class="xsc-oth">In ${brN(OT)}: ${esc(O.label)}</p>`:'')+
  (rows.length?`<table><thead><tr><th scope="col">Fact</th><th scope="col"${BR==='v2'?' class="xsc-cur"':''}>V2</th><th scope="col"${BR==='v3'?' class="xsc-cur"':''}>V3</th></tr></thead><tbody>${rows.map(r=>`<tr${r[3]?' class="xsc-chg"':''}><th scope="row">${r[3]?'<span class="xsc-sr">Changed: </span>':''}${esc(r[0])}</th><td>${cell(r[1])}</td><td>${cell(r[2])}</td></tr>`).join('')}</tbody></table>`:'')+
  ((B.src_v2&&B.src_v2.length)||(B.src_v3&&B.src_v3.length)?`<div class="xsc-srcs"><div>Source</div><div>${srcList(B.src_v2)}</div><div>${srcList(B.src_v3)}</div></div>`:'');
 const dl=panel.querySelector('dl');
 if(dl){dl.classList.add('xsc-hid');const nx=dl.nextElementSibling;if(nx&&nx.matches('.srcs,.src'))nx.classList.add('xsc-hid');dl.after(d)}
 else{const a=panel.querySelector('.nav,.hint');a?a.before(d):panel.appendChild(d)}}

/* ---------- re-apply after every re-render ---------- */
const mo=new MutationObserver(()=>run());
function watch(){mo.observe(svg,{childList:true});if(panel)mo.observe(panel,{childList:true})}
function run(){if(PAGE==='pipe')return;mo.disconnect();try{
 if(on&&data!=='ok'){load();clearSvg();clearPanel();
  if(data==='fail'){mount();if(lastKey!=='fail'){lastKey='fail';top.innerHTML=`<span class="xsc-none">The comparison data could not be loaded. Turn Compare off and on to try again.</span>`;sum.hidden=true;sum.innerHTML=''}}
  else{unmount();lastKey=null}}
 else if(on){mount();const k=curKey()+'|'+BR;if(k!==lastKey)buildText(entry(),k);applySvg();applyPanel()}
 else{clearSvg();clearPanel();unmount();lastKey=null}
}catch(e){if(window.console)console.error(e)}finally{mo.takeRecords();if(on)watch()}}
function set(v){on=v;if(v&&data==='fail')data='idle';try{localStorage.setItem('xs-compare',v?'1':'0')}catch(e){}btn.setAttribute('aria-pressed',String(v));document.documentElement.classList.toggle('xsc-on',v);if(PAGE==='pipe')dispatchEvent(new CustomEvent('xs-compare',{detail:{on:v}}));run()}
if(PAGE==='pipe')btn.title='Show the V2 and V3 charts together';
btn.addEventListener('click',()=>set(!on));
btn.setAttribute('aria-pressed',String(on));
if(on){document.documentElement.classList.add('xsc-on');run()}
window.XSCompare={set,refresh:run,get on(){return on}};
})();
