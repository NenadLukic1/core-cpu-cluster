/* Help for the XiangShan Kunminghu guide: the "?" button left of Compare.
   - Shine: on the very first load in a browser the "?" glows until the reader has made 2 drawing changes (another
     level or drawing, in the page or on another page; a branch switch or a reload of the same drawing does not count),
     or clicks it. State in localStorage 'xs-help' {shine:1|0, n:changes so far, last:'page:level'}.
   - Menu: "Take the tour" and "All buttons on this page" (also the "?" key).
   - Button list: a dialog with one line per control of this page type, from help-content.js.
   - Tour: a spotlight on the real control and a bubble (Previous / Pause or Play / Next, Esc ends), a bottom sheet at
     <= 700 px. It plays by itself from the moment it is opened: a step stays as long as its text takes to read (a bar
     shows the time left), then the tour does the step's "Try it" itself and moves on. The reader may do the "Try it"
     first. A press somewhere else on the page pauses it. The clock stops while the tab is hidden. The state lives in
     sessionStorage 'xs-tour' {i:step, k:page type if it is that page's own tour, play:0|1, nav:1 when the tour itself navigated}, so it continues on another page.
   help-content.js (window.XS_HELP) is loaded only on first use of the menu, the "?" key or a running tour.

   ---------------- help-content.js format (window.XS_HELP) ----------------
   {
    version: 1,
    vars: {v2:{branch:'kunminghu-v2', config:'KunminghuV2Config', commit:'f2145ad6', ...},
           v3:{...}},                // {name} in any title / text / prompt / sheet cell is replaced by vars[branch][name]
    tour: [Step, ...],                 // the tour of the guide, started on every page without a tour of its own
    tours: {pipe:[Step, ...]},         // optional: the page's own tour, started by its "?"
    tourEnd: {pipe:'fn:name'},         // optional: runs on that page when its own tour ends
    sheets: {main:[Row...], cb:[Row...], sched:[Row...], chi:[Row...], pipe:[Row...]},
    sheetTitles: {main:'...', cb:'...', sched:'...', chi:'...', pipe:'...'},   // optional subtitle of the button list
    fn: {name: function(api){...}, ...}                            // optional helpers, referenced as 'fn:name'
   }
   Any string field below may instead be {v2:..., v3:...}: the value for the branch the reader is on is used.
   Step = {
    id:     'rob',                                // unique name (tests, debugging)
    page:   'main' | 'cb' | 'sched' | 'chi' | 'pipe' | '*',// the page type the step is shown on ('*': any)
    level:  'core' | 'int' | 'iq:*' | '*',        // the level key as compare.js's XS_LEVELKEY() returns it:
                                                  //   main: cpu|core; cb: the block (bp, ftq, rob...);
                                                  //   sched: overview|int|fp|vec|mem|iq:<queue>; chi: path|l2|chi|l3|tx..|rx..; pipe: warm|cold
                                                  //   '*' or omitted: any level; a trailing '*' matches a prefix
                                                  // If the reader is elsewhere when the step is opened (Back / Next / start),
                                                  // the tour goes there: in-page on the main page, else by URL.
    target: Target,                               // what the spotlight surrounds; null or not found: no hole, bubble centred
    anchor: Target,                               // optional: place the bubble beside this (and the target) instead
    place:  'right'|'left'|'bottom'|'top'|'top-end', // optional preferred bubble side (wide screens); it flips to fit
                                                  //   ('top-end': above, right-aligned with the target)
    title:  'text', text: 'HTML',                 // trusted HTML from this site (b, i, kbd, a...)
    prep:   'fn:name',                            // optional; runs before the step shows; may return an undo function
                                                  //   built in: 'fn:openSide' opens the sections drawer on narrow screens
    try:    null | {                              // a "Try it" step: waits for the reader's real action, then moves on
      event:  'click' | 'dblclick' | 'level',     // what the tour (or Next) performs on try.target ('level': goes to expect.level)
      target: Target,                             // defaults to step.target; the reader's click/dblclick/Enter inside it starts the check
      prompt: 'Try it: ... (HTML)',
      expect: Expect,                             // when this holds the step is done (checked for 2.5 s after each action;
                                                  //   a {level} expect is also checked on every page load and level change)
      doit:   'fn:name' | 'selector',             // optional: replaces the default action of the tour
      then:   {title, text, target, place, dim, align, auto}  // optional: once done, the step stays and shows this
                                                  //   (e.g. the next thing to look at) before moving on;
                                                  //   auto: 'fn:name' runs while the tour plays, and returns its undo
    },
    dim:    false,                                // optional: no dimming, only the ring (the reader should see the page)
    align:  'end'                                 // optional: scroll the target to the bottom of the screen, not the middle
   }
   Target = 'css selector' | ['selector', ...] (the spotlight covers them all) | 'fn:name' (returns Element(s) or null)
   Expect = 'css selector' (an element matches) | {sel:'selector', text:'regex, case-insensitive'}
          | {level:'page:level'} (e.g. 'sched:int', 'sched:iq:*', 'main:cpu') | 'fn:name' (returns true when done)
   Row    = [control, what it does, keys]  (HTML strings; keys '' when there is no shortcut)
          | [control, what it does, keys, 'desk']  (left out on touch screens, e.g. the sidebar toggle)
          | [group name] | [group name, 'desk']  (starts a new group; on wide screens the groups flow in two columns)
            On touch screens the keys column is not shown.
   fn helpers get one argument, api = {br, page, level(), drawKey(), q(sel), qa(sel), click(el), dblclick(el), visible(el),
   openSide() (as 'fn:openSide', returns its undo), sheet() (bottom-sheet layout), touch() (touch screen)}.
   {click} {Click} {dbl} {Dbl} in any text become click / double-click, or tap / double-tap on a touch screen.
   class="xsh-kb" marks keyboard-only text in the tour: hidden on touch screens.
*/
(function(){
'use strict';
if(window.XSHelp)return;
const btn=document.getElementById('xshelp');if(!btn)return;
const CFG=window.XS_BRCFG||{},BR=CFG.br||(/\/v3\//.test(location.pathname)?'v3':'v2'),DEPTH=+CFG.depth||0;
const SITE=DEPTH?'../'.repeat(DEPTH):'./',BROOT=SITE+(BR==='v3'?'v3/':'');
const PATH=location.pathname,PAGE=window.XS_PAGE||(/\/core-blocks\//.test(PATH)?'cb':/\/scheduler-guide\//.test(PATH)?'sched':/\/l2-chi-l3-guide\//.test(PATH)?'chi':/\/pipeline-chart\//.test(PATH)?'pipe':'main');
const RM=matchMedia('(prefers-reduced-motion: reduce)'),TM=matchMedia('(pointer: coarse)');
const touch=()=>TM.matches;
/* {click} {Click} {dbl} {Dbl} in any text: the verbs for a mouse or a touch screen */
const verbs=()=>touch()?{click:'tap',Click:'Tap',dbl:'double-tap',Dbl:'Double-tap'}:{click:'click',Click:'Click',dbl:'double-click',Dbl:'Double-click'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function levelKey(){try{if(window.XS_LEVELKEY)return String(window.XS_LEVELKEY())}catch(e){}return location.search}
const drawKey=()=>PAGE+':'+levelKey();
const PAGES={main:'the main page',cb:'the core blocks page',sched:'the Schedulers guide',chi:'the CHI Link guide',pipe:'the Instruction Pipeline Diagram page'};

/* ---------- styles ---------- */
const css=`
#xshelp.xsh-shine{border-color:var(--blue);animation:xsh-glow 2.2s ease-in-out infinite}
@keyframes xsh-glow{0%,100%{box-shadow:0 0 0 1px color-mix(in srgb,var(--blue) 55%,transparent)}50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--blue) 28%,transparent),0 0 18px 4px color-mix(in srgb,var(--blue) 50%,transparent)}}
@media(prefers-reduced-motion:reduce){#xshelp.xsh-shine{animation:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 40%,transparent)}}
.xsh-menu{position:absolute;z-index:2147483001;min-width:230px;padding:6px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);box-shadow:0 10px 30px rgba(0,0,0,.18);font:600 15px/1.3 Figtree,system-ui,sans-serif}
.xsh-menu button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 14px;border:0;border-radius:9px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;white-space:nowrap}
.xsh-menu button:hover,.xsh-menu button:focus-visible{background:var(--tint);outline:none;box-shadow:inset 0 0 0 2px var(--blue)}
.xsh-menu button i{flex:none;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:color-mix(in srgb,var(--blue) 14%,var(--card));color:var(--blue);font:800 12px/1 Figtree,system-ui,sans-serif;font-style:normal}
.xsh-back{position:fixed;inset:0;z-index:2147483002;display:grid;place-items:center;padding:12px;background:rgba(8,12,18,.5)}
.xsh-dlg{position:relative;display:flex;flex-direction:column;width:min(760px,100%);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:hidden;padding:20px 22px 16px;border:1px solid var(--line);border-radius:18px;background:var(--card);color:var(--ink);box-shadow:0 20px 50px rgba(0,0,0,.3);font:15px/1.45 Figtree,system-ui,sans-serif}
.xsh-dlg h2{margin:0 44px 2px 0;font:800 20px/1.25 Figtree,system-ui,sans-serif}
.xsh-sub{margin:0 0 12px;color:var(--mute);font-size:14px}
.xsh-hd{flex:none}
.xsh-bd{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain}
.xsh-x{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:700 20px/1 Figtree,system-ui,sans-serif;cursor:pointer}
.xsh-x:hover{border-color:var(--ink)}
.xsh-dlg :focus-visible,.xsh-tip :focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.xsh-tip h2:focus,.xsh-tip h2:focus-visible,.xsh-dlg h2:focus{outline:none}
.xsh-tbl{width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.4}
.xsh-tbl th,.xsh-tbl td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.xsh-tbl thead th{font-size:12.5px;font-weight:800;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}
.xsh-tbl tbody th{font-weight:700;width:29%}
.xsh-tbl td.xsh-k{width:22%;color:var(--mute)}
.xsh-dlg kbd,.xsh-tip kbd{display:inline-block;min-width:1.4em;padding:0 6px;border:1px solid var(--line);border-bottom-width:2px;border-radius:6px;background:var(--tint);color:var(--ink);font:700 12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;text-align:center}
.xsh-dlg.xsh-wide{width:min(1240px,100%);padding:16px 20px 12px}
.xsh-wide h2{font-size:19px}.xsh-wide .xsh-sub{margin:0 0 6px}
.xsh-cols{columns:2 430px;column-gap:26px}
.xsh-grp{break-inside:avoid;margin:0 0 8px}
.xsh-grp h3{margin:0;padding:4px 0 2px;border-bottom:2px solid var(--line);color:var(--blue);font:800 12.5px/1.3 Figtree,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}
.xsh-wide .xsh-tbl{font-size:13.5px;line-height:1.3}
.xsh-wide .xsh-tbl th,.xsh-wide .xsh-tbl td{padding:3.5px 6px 3.5px 0}
.xsh-wide .xsh-tbl tbody th{width:31%}
.xsh-wide .xsh-tbl td.xsh-k{width:21%;padding-right:0}
.xsh-wide .xsh-tbl kbd{line-height:1.3;font-size:12px}
.xsh-wide .xsh-foot{margin:6px 0 0}
.xsh-tbl .k{width:17px;height:17px;line-height:15px!important;font-size:11px!important;margin-right:6px;vertical-align:-3px;overflow:visible}
.xsh-foot{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:12px 0 0}
.xsh-foot p{margin:0;color:var(--mute);font-size:13.5px}
.xsh-lnk{padding:6px 2px;border:0;background:none;color:var(--blue);font:700 15px Figtree,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
@media(max-height:820px) and (min-width:561px),(max-width:1100px) and (min-width:561px){.xsh-wide .xsh-tbl{line-height:1.22;font-size:13px}.xsh-wide .xsh-tbl th,.xsh-wide .xsh-tbl td{padding:1.5px 6px 1.5px 0}.xsh-dlg.xsh-wide{padding:12px 18px 10px}.xsh-wide h2{font-size:18px}.xsh-wide .xsh-sub{font-size:13px;margin:0 0 4px}.xsh-grp{margin:0 0 5px}.xsh-grp h3{padding:2px 0 1px}.xsh-wide .xsh-foot{margin:4px 0 0}}
@media(max-width:560px){.xsh-dlg{padding:16px 14px 12px}.xsh-tbl thead{display:none}.xsh-tbl tr{display:block;padding:8px 2px;border-bottom:1px solid var(--line)}.xsh-tbl th,.xsh-tbl td{display:inline;padding:0;border:0}.xsh-tbl tbody th{width:auto}.xsh-tbl tbody th::after{content:' — ';font-weight:400;color:var(--mute)}.xsh-tbl td.xsh-k{display:block;width:auto;margin-top:3px}.xsh-tbl td.xsh-k:empty{display:none}.xsh-wide .xsh-tbl th,.xsh-wide .xsh-tbl td{padding:0}.xsh-wide .xsh-tbl tbody th{width:auto}.xsh-wide .xsh-tbl td.xsh-k{width:auto}.xsh-wide .xsh-tbl tr{padding:6px 2px}}
#xsh-tour{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
.xsh-dim{position:fixed;background:rgba(8,12,18,.52);pointer-events:auto}
.xsh-ring{position:fixed;border:3px solid var(--blue);border-radius:12px;box-shadow:0 0 0 3px color-mix(in srgb,var(--card) 70%,transparent);pointer-events:none;transition:all .18s ease-out}
.xsh-tip{position:fixed;width:360px;max-width:calc(100vw - 24px);padding:16px 18px 14px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);box-shadow:0 14px 40px rgba(0,0,0,.28);font:15px/1.45 Figtree,system-ui,sans-serif;pointer-events:auto}
.xsh-tip.xsh-sheet{left:0!important;right:0;top:auto!important;bottom:0;width:auto;max-width:none;max-height:46vh;max-height:46dvh;overflow:auto;border-radius:18px 18px 0 0;border-bottom:0;padding:14px 16px calc(12px + env(safe-area-inset-bottom))}
.xsh-cnt{margin:0 30px 4px 0;color:var(--mute);font:700 12.5px/1.3 Figtree,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}
.xsh-tip h2{margin:0 30px 6px 0;font:800 18px/1.25 Figtree,system-ui,sans-serif;outline:none}
.xsh-tx p{margin:0 0 8px}.xsh-tx p:last-child{margin:0}
.xsh-tx a{color:var(--blue)}
.xsh-try{margin:10px 0 0;padding:8px 10px;border-left:3px solid var(--blue);border-radius:0 8px 8px 0;background:color-mix(in srgb,var(--blue) 10%,var(--card));font-weight:600}
.xsh-try.xsh-ok{border-color:#1a9a5a;background:color-mix(in srgb,#1a9a5a 14%,var(--card))}
.xsh-try.xsh-ok:has(+.xsh-tx){margin:0 0 8px}
.xsh-btns{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 0}
.xsh-btns .xsh-sp{flex:1}
.xsh-b{min-height:40px;padding:0 14px;border-radius:20px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:700 14.5px Figtree,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.xsh-b:hover{border-color:var(--ink)}
.xsh-b[disabled]{opacity:.4;cursor:default}
.xsh-b.xsh-pri{border-color:var(--blue);background:var(--blue);color:#fff}
.xsh-b.xsh-q{border-color:transparent;color:var(--mute);padding:0 8px}
.xsh-tip .xsh-x{top:10px;right:10px;width:34px;height:34px;font-size:18px}
@media(prefers-reduced-motion:reduce){.xsh-ring{transition:none}}
.xsh-bar{height:3px;margin:0 30px 8px 0;border-radius:2px;background:var(--line);overflow:hidden}
.xsh-bar i{display:block;height:100%;background:var(--blue);transform-origin:0 50%;transform:scaleX(0)}
.xsh-btns .xsh-b[data-t=play]{min-width:88px}
.xsh-touch .xsh-kb{display:none}
.xsh-tip.xsh-nodim{box-shadow:0 14px 40px rgba(0,0,0,.35),0 0 0 1px var(--line)}
`;
const st=document.createElement('style');st.id='xsh-css';st.textContent=css;document.head.appendChild(st);

/* ---------- shine ---------- */
const HK='xs-help';
function hRead(){try{const j=JSON.parse(localStorage.getItem(HK)||'null');return j&&typeof j==='object'?j:null}catch(e){return undefined}}
function hWrite(h){try{localStorage.setItem(HK,JSON.stringify(h))}catch(e){}}
let H=hRead();
if(H===null){H={shine:1,n:0,last:drawKey()};hWrite(H)}
function shineCheck(){if(!H||!H.shine)return;const h=hRead();if(h)H=h;if(!H.shine){paint();return}
 const k=drawKey();if(H.last&&H.last!==k)H.n=(+H.n||0)+1;H.last=k;if(H.n>=2)H.shine=0;hWrite(H);paint()}
function shineStop(){if(H&&H.shine){H.shine=0;hWrite(H)}paint()}
function paint(){btn.classList.toggle('xsh-shine',!!(H&&H.shine))}
shineCheck();
/* drawing changes inside the page re-render #zoom; page navigations are seen on the next page's load */
let ckT=0;const later=()=>{clearTimeout(ckT);ckT=setTimeout(()=>{shineCheck();tourLevelTick()},30)};
const svg=document.getElementById('zoom');
if(svg)new MutationObserver(later).observe(svg,{childList:true});
addEventListener('popstate',later);

/* ---------- content (lazy) ---------- */
let CP=null;
function content(){if(window.XS_HELP)return Promise.resolve(window.XS_HELP);if(CP)return CP;
 CP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=SITE+'help-content.js';s.async=true;
  s.onload=()=>window.XS_HELP?res(window.XS_HELP):rej(new Error('help-content.js: no XS_HELP'));
  s.onerror=()=>{CP=null;s.remove();rej(new Error('help-content.js could not be loaded'))};document.head.appendChild(s)});
 return CP}
const D=()=>window.XS_HELP||{};
const pick=v=>v&&typeof v==='object'&&!Array.isArray(v)&&('v2' in v||'v3' in v)?v[BR]:v;
function fill(s){s=pick(s);if(s==null)return '';const V=Object.assign(verbs(),(D().vars||{})[BR]||{});return String(s).replace(/\{(\w+)\}/g,(m,k)=>k in V?V[k]:m)}

/* ---------- helpers for content functions ---------- */
const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&getComputedStyle(el).visibility!=='hidden'};
function center(el){const r=el.getBoundingClientRect();return {clientX:r.left+r.width/2,clientY:r.top+r.height/2}}
function fire(el,type,detail){el.dispatchEvent(new MouseEvent(type,Object.assign({bubbles:true,cancelable:true,composed:true,view:window,detail,button:0},center(el))))}
function click(el){if(!el)return;if(typeof el.click==='function'&&!(el instanceof SVGElement)){el.click();return}const t=hit(el);fire(t,'mousedown',1);fire(t,'mouseup',1);fire(t,'click',1)}
/* the element a real pointer would hit at the centre of el (pages listen on the drawing, and re-render it after a click) */
function hit(el){const c=center(el),h=document.elementFromPoint(c.clientX,c.clientY);return h&&(h===el||el.contains(h))?h:el}
function dblclick(el,again){if(!el)return;let t=hit(el);fire(t,'mousedown',1);fire(t,'mouseup',1);fire(t,'click',1);
 /* the first click may have re-drawn the block: find it again */
 if(!el.isConnected&&again){el=again();if(!el)return}t=el.isConnected?hit(el):t;fire(t,'mousedown',2);fire(t,'mouseup',2);fire(t,'click',2);if(t.isConnected)fire(t,'dblclick',2)}
const BUILTIN={
 /* the sections list is a drawer on narrow screens: open it for the step, close it after */
 openSide(){const s=document.getElementById('side'),f=document.getElementById('sideF');if(!s||!f||!vis(f))return null;f.click();
  return ()=>{const b=document.getElementById('sideB');if(s.classList.contains('open')&&b)b.click()}}};
const api={br:BR,page:PAGE,level:levelKey,drawKey,q:s=>document.querySelector(s),qa:s=>[...document.querySelectorAll(s)],click,dblclick,visible:vis,
 openSide:()=>BUILTIN.openSide(),sheet:()=>sheetMode(),touch};
function callFn(ref){const n=String(ref).slice(3),F=D().fn||{},f=F[n]||BUILTIN[n];if(typeof f!=='function')return undefined;try{return f.call(F[n]?F:BUILTIN,api)}catch(e){console.error(e);return undefined}}
function resolve(t){t=pick(t);if(!t)return [];if(typeof t==='function')t=t(api);else if(typeof t==='string'&&t.startsWith('fn:'))t=callFn(t);
 if(!t)return [];if(t instanceof Element)return [t];
 const out=[];for(const x of (Array.isArray(t)?t:[t])){if(x instanceof Element){out.push(x);continue}if(typeof x!=='string')continue;
  let el=null;try{el=[...document.querySelectorAll(x)].find(vis)||document.querySelector(x)}catch(e){}if(el)out.push(el)}
 return out}
function levelOK(spec){spec=pick(spec);if(!spec)return true;const k=drawKey();return spec.endsWith('*')?k.startsWith(spec.slice(0,-1)):k===spec}
function expectOK(x){x=pick(x);if(!x)return false;
 if(typeof x==='function')return !!x(api);
 if(typeof x==='string'){if(x.startsWith('fn:'))return !!callFn(x);try{return !!document.querySelector(x)}catch(e){return false}}
 if(x.level)return levelOK(x.level);
 if(x.sel){let els=[];try{els=[...document.querySelectorAll(x.sel)]}catch(e){}if(!x.text)return els.length>0;const re=new RegExp(x.text,'i');return els.some(e=>re.test(e.textContent))}
 return false}
const isLevelExpect=x=>{x=pick(x);return !!(x&&typeof x==='object'&&x.level)};

/* ---------- where a step lives ---------- */
function stepHere(s){const p=pick(s.page)||'*';if(p!=='*'&&p!==PAGE)return false;const l=pick(s.level);return !l||l==='*'||levelOK(PAGE+':'+l)}
function urlFor(page,level){level=level&&level!=='*'?String(level).replace(/:?\*$/,''):'';
 const f={main:'index.html',cb:'core-blocks/index.html',sched:'scheduler-guide/index.html',chi:'l2-chi-l3-guide/index.html',pipe:'pipeline-chart/index.html'}[page]||'index.html';
 let q='';if(level){if(page==='main')q='?l='+level;else if(page==='cb')q='?b='+encodeURIComponent(level);else if(page==='pipe')q=level==='cold'?'?run=cold':'';
  else if(page==='sched'&&level.startsWith('iq'))q='?s=iq'+(level.length>3?'&q='+encodeURIComponent(level.slice(3)):'');else q='?s='+encodeURIComponent(level)}
 return BROOT+f+q}
/* go to page:level; in the page when the main page can switch level itself; returns true if the page will unload */
function goTo(page,level){page=page==='*'?PAGE:page;level=level&&level!=='*'?level:'';
 if(page===PAGE&&page==='main'&&level&&!level.includes('*')){const b=document.querySelector(`#sideL [data-lv="${level}"]`);if(b){b.click();return false}}
 if(page===PAGE&&!level)return false;
 location.href=urlFor(page,level);return true}

/* ---------- menu ---------- */
let menu=null;
function menuOpen(){if(menu){menuClose();return}shineStop();
 menu=document.createElement('div');menu.className='xsh-menu';menu.id='xsh-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Help');
 menu.innerHTML=`<button type="button" role="menuitem" data-a="tour"><i aria-hidden="true">▶</i>Take the tour</button><button type="button" role="menuitem" data-a="sheet"><i aria-hidden="true">?</i>All buttons on this page</button>`;
 document.body.appendChild(menu);btn.setAttribute('aria-expanded','true');
 const r=btn.getBoundingClientRect(),w=menu.offsetWidth;
 menu.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+scrollX+'px';menu.style.top=r.bottom+6+scrollY+'px';
 menu.querySelector('button').focus();
 content().catch(()=>{});}
function menuClose(back){if(!menu)return;menu.remove();menu=null;btn.setAttribute('aria-expanded','false');if(back)btn.focus()}
btn.addEventListener('click',e=>{e.stopPropagation();menuOpen()});
document.addEventListener('click',e=>{if(menu&&!menu.contains(e.target)&&e.target!==btn)menuClose(false);
 const a=menu&&e.target.closest&&e.target.closest('.xsh-menu [data-a]');if(a){const w=a.dataset.a;menuClose(false);if(w==='tour')tourStart();else sheetOpen()}});
document.addEventListener('keydown',e=>{if(!menu)return;const items=[...menu.querySelectorAll('button')],i=items.indexOf(document.activeElement);
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();menuClose(true)}
 else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus()}
 else if(e.key==='Home'||e.key==='End'){e.preventDefault();items[e.key==='Home'?0:items.length-1].focus()}
 else if(e.key==='Tab')menuClose(false)},true);

