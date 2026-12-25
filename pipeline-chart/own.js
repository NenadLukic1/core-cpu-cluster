/* "Run your own code" on the Instruction Pipeline Diagram page (V2 and V3): the editor, the connection to the helper (rtl-sim/serve.py)
   and the reader for the Konata logs it sends back. The code goes only to the helper on the user's own computer,
   or to a server (rtl-sim/server) if the user chooses one and has an access key for it.
   Kept in this browser: the text of the editor, shared by V2 and V3, the server and its key (localStorage), and the last result of each page (sessionStorage). */
(function(){
'use strict';
const X=window.XSPipe,P=window.XS_PIPE,CFG=window.XS_PIPECFG||{},BR=CFG.br==='v3'?'v3':'v2',V=BR.toUpperCase();if(!X)return;
const $=q=>document.querySelector(q),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(s,k)=>{try{return window[s].getItem(k)}catch(e){return null}},put=(s,k,v)=>{try{v==null?window[s].removeItem(k):window[s].setItem(k,v)}catch(e){}};
const MAXROWS=2000,PORT=8750,LOCAL=location.port===String(PORT)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const BASE=LOCAL?'':'http://127.0.0.1:'+PORT,PAGE=(BR==='v3'?'v3/':'')+'pipeline-chart/',GUIDE='https://nenadlukic1.github.io/core-cpu-cluster/'+PAGE,KU=BR==='v3'?'xs-user-v3':'xs-user',KJ=BR==='v3'?'xs-job-v3':'xs-job';
/* inside claude.ai the page may not connect to anything */
const SHUT=!LOCAL&&!/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

/* The server. SERVER is the address that everybody is offered; while it is empty, the choice appears only after a visit with ?server=https://...
   A key belongs to one address: another address, for example from somebody's link, never gets it. */
const SERVER='';
const clean=a=>{try{const u=new URL(/^https?:\/\//.test(a.trim())?a.trim():'https://'+a.trim());return u.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(u.hostname)?u.origin:''}catch(e){return ''}};
let srv={};try{srv=JSON.parse(get('localStorage','xs-server'))||{}}catch(e){}
{const q=clean(new URLSearchParams(location.search).get('server')||'')||srv.base||SERVER;if(q!==srv.base)srv={base:q,key:'',on:!!q}}
const OFFER=!LOCAL&&!SHUT&&!!srv.base;

/* ---------- Konata log -> rows ---------- */
const ALU=/^(li|lui|mv|addi?w?|subw?|andi?|ori?|xori?|slli?w?|srli?w?|srai?w?|slti?u?|not|negw?|seqz|snez|sext\.w)$/,COND=/^(beq|bne|blt|bge|bltu|bgeu|bgt|ble|bgtu|bleu|beqz|bnez|bltz|bgez|blez|bgtz|ret)$/;
/* V2 puts an address micro-op before the pieces of a vector load or store, V3 does not */
function kindOf(t,uop,uops,v3){const [op,...a]=t.split(' + ').pop().split(' '),q=a.join('').split(',');
 if(op==='mv')return 'mv';if(op==='vsetvli'&&q[0]!=='zero'&&q[1]!=='zero')return 'vset';
 if(/^vle(8|16|32|64)\.v$/.test(op))return !v3&&uops>1&&uop===0?'va':'vl';if(/^vse(8|16|32|64)\.v$/.test(op))return !v3&&uops>1&&uop===0?'va':'vs';
 if(ALU.test(op))return 'alu';if(COND.test(op))return 'br';if(/^(l[bhwd]u?|fl[hwd])$/.test(op))return 'ld';if(/^(s[bhwd]|fs[hwd])$/.test(op))return 'st';return 'x'}
function parse(text){if(!/^Kanata\t/.test(text))throw Error('This is not a Konata log. The first line should start with "Kanata".');
 const by=new Map(),R=[];let t=0,runs='';const d=text.match(/kunminghu-(v[23])\b/),design=d?d[1]:BR;   /* the log says which design it is from */
 for(const l of text.split(/\r?\n/)){const f=l.split('\t');
  if(f[0]==='C=')t=+f[1];else if(f[0]==='C')t+=+f[1];
  else if(f[0]==='I'){const r={at:{},see:{},text:'',n:-1};by.set(f[1],r);R.push(r)}
  else if(f[0]==='L'){const r=by.get(f[1]),v=f.slice(3).join('\t');if(!r)continue;
   if(f[2]==='0'){const m=v.match(/^\s*([0-9a-f]+):\s*(.*)$/i);r.pc=m?parseInt(m[1],16):0;let s=m?m[2]:v;const u=s.match(/^(.*) \[(\d+)\/(\d+)\]$/);if(u){s=u[1];r.uop=u[2]-1;r.uops=+u[3]}r.text=s.replace(/ \[(t0|vl|address)\]$/,'').replace(/\b[0-9a-f]{6,} <([^>]+)>/,'$1').replace(/,\s*/g,', ')||'?'}
   else{if(/^[a-zD] \d+(, [a-zD] \d+)*$/.test(v))for(const x of v.split(', ')){const [k,c]=x.split(' ');r.at[k]=+c}
    let m=v.match(/^\\nLine (\d+)$/);if(m)r.n=m[1]-1;if(/joined into one micro-op/.test(v))r.fused=true;m=v.match(/\\nCycles per run: ([\d, ]+)/);if(m)runs=m[1]}}
  else if(f[0]==='S'){const r=by.get(f[1]);if(r)r.see[f[3]]=t}}
 if(!R.length)throw Error('The log has no instructions in it.');
 for(const r of R){if(!Object.keys(r.at).length)r.at=r.see;delete r.see;for(const k in r.at)if(!'fdrDiagebwc'.includes(k))throw Error('This log has other pipeline stages than the ones this chart knows. Use a log from run.sh.');if(!Object.keys(r.at).length)throw Error('A row in the log has no cycles.')}
 /* the micro-ops of one instruction must be complete and next to each other, or they are shown as single rows */
 for(let i=0;i<R.length;i++){const n=R[i].uops;if(!n)continue;let ok=R[i].uop===0&&i+n<=R.length;for(let j=0;ok&&j<n;j++)ok=R[i+j].uop===j&&R[i+j].uops===n&&R[i+j].pc===R[i].pc;if(ok)i+=n-1;else{delete R[i].uop;delete R[i].uops}}
 /* loops: a branch or jump back to an earlier address starts the next trip */
 let inst=-1,p=null;const heads=new Set(),step=[];
 R.forEach((r,i)=>{if(!(p&&r.pc===p.pc&&(r.uop>0||p.uops==null&&r.uops==null&&r.at.f===p.at.f&&/^v/.test(r.text)))){inst++;if(p){const op=p.text.split(' + ').pop().split(' ')[0],back=/^(b|j$)/.test(op)&&r.pc<=p.pc;if(back)heads.add(r.pc);step[i]=back?p.pc:-1}else step[i]=-1}r.inst=inst;r.kind=kindOf(r.text,r.uop,r.uops,design==='v3');p=r});
 const name=new Map(),ends=new Map();step.forEach((e,i)=>{if(e>=0)ends.set(R[i].pc,Math.max(ends.get(R[i].pc)||0,e))});
 let sk=0,sec='before the loop',trip=new Map(),open=[];
 R.forEach((r,i)=>{if(step[i]!=null){while(open.length&&(r.pc>ends.get(open[open.length-1])||r.pc<open[open.length-1])){const h=open.pop();trip.delete(h);if(!heads.has(r.pc)){sk++;sec=open.length?title(open[open.length-1])+', after the inner loop':'after the loop'}}
   if(heads.has(r.pc)){if(open[open.length-1]!==r.pc)open.push(r.pc);trip.set(r.pc,(trip.get(r.pc)||0)+1);sk++;sec=title(r.pc)}}
  r.sk=sk;r.sec=heads.size?sec:'no loop';r.loops=heads.size>0;function title(h){const l=R.find(x=>x.pc===h);return heads.size===1?'loop trip '+trip.get(h):`loop at ${l.n>=0?'line '+(l.n+1):h.toString(16)}, trip ${trip.get(h)}`}});
 const total=R.reduce((m,r)=>Math.max(m,r.at.c||0),0)+1,cut=R.length>MAXROWS?R.length:0,rows=cut?R.slice(0,MAXROWS):R;
 /* never cut an instruction in half */
 if(cut)while(rows.length&&rows[rows.length-1].uops&&rows[rows.length-1].uop!==rows[rows.length-1].uops-1)rows.pop();
 return {rows,total,cut,runs,design,cycles:rows.reduce((m,r)=>Math.max(m,...Object.values(r.at)),0)+1}}
/* the logs of one program, ready for the chart */
function build(logs,code,name){const u={code:!!code,name};for(const k of ['warm','cold'])if(logs[k])u[k]=parse(logs[k]);const a=u.warm||u.cold;if(u.warm&&u.cold&&u.warm.design!==u.cold.design)throw Error('One log is from V2 and the other from V3.');u.runs=a.runs;u.design=a.design;
 if(code)u.asm=code.replace(/\s+$/,'').split(/\r?\n/).map((l,i)=>[l,i]);
 else{const pcs=new Map();for(const k of ['warm','cold'])if(u[k])for(const r of u[k].rows)if(!pcs.has(r.pc))pcs.set(r.pc,r.text);const s=[...pcs.keys()].sort((x,y)=>x-y),at=new Map(s.map((x,i)=>[x,i]));u.asm=s.map((x,i)=>[pcs.get(x),i]);for(const k of ['warm','cold'])if(u[k])for(const r of u[k].rows)r.n=at.get(r.pc)}
 u.text=r=>logs[r]||'';return u}
let urls=[];
function show(logs,code,name,quiet){const u=build(logs,code,name);urls.forEach(x=>URL.revokeObjectURL(x));const made={};urls=[];u.url=r=>{if(!made[r]&&logs[r]){made[r]=URL.createObjectURL(new Blob([logs[r]],{type:'text/plain'}));urls.push(made[r])}return made[r]||'#'};
 X.setUser(u,quiet);put('sessionStorage',KU,JSON.stringify({logs,code,name}))}

/* ---------- the editor ---------- */
const box=document.createElement('section');box.className='pcode pedit';box.id='pown';box.setAttribute('aria-label','Run your own code');box.hidden=true;$('#pcode').after(box);
const SAMPLE=P.asm.map(x=>x[0]).join('\n')+'\n';let opt={};try{opt=JSON.parse(get('localStorage','xs-opt'))||{}}catch(e){}
box.innerHTML=`<div class="pch"><h2>Run your own code</h2><button type="button" class="btn" id="oclose">Close</button></div>
<label class="ol" for="ocode">RISC-V assembly for the real ${V} design</label>
<textarea id="ocode" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-describedby="ohint"></textarea>
<p class="note" id="ohint">Starts at the first line, with <code>a0</code> = destination, <code>a1</code> = source, <code>a2</code> = size in bytes. Do not overwrite <code>ra</code>.</p>
<div class="owhere"${OFFER?'':' hidden'}><label>Run on <select id="owhere"><option value="">this computer</option><option value="1">server</option></select></label><label id="okeyl">Access key <input id="okey" type="password" autocomplete="off" spellcheck="false" maxlength="100"></label><p class="note" id="osrv"></p></div>
<div class="oopt"><label>Runs <input id="oruns" type="number" min="1" max="50" step="1" inputmode="numeric"></label><label>Size (a2) <input id="osize" type="number" min="1" max="65536" step="1" inputmode="numeric"></label><label>Cycle limit <input id="ocyc" type="number" min="1000" max="5000000" step="1000" inputmode="numeric"></label></div>
<div class="obtn"><button type="button" class="btn go" id="ogo">Show Konata</button><button type="button" class="btn" id="ostop" hidden>Stop</button><button type="button" class="btn" id="oreset">Memcpy example</button></div>
<div id="ost" role="status"></div>
<details id="oset"><summary>Set up the helper, once</summary>
<p>A web page cannot run the simulator itself. A small helper on your computer does it, so your code does not leave your computer. The helper needs Linux, or Windows with WSL, on an Intel or AMD processor.</p>
<ol><li>Get the project:<pre>git clone https://github.com/NenadLukic1/core-cpu-cluster
cd core-cpu-cluster/rtl-sim</pre></li>
<li>Install the compiler:<pre>sudo apt install gcc-riscv64-linux-gnu python3 xz-utils libsqlite3-0 zlib1g libzstd1</pre></li>
<li>Put the ${V} simulator, <code>emu</code>, in that folder, unpacked and executable. ${BR==='v3'?'It is a different file from the V2 one, and both can be there under any name that starts with <code>emu</code>. If you do not have it, see <a href="https://github.com/NenadLukic1/core-cpu-cluster/tree/main/rtl-sim#v3">how it was built</a>: there is no build script for V3 yet':'If you do not have it, <a href="https://github.com/NenadLukic1/core-cpu-cluster/tree/main/rtl-sim#build-the-simulator-once">build it</a> (up to two hours)'}.</li>
<li>Start the helper, and leave it running:<pre>python3 serve.py</pre></li></ol>
<p>Then press <b>Show Konata</b>. If the browser asks whether this site may connect to your device or local network, allow it. In Safari, use the local copy: <a href="http://127.0.0.1:${PORT}/${PAGE}">127.0.0.1:${PORT}/${PAGE}</a>.</p></details>
<details id="olog"><summary>Open a log instead</summary><p>Have a <code>.log</code> file from <code>run.sh</code>, or from Claude? Choose the cold log, the warm log or both. They are read in this browser only.</p><input type="file" id="ofile" accept=".log,.txt,text/plain" multiple aria-label="Konata log files"></details>`;
const code=$('#ocode'),st=$('#ost'),go=$('#ogo'),stop=$('#ostop');
code.value=get('localStorage','xs-code')||SAMPLE;$('#oruns').value=opt.runs||8;$('#osize').value=opt.size||512;$('#ocyc').value=opt.cycles||50000;
code.addEventListener('input',()=>put('localStorage','xs-code',code.value));
for(const i of ['#oruns','#osize','#ocyc'])$(i).addEventListener('change',()=>put('localStorage','xs-opt',JSON.stringify(vals())));
const vals=()=>({runs:+$('#oruns').value,size:+$('#osize').value,cycles:+$('#ocyc').value});
function edit(on,quiet){box.hidden=!on;$('#pcode').hidden=on;if(on&&!quiet){code.focus({preventScroll:true});if(box.getBoundingClientRect().top>innerHeight-120||box.getBoundingClientRect().top<0)box.scrollIntoView({block:'start',behavior:'instant'})}else if(!on&&!quiet){const e=$('#pedit');e&&e.focus({preventScroll:true})}}
function say(h,bad){st.innerHTML=h?`<div class="omsg${bad?' bad':''}">${h}</div>`:''}
const remote=()=>OFFER&&!!srv.on;
function where(){$('#okeyl').hidden=$('#osrv').hidden=!remote();$('#oset').hidden=remote();$('#osrv').innerHTML=`Your code goes to <b>${esc(srv.base.replace(/^https?:\/\//,''))}</b>. It is deleted there when the run ends, and the result one hour later. The key stays in this browser.`}
const keep=()=>put('localStorage','xs-server',JSON.stringify(srv));
if(OFFER){$('#owhere').value=srv.on?'1':'';$('#okey').value=srv.key||'';where();$('#owhere').onchange=e=>{srv.on=!!e.target.value;keep();where();say('')};$('#okey').oninput=e=>{srv.key=e.target.value.trim();keep()}}
/* a run that has started stays where it was started, also when the choice changes */
const api=async(path,body,far=remote())=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),body===undefined?20000:60000);try{const r=await fetch((far?srv.base:BASE)+path,{method:body===undefined?'GET':'POST',headers:{'X-XS-Guide':'1',...(far?{Authorization:'Bearer '+srv.key}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal:c.signal,cache:'no-store'});return {status:r.status,...await r.json()}}finally{clearTimeout(t)}};
const clock=s=>s<60?s+' s':Math.floor(s/60)+' min '+s%60+' s';
/* ---------- V3: vector instructions that this version cannot finish. The same rules as rtl-sim/v3check.py ---------- */
const V3NO=[['mask','the vector mask unit is missing',/^(vcpop\.m|vpopc\.m|vfirst\.m|vms[bio]f\.m|viota\.m|vid\.v)$/],['perm','the vector permutation unit (slides and gathers) is missing',/^(vf?slide\w+\.v[xif]|vrgather(ei16)?\.v[vxi]|vcompress\.vm)$/],
 ['red','the vector reduction unit is missing',/^(vwredsumu?\.vs|vfw?red\w+\.vs)$/],['red16','works only with 32-bit and 64-bit elements',/^vred\w+\.vs$/],
 ['xreg','the vector unit cannot read an integer register',/^(v\w+\.(vx|wx|vxm)|vmv\.v\.x|vmv\.s\.x|vneg\.v|vncvt\.x\.x\.w|vwcvtu?\.x\.x\.v)$/],
 ['freg','comparing with a floating-point register can stop the core',/^vmf(eq|ne|lt|le|gt|ge)\.vf$/],['store','strided and indexed vector stores never finish',/^(vss(seg\d)?e\d+\.v|vs[uo]x(seg\d)?ei\d+\.v)$/]];
const whyNot=(op,sew)=>{const r=V3NO.find(x=>x[2].test(op));return r&&(r[0]!=='red16'||sew===8||sew===16)?r[1]:''};
/* [line, instruction, reason]; the helper repeats the check on the compiled code, which also sees macros */
function unsupported(text){const out=[];let sew=0;text.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' ')).split(/\r?\n/).forEach((l,i)=>{for(let s of l.replace(/(#|\/\/).*/,'').split(';')){
  s=s.trim().replace(/^([\w.$]+:\s*)+/,'');const op=s.split(/\s/)[0].toLowerCase();if(/^vset/.test(op)){const m=s.match(/\be(\d+)\b/i);sew=m?+m[1]:0}
  const w=whyNot(op,sew);if(w)out.push([i+1,op,w])}});return out}
const dlg=document.createElement('dialog');dlg.className='nov3';dlg.setAttribute('aria-labelledby','nov3h');document.body.append(dlg);
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-x]'))dlg.close();if(e.target.closest('[data-v2]')){put('localStorage','xs-code',code.value);put('sessionStorage','xs-open','1')}});
function refuse(list){const n=list.length;say(`<b>Not started:</b> V3 cannot run ${n===1?'one instruction':n+' instructions'} in this code.`,1);
 dlg.innerHTML=`<h2 id="nov3h" tabindex="-1" autofocus>V3 cannot run this code yet</h2><p>${n===1?'This instruction needs':'These instructions need'} something that this version of V3 does not have. The core would stop there for good, so the simulation was not started.</p>
<ul>${list.slice(0,8).map(x=>`<li>Line ${x[0]}: <code>${esc(x[1])}</code><span>${esc(x[2])}</span></li>`).join('')}</ul>${n>8?`<p>And ${n-8} more.</p>`:''}
<p>Your code is not wrong. XiangShan is rebuilding the vector unit of V3, and parts of it are still missing: <a href="https://github.com/OpenXiangShan/XiangShan/issues/6598" target="_blank" rel="noopener">XiangShan issue 6598</a>. V2 has these instructions.</p>
<div class="obtn"><a class="btn go" data-v2 href="../../pipeline-chart/index.html">Open this code on V2</a><button type="button" class="btn" data-x>Edit my code</button></div>`;
 if(!dlg.open)dlg.showModal();dlg.addEventListener('close',()=>{const l=code.value.split('\n'),a=l.slice(0,list[0][0]-1).join('\n').length+(list[0][0]>1?1:0);if(box.hidden||!l[list[0][0]-1])return;code.focus();code.setSelectionRange(a,a+l[list[0][0]-1].length);code.scrollTop=Math.max(0,(list[0][0]-4)*20)},{once:true})}
let job=null,timer=0;
function running(on){go.disabled=on;stop.hidden=!on;go.textContent=on?'Running…':'Show Konata'}
function lost(far=remote()){running(false);if(far){say('<b>The server does not answer.</b> Try again in a minute, or run on this computer.',1);return}
 say(SHUT?`This copy of the guide cannot connect to the helper. Use the <a href="${GUIDE}">website</a>, or open a log file below.`:'<b>The helper does not answer.</b> Start it on this computer (see below). If it is running, check that the browser allows this site to connect to your device.',1);$(SHUT?'#olog':'#oset').open=true}
async function run(){const v=vals();put('localStorage','xs-code',code.value);
 if(!code.value.trim()){say('Paste some code first.',1);code.focus();return}
 for(const i of ['#oruns','#osize','#ocyc'])if(!$(i).checkValidity()||!$(i).value){say(`${$(i).parentNode.firstChild.data.trim()} must be a whole number from ${(+$(i).min).toLocaleString('en')} to ${(+$(i).max).toLocaleString('en')}${i==='#ocyc'?', in steps of 1,000':''}.`,1);$(i).focus();return}
 if(BR==='v3'){const no=unsupported(code.value);if(no.length){refuse(no);return}}
 if(SHUT){lost();return}
 const far=remote();if(far&&!/^[\w-]+$/.test(srv.key||'')){say('Enter your access key. You get it from the person who runs the server.',1);$('#okey').focus();return}
 running(true);stop.hidden=true;say(far?'Connecting to the server…':'Connecting to the helper…');let r;try{
  /* a helper from before V3 support would run V3 requests on V2 */
  if(BR==='v3'){r=await api('/api/status',undefined,far);if(!far&&!r.designs){running(false);say('<b>The helper is an older version, for V2 only.</b> Stop it, run <code>git pull</code> in its folder and start it again.',1);return}}
  r=await api('/api/run',{code:code.value,design:BR,...v},far)}catch(e){lost(far);return}
 if(r.status===409&&r.id){job={id:r.id,code:null,far};say(esc(r.message),1);running(false);stop.hidden=false;return}
 if(r.status!==200){running(false);say(esc(r.message||'The request was refused.'),1);if(r.status===401)$('#okey').focus();if(r.status===503&&!far)$('#oset').open=true;return}
 job={id:r.id,code:code.value,far};put('sessionStorage',KJ,JSON.stringify(job));running(true);poll()}
let miss=0;
async function poll(){clearTimeout(timer);const j=job;if(!j)return;let r;
 try{r=await api('/api/job/'+j.id,undefined,!!j.far);miss=0}catch(e){if(job!==j)return;if(++miss<4){timer=setTimeout(poll,2000);return}miss=0;job=null;put('sessionStorage',KJ,null);lost(!!j.far);return}
 if(job!==j)return;
 if(r.state==='queued'){say(`Waiting for a free place on the server: <b>${r.ahead?r.ahead+' ahead of you':'you are next'}</b>.`);timer=setTimeout(poll,2500);return}
 if(r.state==='running'){say(`Simulating the real ${V} design: <b>${clock(r.seconds)}</b>. The memcpy example takes about ${BR==='v3'?5:3} minutes with 8 runs. You can keep reading the guide in another tab.`);timer=setTimeout(poll,1500);return}
 job=null;put('sessionStorage',KJ,null);running(false);
 if(r.state==='done'){try{show(r.logs,j.code);say('');edit(false,true);const f=$('#zfig');if(f.getBoundingClientRect().top<0||f.getBoundingClientRect().top>innerHeight/2)f.scrollIntoView({block:'start',behavior:'instant'})}catch(e){say(esc(e.message),1)}}
 else if(r.state==='stopped')say('Stopped.');
 else{const no=BR==='v3'?[...(r.message||'').matchAll(/^Line (\d+): (v\S+) (.+)$/gm)].filter(m=>V3NO.some(x=>x[2].test(m[2]))).map(m=>[+m[1],m[2],m[3]]):[];if(no.length&&/V3 cannot run/.test(r.message)){refuse(no);return}
  say(`<b>It did not run.</b><br>${esc(r.message||'Unknown problem').replace(/\n/g,'<br>')}`,1)}}
go.onclick=run;code.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!go.disabled){e.preventDefault();run()}});
stop.onclick=async()=>{if(!job)return;const own=job.code!=null;try{await api('/api/stop/'+job.id,{},!!job.far)}catch(e){lost(!!job.far);return}if(!own){job=null;stop.hidden=true;say('The other run was stopped. Press Show Konata again.')}else poll()};
$('#oclose').onclick=()=>edit(false);
$('#oreset').onclick=()=>{if(code.value.trim()&&code.value!==SAMPLE&&!$('#oreset').dataset.sure){$('#oreset').dataset.sure=1;$('#oreset').textContent='Replace my code?';setTimeout(()=>{delete $('#oreset').dataset.sure;$('#oreset').textContent='Memcpy example'},4000);return}delete $('#oreset').dataset.sure;$('#oreset').textContent='Memcpy example';code.value=SAMPLE;put('localStorage','xs-code',null);code.focus()};
$('#ofile').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;try{if(fs.length>2)throw Error('Choose at most two files: the cold and the warm log.');const logs={};for(const f of fs){if(f.size>5e7)throw Error(f.name+' is too large (over 50 MB).');const k=/cold/i.test(f.name)?'cold':/warm/i.test(f.name)?'warm':logs.warm?'cold':'warm';if(logs[k])throw Error('Both files look like the '+k+' log.');logs[k]=await f.text()}
 show(logs,null,fs[0].name.replace(/-(cold|warm)\.log$|\.log$/i,''));say('');edit(false,true)}catch(x){say(esc(x.message),1)}});
window.XSOwn={edit,parse,show,unsupported,shut:()=>{if(!box.hidden&&!job)edit(false,true)}};

/* ---------- the ready-made programs (programs.js) ---------- */
for(const p of window.XS_PROGRAMS||[])if(p.design===BR)try{X.addProgram(p.id,Object.assign(build(p.logs,p.code,p.id),{lib:p.id,about:p.about,made:p.made}));if(new URLSearchParams(location.search).get('m')===p.id&&!X.S.cmp)X.setM(p.id)}catch(e){console.error(e)}

/* ---------- after a reload: the last result, and a run that is still going ---------- */
try{const u=new URLSearchParams(location.search).get('m')==='user'&&JSON.parse(get('sessionStorage',KU));if(u&&u.logs)show(u.logs,u.code,u.name,true)}catch(e){}
try{const j=JSON.parse(get('sessionStorage',KJ));if(j&&j.id&&(!j.far||OFFER)){job=j;edit(true,true);running(true);poll()}}catch(e){}
if(get('sessionStorage','xs-open')){put('sessionStorage','xs-open',null);edit(true)}
})();