/* ---------- the button list ---------- */
let dlg=null,dlgBack=null;
function focusables(root){return [...root.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(e=>!e.disabled&&vis(e))}
async function sheetOpen(){shineStop();if(dlg)return;let C;try{C=await content()}catch(e){C={}}
 if(tour.on)tourEnd(false);
 const T=touch(),isG=r=>r.length===1||(r.length===2&&r[1]==='desk');
 /* rows of one string start a group; each group is its own small table, and the groups flow in two columns.
    On touch screens: no keys column, no 'desk' rows or groups */
 const groups=[];let skip=false;
 for(const r0 of ((C.sheets||{})[PAGE]||[])){if(isG(r0)){skip=T&&r0[1]==='desk';if(!skip)groups.push({h:fill(r0[0]),rows:[]});continue}
  if(skip||(T&&r0[3]==='desk'))continue;const r=r0.slice(0,3).map(fill);if(T)r[2]='';if(!groups.length)groups.push({h:'',rows:[]});groups[groups.length-1].rows.push(r)}
 const rows=[].concat(...groups.map(g=>g.rows));
 const tr=r=>`<tr><th scope="row">${r[0]}</th><td>${r[1]||''}</td>${T?'':`<td class="xsh-k">${r[2]||''}</td>`}</tr>`;
 const two=groups.length>1;const sub=fill((C.sheetTitles||{})[PAGE])||('On '+PAGES[PAGE]+', '+(BR==='v3'?'kunminghu-v3':'kunminghu-v2'));
 dlgBack=document.createElement('div');dlgBack.className='xsh-back'+(T?' xsh-touch':'');
 dlgBack.innerHTML=`<div class="xsh-dlg${two?' xsh-wide':''}" role="dialog" aria-modal="true" aria-labelledby="xsh-dh" id="xsh-sheet"><div class="xsh-hd"><h2 id="xsh-dh">All buttons on this page</h2><p class="xsh-sub">${sub}</p>
<button type="button" class="xsh-x" aria-label="Close">×</button></div><div class="xsh-bd">
${two?`<div class="xsh-cols">${groups.map(g=>`<div class="xsh-grp">${g.h?`<h3>${g.h}</h3>`:''}<table class="xsh-tbl"><tbody>${g.rows.map(tr).join('')}</tbody></table></div>`).join('')}</div>`:
 `<table class="xsh-tbl"><thead><tr><th scope="col">Control</th><th scope="col">What it does</th>${T?'':'<th scope="col">Keys</th>'}</tr></thead><tbody>${rows.map(tr).join('')||'<tr><td colspan="3">The list could not be loaded.</td></tr>'}</tbody></table>`}
</div><div class="xsh-foot"><button type="button" class="xsh-lnk" data-a="replay">Replay the tour</button>${T?'<button type="button" class="xsh-b" data-a="close">Close</button>':'<p>Esc closes this list.</p>'}</div></div>`;
 document.body.appendChild(dlgBack);dlg=dlgBack.firstElementChild;
 dlgBack.addEventListener('click',e=>{if(e.target===dlgBack)sheetClose();else if(e.target.closest('.xsh-x,[data-a=close]'))sheetClose();else if(e.target.closest('[data-a=replay]')){sheetClose(true);tourStart()}});
 dlg.querySelector('.xsh-x').focus()}
function sheetClose(noFocus){if(!dlgBack)return;dlgBack.remove();dlgBack=dlg=null;if(!noFocus)btn.focus()}
/* Tab and Shift+Tab cycle through root's controls (and extra elements, e.g. the "Try it" block) only */
function trap(e,root,extra){const f=(extra||[]).concat(focusables(root));if(!f.length)return;const i=f.indexOf(document.activeElement);e.preventDefault();
 const n=f.length,j=i<0?(e.shiftKey?n-1:0):(i+(e.shiftKey?n-1:1))%n;f[j].focus({preventScroll:f[j].closest&&!!f[j].closest('#xsh-tip,.xsh-dlg')})}
document.addEventListener('keydown',e=>{
 if(dlg){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();sheetClose()}else if(e.key==='Tab')trap(e,dlg);return}
 if(e.key==='?'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;e.preventDefault();menuClose(false);sheetOpen()}},true);

/* ---------- the tour ---------- */
const TK='xs-tour';
function tRead(){try{return JSON.parse(sessionStorage.getItem(TK)||'null')}catch(e){return null}}
function tWrite(o){try{o?sessionStorage.setItem(TK,JSON.stringify(o)):sessionStorage.removeItem(TK)}catch(e){}}
const tour={on:false,k:'',i:0,phase:0,mode:'',steps:[],root:null,tip:null,ring:null,dims:[],undo:null,els:[],tryEls:[],raf:0,armed:0,done:false,paused:false,last:'',play:true,left:0,dur:1,acted:0,stop:null};
const tSave=nav=>tWrite(Object.assign({i:tour.i,play:tour.play?1:0},tour.k?{k:tour.k}:{},nav?{nav:1}:{}));
const sheetMode=()=>innerWidth<=700;
function steps(){return (tour.k?(D().tours||{})[tour.k]:D().tour)||[]}
/* the step as shown now: after a "Try it" with a 'then', its then-part replaces title, text, target... */
function cur(){const s=steps()[tour.i];if(!s||!tour.phase||!s.try||!s.try.then)return s;const t=s.try.then;
 return Object.assign({},s,{title:t.title||s.title,text:t.text,target:t.target||s.target,place:t.place||s.place,dim:'dim' in t?t.dim:s.dim,align:t.align,auto:t.auto,try:null,then:true})}
const modeKey=()=>sheetMode()+':'+vis(document.getElementById('sideF'));
async function tourStart(){shineStop();menuClose(false);sheetClose(true);let C;try{C=await content()}catch(e){return}
 if(tour.on)tourEnd(false);tour.k=(C.tours||{})[PAGE]?PAGE:'';if(!steps().length)return;tour.play=true;show(0)}
function build(){if(tour.root)return;const r=document.createElement('div');r.id='xsh-tour';
 r.innerHTML='<div class="xsh-dim"></div><div class="xsh-dim"></div><div class="xsh-dim"></div><div class="xsh-dim"></div><div class="xsh-ring" hidden></div><div class="xsh-tip" role="dialog" aria-modal="false" aria-labelledby="xsh-tt" id="xsh-tip"></div>';
 document.body.appendChild(r);tour.root=r;tour.dims=[...r.querySelectorAll('.xsh-dim')];tour.ring=r.querySelector('.xsh-ring');tour.tip=r.querySelector('.xsh-tip');
 tour.tip.addEventListener('click',onTipClick);
 for(const d of tour.dims)d.addEventListener('click',()=>{const h=tour.tip.querySelector('h2');if(h)h.focus({preventScroll:true})})}
function autoStop(){if(tour.stop){try{tour.stop()}catch(e){}tour.stop=null}}
function teardown(){autoStop();clearTimeout(tour.acted);tour.acted=0;if(tour.undo){try{tour.undo()}catch(e){}tour.undo=null}cancelAnimationFrame(tour.raf);tour.raf=0}
function tourEnd(focus=true){teardown();tWrite(null);tour.on=false;tour.paused=false;if(tour.root){tour.root.remove();tour.root=null}if(tour.k===PAGE){const f=(D().tourEnd||{})[PAGE];if(f)callFn(f)}if(focus)btn.focus({preventScroll:true})}
function onTipClick(e){const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;
 if(a==='next')advance();else if(a==='back')show(tour.i-1);else if(a==='play')setPlay(!tour.play);else if(a==='again'){tour.play=true;show(0)}else if(a==='skip'||a==='close')tourEnd();else if(a==='resume'){tour.paused=false;show(tour.i)}}
function next(){if(tour.i>=steps().length-1){tourEnd();return}show(tour.i+1)}
/* on: does the step's "Try it" for the reader if it is still open, else goes to the next step. If the page does not react, it moves on anyway */
function advance(){const s=steps()[tour.i];if(!s||tour.acted)return;
 if(s.try&&!tour.phase&&!tour.done){tour.left=0;tour.acted=setTimeout(()=>{tour.acted=0;if(tour.on&&!tour.paused&&steps()[tour.i]===s&&!tour.done&&!tour.phase)next()},3200);doIt();return}
 if(!tour.done||tour.phase)next()}
/* play or pause. The bubble keeps its place; only the button, the bar and what the step plays change */
function setPlay(on){tour.play=on;tSave();const b=tour.tip&&tour.tip.querySelector('[data-t=play]');if(b)b.textContent=on?'Pause':'Play';
 if(on)autoRun();else autoStop()}
function autoRun(){const s=cur();if(tour.play&&s&&s.auto&&!tour.stop){const u=callFn(s.auto);tour.stop=typeof u==='function'?u:null}}
/* reading time: about 200 words a minute, and a moment to look */
function clock(){const n=(tour.tip.querySelector('h2').textContent+' '+tour.tip.querySelector('.xsh-tx').textContent).split(/\s+/).length;tour.dur=tour.left=Math.max(6000,Math.min(26000,2500+n*300))}
function tick(dt){if(!tour.play||tour.acted||tour.done&&!tour.phase||tour.left<=0||document.hidden||menu||dlg)return;tour.left-=Math.min(dt,250);
 const b=tour.tip.querySelector('.xsh-bar i');if(b)b.style.transform=`scaleX(${Math.min(1,1-tour.left/tour.dur).toFixed(4)})`;
 if(tour.left>0)return;const s=cur();
 if(tour.i>=steps().length-1&&!(s&&s.try)){tour.play=false;tSave();autoStop();const p=tour.tip.querySelector('[data-t=play]');if(p){p.dataset.t='again';p.textContent='Play again'}return}
 advance()}

function show(i){const S=steps();if(i<0||i>=S.length)return;teardown();build();tour.on=true;tour.paused=false;tour.i=i;tour.phase=0;tour.done=false;tour.armed=0;
 const s=S[i];tSave(1);
 if(!stepHere(s)){const unload=goTo(pick(s.page)||'*',pick(s.level));if(unload){tour.root.style.visibility='hidden';return}
  /* in-page level change: wait for the drawing to settle */
  let n=0;const w=()=>{if(stepHere(s)||++n>40)render();else setTimeout(w,50)};setTimeout(w,50);return}
 render()}
function render(){const s0=steps()[tour.i];if(!s0)return;tour.root.style.visibility='';tSave();tour.mode=modeKey();const fb=tour.tip.contains(document.activeElement)&&document.activeElement.dataset.t;
 if(s0.prep&&!tour.phase){const u=typeof s0.prep==='function'?s0.prep(api):callFn(s0.prep);if(typeof u==='function')tour.undo=u}
 const s=cur(),N=steps().length,t=s.try,last=tour.i===N-1;tour.root.classList.toggle('xsh-touch',touch());
 tour.tip.innerHTML=`<p class="xsh-cnt">Step ${tour.i+1} of ${N}</p><div class="xsh-bar" aria-hidden="true"><i></i></div><button type="button" class="xsh-x" data-t="close" aria-label="End the tour">×</button><h2 id="xsh-tt" tabindex="-1">${fill(s.title)}</h2><div class="xsh-tx">${fill(s.text)}</div>`+
  (t?`<p class="xsh-try" aria-live="polite">${fill(t.prompt)||'Try it.'} Or wait: the tour does it.</p>`:'')+(s.then?`<p class="xsh-try xsh-ok" aria-live="polite">✓ Done.</p>`:'')+
  `<div class="xsh-btns"><button type="button" class="xsh-b" data-t="back"${tour.i?'':' disabled'}>Previous</button><button type="button" class="xsh-b" data-t="play">${tour.play?'Pause':'Play'}</button><span class="xsh-sp"></span><button type="button" class="xsh-b xsh-pri" data-t="next">${last&&!t?'Done':'Next'}</button></div>`;
 if(s.then){const o=tour.tip.querySelector('.xsh-ok');tour.tip.querySelector('.xsh-tx').before(o)}
 tour.tip.classList.toggle('xsh-sheet',sheetMode());tour.tip.classList.toggle('xsh-nodim',s.dim===false);
 tour.els=resolve(s.target);tour.tryEls=t?(t.target?resolve(t.target):tour.els):[];
 bring();place();loop();
 clock();autoRun();
 /* the button that was in use keeps the focus, so Pause stays under the finger while the tour plays */
 {const f=fb&&tour.tip.querySelector(`button[data-t="${fb}"]:not([disabled])`);(f||tour.tip.querySelector('h2')).focus({preventScroll:true})}
 /* a {level} "Try it" that already holds (e.g. after a reload at that level) is done */
 if(t&&isLevelExpect(t.expect)&&expectOK(t.expect))success()}
function pausedUI(){const s=steps()[tour.i];teardown();build();tour.paused=true;tour.root.style.visibility='';tour.els=[];tour.tryEls=[];
 tour.tip.innerHTML=`<p class="xsh-cnt">Tour paused</p><button type="button" class="xsh-x" data-t="close" aria-label="End the tour">×</button><h2 id="xsh-tt" tabindex="-1">Step ${tour.i+1}: ${fill(s.title)}</h2><div class="xsh-tx"><p>This step is on ${PAGES[pick(s.page)]||'another page'}${pick(s.level)&&pick(s.level)!=='*'?' ('+esc(String(pick(s.level)).replace(/:?\*$/,''))+' level)':''}.</p></div><div class="xsh-btns"><button type="button" class="xsh-b xsh-q" data-t="skip">End tour</button><span class="xsh-sp"></span><button type="button" class="xsh-b xsh-pri" data-t="resume">Continue the tour</button></div>`;
 tour.tip.classList.toggle('xsh-sheet',sheetMode());for(const d of tour.dims)d.style.cssText='display:none';tour.ring.hidden=true;place()}
function rectOf(els){let L=1e9,T=1e9,R=-1e9,B=-1e9,ok=false;for(const e of els){if(!e.isConnected)continue;let r=e.getBoundingClientRect();if(!r.width&&!r.height)continue;
 /* a row of the pipeline chart is wider than the box it scrolls in: only what shows counts */
 const q=e.closest('.ps');if(q&&q!==e){const c=q.getBoundingClientRect();r={left:Math.max(r.left,c.left),top:Math.max(r.top,c.top),right:Math.min(r.right,c.right),bottom:Math.min(r.bottom,c.bottom)};if(r.right<=r.left||r.bottom<=r.top)continue}
 ok=true;L=Math.min(L,r.left);T=Math.min(T,r.top);R=Math.max(R,r.right);B=Math.max(B,r.bottom)}
 return ok?{left:L,top:T,right:R,bottom:B,width:R-L,height:B-T}:null}
/* scroll so the target sits in the free part of the screen (above the bottom sheet on narrow screens) */
function bring(){const r=rectOf(tour.els);if(!r)return;const e=tour.els[0],s=cur()||{};
 if(tour.els.length===1&&e.closest('#side'))e.scrollIntoView({block:'nearest'});
 const fixed=tour.els.every(x=>{for(let p=x;p&&p!==document.body;p=p.parentElement)if(getComputedStyle(p).position==='fixed')return true;return false});if(fixed)return;
 const top=12,R=rectOf(tour.els);if(!R)return;let bot=innerHeight-(sheetMode()?tour.tip.offsetHeight:0)-12;
 /* the floating Sections button (narrow screens) covers the bottom of the page */
 const sf=document.getElementById('sideF');if(!sheetMode()&&vis(sf))bot=Math.min(bot,sf.getBoundingClientRect().top-10);
 if(s.align==='end'&&R.height<=bot-top){if(Math.abs(R.bottom-bot)>2)scrollBy({top:R.bottom-bot,behavior:'instant'});return}
 if(R.top>=top&&R.bottom<=bot)return;
 const dy=R.height<=bot-top?R.top-(top+(bot-top-R.height)/2):R.top-top;scrollBy({top:dy,behavior:'instant'})}
function place(){const tip=tour.tip;if(!tip)return;const W=innerWidth,Hh=innerHeight,sh=sheetMode();tip.classList.toggle('xsh-sheet',sh);
 const r0=tour.paused?null:rectOf(tour.els),P=8;
 let r=r0&&{left:r0.left-P,top:r0.top-P,right:r0.right+P,bottom:r0.bottom+P};
 const [a,b,c,d]=tour.dims,S=cur()||{};
 if(tour.paused){}
 else if(!r){a.style.cssText='left:0;top:0;width:100%;height:100%';b.style.cssText=c.style.cssText=d.style.cssText='display:none';tour.ring.hidden=true}
 else{const L=Math.max(0,r.left),T=Math.max(0,r.top),R=Math.min(W,r.right),B=Math.min(Hh,r.bottom);
  a.style.cssText=`left:0;top:0;width:100%;height:${Math.max(0,T)}px`;
  b.style.cssText=`left:0;top:${B}px;width:100%;height:${Math.max(0,Hh-B)}px`;
  c.style.cssText=`left:0;top:${T}px;width:${Math.max(0,L)}px;height:${Math.max(0,B-T)}px`;
  d.style.cssText=`left:${R}px;top:${T}px;width:${Math.max(0,W-R)}px;height:${Math.max(0,B-T)}px`;
  tour.ring.hidden=false;Object.assign(tour.ring.style,{left:r.left+'px',top:r.top+'px',width:r.right-r.left+'px',height:r.bottom-r.top+'px'});
  if(S.dim===false)for(const x of tour.dims)x.style.display='none'}
 if(sh){tip.style.left='';tip.style.top='';return}
 const w=tip.offsetWidth,h=tip.offsetHeight,G=14,M=12;let x,y;
 /* the bubble may be placed against another element than the spotlight (e.g. beside the whole drawing) */
 if(r&&S.anchor){const a0=rectOf(resolve(S.anchor));if(a0)r={left:Math.min(r.left,a0.left-P),top:a0.top-P,right:Math.max(r.right,a0.right+P),bottom:a0.bottom+P}}
 if(!r){x=(W-w)/2;y=Math.max(M,(Hh-h)/2);if(tour.paused){x=W-w-16;y=Hh-h-16}}
 else{const pref=pick(S.place),order=['right','left','bottom','top','top-end'];if(pref)order.splice(order.indexOf(pref),1),order.unshift(pref);
  const cl=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));const cand={
   right:[r.right+G,cl(r.top,M,Hh-h-M),r.right+G+w<=W-M],
   left:[r.left-G-w,cl(r.top,M,Hh-h-M),r.left-G-w>=M],
   bottom:[cl(r.left,M,W-w-M),r.bottom+G,r.bottom+G+h<=Hh-M],
   top:[cl(r.left,M,W-w-M),r.top-G-h,r.top-G-h>=M],
   'top-end':[cl(r.right-w,M,W-w-M),r.top-G-h,r.top-G-h>=M]};
  const f=order.find(k=>cand[k][2]);
  if(f){[x,y]=cand[f]}else{x=W-w-16;y=Hh-h-16}}
 tip.style.left=Math.round(x)+'px';tip.style.top=Math.round(y)+'px'}
function loop(){cancelAnimationFrame(tour.raf);let n=0,t0=performance.now();const f=now=>{if(!tour.on||tour.paused)return;const r0=tour.root,i0=tour.i,p0=tour.phase;tick(now-t0);t0=now;if(!tour.on||tour.paused||tour.root!==r0||tour.i!==i0||tour.phase!==p0)return;
  const s=cur();if(!s)return;
  if(++n%8===0){const e=resolve(s.target);if(e.length&&(e.length!==tour.els.length||e.some((x,j)=>x!==tour.els[j])))tour.els=e;if(s.try&&s.try.target){const t=resolve(s.try.target);if(t.length)tour.tryEls=t}else if(s.try)tour.tryEls=tour.els}
  const k=JSON.stringify(rectOf(tour.els))+innerWidth+'x'+innerHeight+tour.tip.offsetHeight;if(k!==tour.last){tour.last=k;place()}
  tour.raf=requestAnimationFrame(f)};tour.raf=requestAnimationFrame(f)}
/* a press on the page itself (not the bubble, the dimmed part or the "Try it" target): the reader looks around, so the tour waits */
addEventListener('pointerdown',e=>{if(!tour.on||tour.paused||!tour.play||!e.isTrusted||tour.root.contains(e.target)||inTry(e))return;setPlay(false)},true);
addEventListener('resize',()=>{if(!tour.on)return;tour.last='';
 /* crossing the drawer / bottom-sheet width: run the step again (its prep may open or close the drawer) */
 if(!tour.paused&&tour.root&&tour.mode&&modeKey()!==tour.mode){clearTimeout(tour.rz);tour.rz=setTimeout(()=>{if(!tour.on||tour.paused||modeKey()===tour.mode)return;
  if(!tour.phase&&tour.undo){try{tour.undo()}catch(e){}tour.undo=null}render()},120);return}
 place()});

/* "Try it": the reader's action inside the target starts a short check of the expected result */
function armCheck(){const s=steps()[tour.i];if(!s||!s.try||tour.done)return;const t0=Date.now();clearInterval(tour.armed);
 tour.armed=setInterval(()=>{if(!tour.on||tour.done){clearInterval(tour.armed);return}if(expectOK(s.try.expect))success();else if(Date.now()-t0>2500)clearInterval(tour.armed)},120)}
function success(){if(tour.done)return;tour.done=true;clearInterval(tour.armed);clearTimeout(tour.acted);tour.acted=0;const p=tour.tip&&tour.tip.querySelector('.xsh-try');if(p){p.classList.add('xsh-ok');p.textContent='✓ Done.'}
 const i=tour.i,s=steps()[i];setTimeout(()=>{if(!tour.on||tour.i!==i||tour.phase)return;if(s.try&&s.try.then){tour.phase=1;render()}else next()},RM.matches?250:650)}
function inTry(e){const t=e.target;if(!t||!t.nodeType)return false;return tour.tryEls.some(x=>x===t||x.contains(t))}
for(const ev of ['click','dblclick'])document.addEventListener(ev,e=>{if(tour.on&&!tour.paused&&steps()[tour.i]&&steps()[tour.i].try&&inTry(e))armCheck()},true);
document.addEventListener('keydown',e=>{if(!tour.on)return;
 if(dlg)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();tourEnd();return}
 const s=steps()[tour.i];
 if((e.key==='Enter'||e.key===' ')&&s&&s.try&&inTry(e))armCheck();
 if(e.key==='Tab'&&!tour.paused){const ex=tour.tryEls.filter(x=>x.tabIndex>=0||x.matches('a[href],button,input,select'));trap(e,tour.tip,ex)}},true);
function doIt(){const s=steps()[tour.i];if(!s||!s.try)return;const t=s.try,el=(tour.tryEls[0]||tour.els[0]);armCheck();
 if(t.doit){const d=pick(t.doit);if(typeof d==='function')d(api);else if(String(d).startsWith('fn:'))callFn(d);else click(document.querySelector(d));return}
 if(t.event==='level'||!el){const x=pick(t.expect);if(x&&x.level){const [p,...l]=String(x.level).split(':');goTo(p,l.join(':'))}return}
 if(t.event==='dblclick')dblclick(el,()=>resolve(t.target||s.target)[0]);else click(el)}
/* level changes in the page: a {level} "Try it" may be done; a step whose level is gone pauses the tour */
function tourLevelTick(){if(!tour.on||tour.paused)return;const s=steps()[tour.i];if(!s)return;
 if(s.try&&isLevelExpect(s.try.expect)&&expectOK(s.try.expect)){success();return}
 if(!tour.done&&!stepHere(s))setTimeout(()=>{if(tour.on&&!tour.paused&&!tour.done&&steps()[tour.i]===s&&!stepHere(s))pausedUI()},150)}

/* a tour running in this tab continues here */
(function resume(){const T=tRead();if(!T)return;content().then(()=>{tour.k=T.k&&(D().tours||{})[T.k]?T.k:'';const S=steps();let i=+T.i||0;tour.play=T.play!==0;if(i<0||i>=S.length){tWrite(null);return}
 const s=S[i];
 if(s.try&&isLevelExpect(s.try.expect)&&expectOK(s.try.expect)&&!stepHere(s)){if(i+1>=S.length){tWrite(null);return}i++;tour.i=i;tSave(1)}
 const s2=S[i];tour.i=i;tour.on=true;
 /* arrived where the step lives: show it; else (the reader went elsewhere, or the page fell back to another level) offer to continue */
 if(stepHere(s2))render2();else pausedUI()},()=>tWrite(null));
 function render2(){build();render()}})();

window.XSHelp={openMenu:menuOpen,openSheet:sheetOpen,startTour:tourStart,endTour:()=>tourEnd(false),show,
 get step(){return tour.on?tour.i:-1},get phase(){return tour.on?tour.phase:-1},get paused(){return tour.paused},get playing(){return tour.on&&tour.play},get left(){return tour.left},set left(v){tour.left=v},get shine(){return !!(H&&H.shine)},state:()=>Object.assign({},H)};
})();
