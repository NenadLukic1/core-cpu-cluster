/* Text for the "?" help: the tours and the button lists. The format is described at the top of help.js.
   Loaded by help.js on first use only. Facts checked against the pages and the pinned RTL:
   V2 KunminghuV2Config at XiangShan f2145ad6 (kunminghu-v2), V3 DefaultConfig at XiangShan 1111077 (kunminghu-v3). */
window.XS_HELP={
version:1,
vars:{
 v2:{vleRows:'9: one for the address and 8 pieces that move the data',progs:51,progsMore:'',coldCyc:123,warmCyc:94,
  branch:'kunminghu-v2',config:'KunminghuV2Config',commit:'f2145ad6',name:'V2',other:'kunminghu-v3',chips:'New in V3',robLines:'151-152',
  cmpEx:'Decode, for example, gets a Δ: 6 wide here, 8 on kunminghu-v3.',
  chiSrc:'XiangShan f2145ad6, CoupledL2 88c39b9e, OpenLLC 9e6f782'},
 v3:{vleRows:'8, one per piece of 16 bytes',progs:29,progsMore:' for V3',coldCyc:88,warmCyc:36,
  branch:'kunminghu-v3',config:'DefaultConfig',commit:'1111077',name:'V3',other:'kunminghu-v2',chips:'Gone in V3',robLines:'83-84',
  cmpEx:'Decode, for example, gets a Δ: 8 wide here, 6 on kunminghu-v2.',
  chiSrc:'XiangShan 1111077, XSCache 8233594 (coupledL2, CHI, openLLC)'}
},

/* 9 stops, the agreed plan of 7 with the descent split in three (down, iq, same):
   6 on the main page Core level (what + try, src, side, scen + try, branch, down + try), 2 on the Schedulers guide
   (iq + try, same), 1 for the CPU level (up + try, then the zoom buttons).
   The tour plays by itself: each step stays as long as its text takes to read, and a "Try it" is done for the reader. */
tour:[
 {id:'what',page:'main',level:'core',target:'#zoom',place:'right',
  title:'XiangShan Kunminghu {name}, drawn from the RTL',
  text:'<p>An open-source RV64 out-of-order core as a block diagram: branch <b>{branch}</b> at commit <b>{commit}</b>, config <b>{config}</b>. Every hardware parameter on it (sizes, widths, counts) comes from the Scala at that commit.</p><p>Colours give the block type (key below the drawing); a <b>›</b> means the block has a drawing of its own.</p>',
  try:{event:'click',target:'#zoom g[data-k="rob"]',prompt:'Try it: {click} the <b>ROB</b> block (reorder buffer).',
   expect:{sel:'#panel .tag',text:'reorder buffer'}}},

 {id:'src',page:'main',level:'core',target:'fn:srcLine',prep:'fn:robSelected',place:'left',
  title:'Every fact has a source',
  text:'<p>The panel now shows the ROB: 160 entries, 8 commits a cycle. Each blue link, like <i>Parameters.scala, lines {robLines}</i>, opens GitHub at {commit} on exactly those lines.</p><p>The RTL is the reference: where the XiangShan design docs disagree, this guide follows the code.</p>'},

 {id:'side',page:'main',level:'core',target:'fn:sideTarget',prep:'fn:sidePrep',place:'right',
  title:'Sections and search',
  text:'<p>The sidebar lists every section: the drawing, the scenarios for the chip and the core, the related guides (<i>CHI Link</i>, <i>Inside the schedulers</i>, <i>Inside each core block</i>) and <i>Build and compare</i>. With a block selected it lists only that block’s; <b>Show all</b> brings the rest back.</p><p><b>Search</b> filters the list<span class="xsh-kb">; <kbd>Enter</kbd> opens the first match</span>. <b>CPU · Core</b> switch level.</p>'},

 {id:'scen',page:'main',level:'core',target:'#trace',prep:'fn:scenPrep',place:'bottom',
  title:'Animated scenarios',
  text:'<p>Each scenario animates one behaviour, cycle by cycle, with the RTL’s parameters. <b>Follow an instruction</b> traces one instruction through the core.</p>',
  try:{event:'click',target:['#ins button[data-t="add"]','#ins button[data-t="mul"]','#ins button[data-t="br"]','#ins button[data-t="ld"]','#ins button[data-t="st"]','#ins button[data-t="fma"]','#ins button[data-t="vadd"]'],
   prompt:'Try it: pick <b>Add</b>, or any example.',expect:'fn:tracing',
   then:{target:'#tctl',dim:false,place:'top-end',align:'end',auto:'fn:tracePlay',
    text:'<p>The buttons marked here move the instruction: <b>Play</b> runs it, <b>Back</b> and <b>Next</b> step it<span class="xsh-kb">, as do <kbd>←</kbd> <kbd>→</kbd></span>. The drawing above lights the block the instruction is in, and the panel explains that stage. The other scenarios work the same way.</p>'}}},

 {id:'branch',page:'main',level:'core',target:'#xsbr',place:'bottom',
  title:'Branch and Compare',
  text:'<p><b>Branch</b> switches between kunminghu-v2 and kunminghu-v3 and keeps your place. <b>Compare</b> marks each block against {other}: <b>+</b> new, <b>Δ</b> changed, <b>−</b> gone; unchanged blocks fade. {cmpEx} It stays on from page to page.</p>'},

 {id:'down',page:'main',level:'core',target:{v2:['#zoom g[data-k="sInt"]','#zoom g[data-k="sFp"]','#zoom g[data-k="sVec"]','#zoom g[data-k="sMem"]'],v3:['#zoom g[data-k="sInt"]','#zoom g[data-k="sFp"]','#zoom g[data-k="sVec"]']},place:'bottom',
  title:'One level down',
  text:{v2:'<p>A block with a <b>›</b> has a drawing of its own. This row holds the four schedulers: Int, FP, Vec and Mem.</p>',
        v3:'<p>A block with a <b>›</b> has a drawing of its own. This row holds the three schedulers: Int, FP and Vec.</p>'},
  try:{event:'dblclick',target:'#zoom g[data-k="sInt"]',prompt:'Try it: {dbl} the <b>Int scheduler</b>, or {click} its <b>›</b>.',expect:{level:'sched:int'}}},

 {id:'iq',page:'sched',level:'int',target:'fn:iqAll',anchor:'#zoom',place:'right',
  title:'The integer scheduler',
  text:{v2:'<p>You are on the <b>Schedulers guide</b> now, a page with its own sidebar. Int has four issue queues of 24 entries. Each feeds an ALU and a second unit: a branch-jump unit on IQ0–2; CSR, fence and divide on IQ3 (BJU3).</p>',
        v3:'<p>You are on the <b>Schedulers guide</b> now, a page with its own sidebar. Int has thirteen issue queues: IQ0–5 for the ALUs (IQ0–2 also feed the branch units), plus the load, store-address and store-data queues.</p>'},
  try:{event:'dblclick',target:'#zoom g[data-nd="int0"]',prompt:'Try it: {dbl} <b>IQ0</b>, or {click} its <b>›</b>.',expect:{level:'sched:iq:*'}}},

 {id:'same',page:'sched',level:'iq:*',target:['#up','#zoom'],place:'right',
  title:'Inside one issue queue',
  text:'<p>Its entries, wakeup and age-based select. Every <b>›</b> works this way: core blocks open <i>Inside each core block</i>; the L2 and the CHI port open <i>CHI Link</i>.</p><p><b>↑ Up</b> goes back one level. The tour goes back to the core next.</p>'},

 {id:'up',page:'main',level:'*',target:'fn:upZoom',place:'right',
  title:'Up: the CPU chip',
  text:'<p><b>↑ Up</b> goes out a level, to the CPU chip: core tiles with their L2s, the crossbar and the shared L3. The number of core tiles is a slider (<i>Build a machine</i>), not the config.</p>',
  try:{event:'click',target:'fn:upBtn',prompt:'Try it: {click} <b>↑ Up</b>.',expect:{level:'main:cpu'},
   then:{title:'The chip, and the way back',target:'fn:zoomBtns',place:'right',
    text:'<p><b>CPU · Core</b> in the sidebar (<b>Sections</b> on a narrow screen) jump straight to a level; <b>Core</b> takes you back.</p><p>The <b>?</b> button lists every control on each page<span class="xsh-kb"> (or press <kbd>?</kbd>)</span>.</p>'}}}
],

/* the Instruction Pipeline Diagram page has a tour of its own: 10 stops, all on that page, on the memcpy chart that comes with it.
   The chart changes while the tour plays (cold run, whole loop, zoom); every step sets it up again (fn.pipeBase),
   and at the end the reader gets the chart they had (fn.pipeEnd) */
tours:{pipe:[
 {id:'read',page:'pipe',target:'fn:pipeRows',prep:'fn:pipeBase',place:'right',
  title:'One row per instruction, one column per cycle',
  text:'<p>This is a <b>memcpy</b> loop on the {name} design, simulated from its RTL. Time runs to the right. A block is one pipeline stage: its letter marks the first cycle, the numbers count the cycles after it.</p><p>The core splits some instructions, so they take several rows. Here each <code>vle8.v</code> has {vleRows}.</p>',
  try:{event:'click',target:'fn:pipeCell',prompt:'Try it: {click} the green <b>e</b> block, where a load runs.',expect:'.pcur',doit:'fn:pipePick'}},

 {id:'panel',page:'pipe',target:'#panel',prep:'fn:pipeSel',place:'left',
  title:'The details of that row',
  text:'<p>The panel lists every stage of the row with its cycles. The links open the block of the core that does that work.</p><p><b>Row above</b> and <b>Row below</b> move on<span class="xsh-kb">; on the chart, so do the arrow keys</span>.</p>'},

 {id:'stages',page:'pipe',target:'#pleg',prep:'fn:pipeBase',place:'bottom',
  title:'The letters and colours',
  text:'<p>From <b>f</b>, fetch, to <b>c</b>, commit. Solid blocks are work, pale ones are mostly waiting.</p>',
  try:{event:'click',target:'#pleg button[data-k="i"]',prompt:'Try it: {click} <b>queue</b>.',expect:'#pleg button[data-k="i"][aria-pressed="true"]',
   then:{title:'Only the queue stands out',target:'fn:pipeRows',place:'right',
    text:'<p>The other stages fade. A long <b>i</b> means that an instruction waits for its data or for a free unit. {Click} <b>queue</b> again to bring the others back.</p>'}}},

 {id:'run',page:'pipe',target:['#pbar [data-run="warm"]','#pbar [data-run="cold"]'],prep:'fn:pipeBase',place:'bottom',
  title:'Warm and cold',
  text:'<p>The same code, run more than once. <b>Warm</b> is a later run: the caches are filled and most branches are predicted. <b>Cold</b> is the first run.</p>',
  try:{event:'click',target:'#pbar [data-run="cold"]',prompt:'Try it: {click} <b>Cold</b>.',expect:'#pbar [data-run="cold"][aria-pressed="true"]',
   then:{title:'A wrong guess costs time',target:'fn:pipeGap',place:'bottom',
    text:'<p>The first copy takes {coldCyc} cycles instead of {warmCyc}. The hatched block is one reason: the core guessed a branch wrong, fetched the wrong instructions and threw them away. {Click} its row to see which branch it was.</p>'}}},

 {id:'view',page:'pipe',target:['#pbar [data-view="all"]','#pbar [data-view="loop"]'],prep:'fn:pipeBase',place:'bottom',
  title:'All the detail, or the whole loop',
  text:'<p><b>Every piece</b> gives each piece of an instruction its own row. <b>Whole loop</b> fits all 4 loop trips on the screen. For other programs these buttons are called <b>Every micro-op</b> and <b>Compact</b>.</p>',
  try:{event:'click',target:'#pbar [data-view="loop"]',prompt:'Try it: {click} <b>Whole loop</b>.',expect:'#pbar [data-view="loop"][aria-pressed="true"]',
   then:{title:'The whole loop at once',target:'fn:pipeRows',place:'right',
    text:'<p>The 8 pieces of each load and store are now thin lanes in one row. This view is good for seeing how the loop trips overlap.</p>'}}},

 {id:'zoom',page:'pipe',target:['#zout','#zin','#zfit','#full'],prep:'fn:pipeZoom',place:'bottom',
  title:'Zoom and full screen',
  text:'<p><b>−</b> and <b>+</b> change the width of a cycle, <b>Fit</b> shows every cycle.<span class="xsh-kb"> Or drag across the chart to zoom in to a section. <kbd>Shift</kbd> and the mouse wheel move it sideways.</span></p><p><b>Full screen</b> shows only the diagram<span class="xsh-kb">; <kbd>Esc</kbd> leaves it</span>.</p>',
  try:{event:'click',target:'#zin',prompt:'Try it: {click} <b>+</b>.',expect:'fn:pipeZoomed'}},

 {id:'prog',page:'pipe',target:'#pcode',prep:'fn:pipeBase',place:'left',
  title:'The program',
  text:'<p>This is the code behind the chart. {Click} a line to go to its first row, and again for the next loop trip.</p>',
  try:{event:'click',target:'#pcode button[data-n="2"]',prompt:'Try it: {click} the <b>vle8.v</b> line.',expect:'#pcode button[data-n="2"].on'}},

 {id:'more',page:'pipe',target:'#pbar',prep:'fn:pipeBase',place:'bottom',
  title:'Other programs, and your own',
  text:'<p><b>Program</b> has {progs} ready-made ones{progsMore}. Search by name, type or topic, for example <b>matrix</b>.</p><p><b>Open log</b> draws a Konata log from your computer, <b>Konata log</b> saves this one. <b>Run your own code</b>, beside the program, simulates assembly that you paste. It needs an access key.</p>'},

 {id:'notes',page:'pipe',target:'#watchL button',prep:'fn:pipeBase',place:'top',
  title:'What to look for',
  text:'<p>These notes explain what is worth seeing in a chart. Some of the other programs have them too.</p>',
  try:{event:'click',target:'#watchL button',prompt:'Try it: {click} the first note.',expect:'#watchL button[aria-pressed="true"]',
   then:{title:'The note in the chart',target:'fn:pipeNote',place:'right',
    text:'<p>Its rows and cycles are marked. {Click} the note again to clear them.</p>'}}},

 {id:'top',page:'pipe',target:['#xsbr','#up','#xshelp'],prep:'fn:pipeBase',place:'bottom',
  title:'V2, V3 and the rest of the guide',
  text:'<p><b>Branch</b> shows the same program on {other}. <b>Compare</b> puts both charts on one cycle scale (memcpy only).</p><p><b>↑ Up</b> opens the core diagram, which has a tour of its own. <b>?</b> lists every button on this page.</p>'}
]},
tourEnd:{pipe:'fn:pipeEnd'},

fn:{
 /* ---- the tour of the Instruction Pipeline Diagram ---- */
 /* the chart every step starts from: memcpy, warm, every piece, nothing selected. The first time, remember what the reader had */
 pipeBase(api){const X=window.XSPipe;if(!X)return null;if(!this.back)this.back=X.keep();X.fullScr(false);if(window.XSOwn)XSOwn.shut();
  if(X.S.m!=='memcpy')X.setM('memcpy');for(const s of ['[data-run="warm"]','[data-view="all"]']){const b=api.q('#pbar '+s);if(b&&b.getAttribute('aria-pressed')!=='true')b.click()}
  X.clear();const p=api.q('.ps');if(p)p.scrollTop=p.scrollLeft=0;this.gap=null;return null},
 pipeEnd(){const b=this.back;this.back=null;if(b)b()},
 /* the cycle numbers and the first rows; fewer above the bottom sheet of a narrow screen */
 pipeRows(api){const p=api.q('.ps');if(!p)return null;const r=[...p.querySelectorAll('.pr')].slice(0,api.sheet()?7:14);return r.length?[p.querySelector('.tk')||r[0],...r]:p},
 /* the first load that runs in a load pipe */
 pipeCell(api){return api.qa('.ps .pr').filter(e=>/vle8/.test(e.textContent)).map(e=>e.querySelector('.s-e')).find(Boolean)||null},
 pipePick(api){const c=this.pipeCell(api);if(c)XSPipe.select(c.closest('.ps').dataset.br,+c.dataset.r,+c.dataset.x)},
 pipeSel(api){if(!api.q('.pcur')){this.pipeBase(api);this.pipePick(api)}else if(!this.back)this.back=XSPipe.keep();return null},
 /* the first hatched block, scrolled into view once */
 pipeGap(api){const g=api.q('.ps .wp');if(!g)return api.q('.ps');if(this.gap!==g){this.gap=g;g.scrollIntoView({block:'nearest',inline:'center'})}return g.closest('.pr')||g},
 pipeZoom(api){this.pipeBase(api);this.cw=XSPipe.cw;return null},
 pipeZoomed(){return XSPipe.cw>this.cw+.1},
 /* the rows that the note marks */
 pipeNote(api){const r=api.qa('.ps .pr.hl');return r.length?r.slice(0,api.sheet()?5:12):api.q('.ps')},

 /* the source line of the selected block (the whole panel if it is not there yet) */
 srcLine(api){return api.q('#panel p.src')||api.q('#panel')},
 /* step 2 needs the ROB in the panel (e.g. when the reader comes back with Back) */
 robSelected(api){const t=api.q('#panel .tag');if(t&&/reorder buffer/i.test(t.textContent))return null;
  const r=api.q('#zoom g[data-k="rob"]');if(r)api.click(r);return null},
 /* step 3: no block selected, so the sidebar lists everything; the drawer opens on narrow screens */
 sidePrep(api){const b=api.q('#panel #tback');if(b)b.click();return api.openSide()},
 /* the sidebar; in the bottom-sheet layout only its top (search, zoom buttons, the first sections), above the sheet */
 sideTarget(api){if(!api.sheet())return api.q('#side');const lim=innerHeight*0.5;
  const els=[api.q('#sideQ')].concat(api.qa('#sideL button[data-lv]'),api.qa('#sideL a, #sideL h2, #sideL h3, #sideL p').filter(e=>{const r=e.getBoundingClientRect();return r.height>0&&r.bottom<lim}));
  return els.filter(Boolean)},
 /* step 4: a trace the step started ends when the tour leaves the step */
 scenPrep(api){return ()=>{const b=api.q('#panel #tstop');if(b)b.click()}},
 /* a traced instruction is running: Back / Play / Next are shown */
 tracing(api){const c=api.q('#tctl');return !!(c&&c.offsetHeight>0)},
 /* the issue queues of the integer scheduler (int0.., ldu0.., sta0.., std0..) */
 iqAll(api){return api.qa('#zoom g[data-nd]').filter(g=>/^[a-z]+\d+$/.test(g.dataset.nd))},
 upBtn(api){const u=api.q('#lvUp');return u&&getComputedStyle(u).visibility!=='hidden'?u:null},
 /* Up and the drawing it changes */
 upZoom(api){const u=this.upBtn(api),z=api.q('#zoom');return u?[u,z]:z},
 /* while the tour plays, the traced instruction plays too; it stops when the tour is paused or leaves the step */
 tracePlay(api){const b=api.q('#tplay'),on=()=>b&&/pause/i.test(b.textContent);if(b&&!on())b.click();return ()=>{if(on())b.click()}},
 /* the CPU · Core buttons; on narrow screens (they are in the Sections drawer) the drawing */
 zoomBtns(api){const z=api.qa('#sideL button[data-lv]').filter(api.visible);if(z.length)return z;
  return api.q('#zoom')}
},

sheetTitles:{
 main:'Main page (CPU and core levels) on {branch}',
 cb:'Core blocks page on {branch}',
 sched:'Schedulers guide on {branch}',
 chi:'CHI Link guide (L2, CHI, L3) on {branch}',
 pipe:'Instruction Pipeline Diagram page on {branch}'
},

/* one-string rows start a group; [control, what it does, keys] */
sheets:{
 main:[
  ['Top controls'],
  ['<b>?</b>','This list, and the tour','<kbd>?</kbd>'],
  ['<b>Compare</b>','Mark blocks against {other}: + new, Δ changed, − gone; unchanged blocks fade. Stays on across pages',''],
  ['<b>{chips}</b> chips','(Compare on) Blocks only the other branch has; {click} one for a note',''],
  ['<b>What changed here</b>','(Compare on) {Click} a line to ring the blocks it names',''],
  ['<b>Branch</b>','Switch kunminghu-v2 / kunminghu-v3; you stay on the same level',''],
  ['<b>↑ Up</b>','Out one level: from the core to the CPU',''],
  ['<b>Instruction Pipeline Diagram</b>','51 functions such as memcpy, gemm and a JPEG transform, or your own code, on the real core, cycle by cycle',''],
  ['Drawing'],
  ['{Click} a block','Its facts and Scala sources in the panel; the sidebar narrows to its sections','<kbd>Tab</kbd> <kbd>Enter</kbd>'],
  ['{Dbl}, or {click} <b>›</b>','Open the block’s own drawing: Core blocks, Schedulers or CHI Link page. <b>Go inside … ›</b> in the panel does the same',''],
  ['{Click} empty space','Clear the selection; so does <b>Back to …</b> in the panel',''],
  ['CPU level','{Click} a tile, L2 or L3 for details; {dbl} a core: core level; the crossbar: CHI Link page',''],
  ['Panel'],
  ['<i>File.scala, lines a–b</i>','Open the source on GitHub at commit {commit}',''],
  ['<b>Zoom out / Zoom in</b>','Up / one level in (nothing selected)',''],
  ['Sidebar'],
  ['Sidebar toggle','Collapse or expand the sections sidebar','','desk'],
  ['<b>Sections</b> (narrow screens)','Open the sidebar as a drawer','<kbd>Esc</kbd> closes'],
  ['<b>Search</b>','Filter the sections; Enter opens the first match','<kbd>Enter</kbd>'],
  ['<b>CPU · Core</b>','Jump to that level',''],
  ['Section links','Scroll to a section; one of another level switches level first',''],
  ['<b>Sections for … · Show all</b>','With a block selected, only its sections; Show all lists them all',''],
  ['Related guides','Open the CHI Link, Schedulers, Core blocks or Instruction Pipeline Diagram page',''],
  ['Scenarios'],
  ['<b>Follow an instruction</b>','Pick an example and step it through the core','<kbd>←</kbd> <kbd>→</kbd>'],
  ['<b>or any instruction</b> box','Type a mnemonic, pick it to trace it','<kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd>'],
  ['<b>Back · Play · Next</b>','Step or autoplay the trace or request','<kbd>←</kbd> <kbd>→</kbd>'],
  ['Width meter row','Light up a stage and explain its width',''],
  ['<b>Follow a request</b> (CPU)','Step a memory request or an interrupt across the chip; Stop ends it','<kbd>←</kbd> <kbd>→</kbd>'],
  ['Other scenarios','Chips pick a case, Back / Play / Next step it, sliders set inputs',''],
  ['Links in a scenario','E.g. <b>Open the integer scheduler</b>: open the related page or level',''],
  ['<b>Build a machine</b>','Sliders and presets set the number of CPUs and cores; the CPU drawing shows that many core tiles',''],
  ['Keyboard','desk'],
  ['<kbd>Tab</kbd>, <kbd>Enter</kbd> / <kbd>Space</kbd>','Move to a block and select it',''],
  ['<kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> or <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>','With a block selected: select the nearest block that way',''],
  ['<kbd>Enter</kbd> · <kbd>Backspace</kbd>','Into the selected block, as a double-click · Up one level',''],
  ['<kbd>←</kbd> <kbd>→</kbd> (or <kbd>A</kbd> <kbd>D</kbd>)','Step a running trace or request (not while typing)',''],
  ['<kbd>Esc</kbd>','Close this list, the tour, a list box or the sections drawer','']
 ],
 cb:[
  ['Top controls'],
  ['<b>?</b>','This list, and the tour','<kbd>?</kbd>'],
  ['<b>Compare</b>','Mark parts against {other}: + new, Δ changed, − gone; unchanged parts fade. Stays on across pages',''],
  ['<b>{chips}</b> chips','(Compare on) Parts only the other branch has; {click} one for a note',''],
  ['<b>What changed here</b>','(Compare on) {Click} a line to ring the parts it names',''],
  ['<b>Branch</b>','Switch kunminghu-v2 / kunminghu-v3; you stay on the same block where the other branch has it',''],
  ['<b>↑ Up</b>','Back to the core drawing on the main page',''],
  ['<b>In the Instruction Pipeline Diagram</b>','(in the panel, for blocks the memcpy loop uses) Open the chart at the matching stage of one instruction',''],
  ['Drawing'],
  ['{Click} a part','Its facts, what it gets and sends, and its Scala sources; unrelated parts fade','<kbd>Tab</kbd> <kbd>Enter</kbd>'],
  ['{Click} empty space','Clear the selection','<kbd>Esc</kbd> on the drawing'],
  ['No <b>›</b> here','This is the lowest level; Up goes back to the core',''],
  ['Panel'],
  ['<b>Gets from / Sends to</b>','Select the part at the other end of that arrow',''],
  ['<i>File.scala L…</i>','Open the source on GitHub at commit {commit}',''],
  ['<b>Back to …</b>','Clear the selection',''],
  ['Sidebar'],
  ['Sidebar toggle','Collapse or expand the sections sidebar','','desk'],
  ['<b>Sections</b> (narrow screens)','Open the sidebar as a drawer','<kbd>Esc</kbd> closes'],
  ['<b>Search</b>','Filter the list; Enter opens the first match','<kbd>Enter</kbd>'],
  ['<b>Inside each core block</b>','Draw another block of the core; Schedulers and L2 open their guides',''],
  ['<b>CPU · Core</b>','Open the main page at that level',''],
  ['Main page sections','Open that section of the main page (chip and core scenarios)',''],
  ['Related guides','Open the CHI Link or Schedulers guide',''],
  ['Sources (page end)','The repositories at the pinned commits',''],
  ['Keyboard','desk'],
  ['<kbd>Tab</kbd>, <kbd>Enter</kbd> / <kbd>Space</kbd>','Move to a part and select it',''],
  ['<kbd>Esc</kbd>','Close this list or the tour; on the drawing, clear the selection','']
 ],
 sched:[
  ['Top controls'],
  ['<b>?</b>','This list, and the tour','<kbd>?</kbd>'],
  ['<b>Compare</b>','Mark blocks against {other}: + new, Δ changed, − gone; unchanged blocks fade. Stays on across pages',''],
  ['<b>{chips}</b> chips','(Compare on) Blocks only the other branch has; {click} one for a note',''],
  ['<b>What changed here</b>','(Compare on) {Click} a line to ring the blocks it names',''],
  ['<b>Branch</b>','Switch kunminghu-v2 / kunminghu-v3; you stay on the same drawing where the other branch has it',''],
  ['<b>↑ Up</b>','From a queue: back to its scheduler; otherwise back to the core',''],
  ['<b>In the Instruction Pipeline Diagram</b>','(in the panel, for blocks the memcpy loop uses) Open the chart at the matching stage of one instruction',''],
  ['Drawing'],
  ['{Click} a block','Its facts and Scala sources in the panel','<kbd>Tab</kbd> <kbd>Enter</kbd>'],
  ['{Dbl}, or {click} <b>›</b>','Overview → scheduler → inside one issue queue',''],
  ['{Click} empty space','Clear the selection',''],
  ['Panel'],
  ['<b>Zoom into / Look inside ›</b>','Same as a {dbl}',''],
  ['<b>Showing queue</b>','Pick another issue queue to look inside',''],
  [{v2:'<b>See all four schedulers</b>',v3:'<b>See all three schedulers</b>'},'Back to the overview; <b>Up to the …</b> goes up one level',''],
  ['<b>Back to …</b>','Clear the selection',''],
  ['<i>File.scala L…</i>','Open the source on GitHub at commit {commit}',''],
  ['<b>← kmh_core_cpu_guide</b>','Back to the main page',''],
  ['Scenarios'],
  ['<b>Prev · Next · Reset</b>','Step the cycle-by-cycle examples; chips pick the case',''],
  ['Dispatch chips and sliders','Pick uops and queue fill; see which queue each uop goes to',''],
  ['Sidebar'],
  ['Sidebar toggle','Collapse or expand the sections sidebar','','desk'],
  ['<b>Sections</b> (narrow screens)','Open the sidebar as a drawer','<kbd>Esc</kbd> closes'],
  ['<b>Search</b>','Filter the list; Enter opens the first match','<kbd>Enter</kbd>'],
  ['Section links','Scroll to a section; the guide links open the main or CHI Link page',''],
  ['Sources (page end)','The files at commit {commit}, by area',''],
  ['Keyboard','desk'],
  ['<kbd>Tab</kbd>, <kbd>Enter</kbd> / <kbd>Space</kbd>','Move to a block and select it',''],
  ['<kbd>Esc</kbd>','Close this list, the tour or the sections drawer','']
 ],
 chi:[
  ['Top controls'],
  ['<b>?</b>','This list, and the tour','<kbd>?</kbd>'],
  ['<b>Compare</b>','Mark blocks against {other}: + new, Δ changed, − gone; unchanged blocks fade. Stays on across pages',''],
  ['<b>{chips}</b> chips','(Compare on) Blocks only the other branch has; {click} one for a note',''],
  ['<b>What changed here</b>','(Compare on) {Click} a line to ring the blocks it names',''],
  ['<b>Branch</b>','Switch kunminghu-v2 / kunminghu-v3; you stay on the same drawing where the other branch has it',''],
  ['<b>↑ Up</b>','One level up; from the whole path back to the core. Browser Back / Forward retrace your moves',''],
  ['Drawing'],
  ['{Click} a block','Its facts in the panel','<kbd>Tab</kbd> <kbd>Enter</kbd>'],
  ['{Dbl}, or {click} <b>›</b>','Zoom into the L2, the CHI link, a channel or the L3','<kbd>→</kbd> or <kbd>Shift</kbd>+<kbd>Enter</kbd>'],
  ['Zoom out','From a block of an inner level','<kbd>←</kbd>'],
  ['{Click} empty space','Clear the selection',''],
  ['Panel'],
  ['<b>Zoom into … ›</b>','Same as a {dbl}',''],
  ['<b>Up to the … / See the whole path</b>','Out one level, or back to the whole path',''],
  ['<b>Back to …</b>','Clear the selection',''],
  ['<b>← kmh_core_cpu_guide</b>','Back to the main page',''],
  ['Scenarios'],
  ['<b>Follow a transaction</b>','Pick one, then Back · Play · Next, or {click} a message in the chart','<kbd>Enter</kbd> on a step'],
  ['<b>Which slice, which TxnID</b>','Type an address or pick a preset: its L2 slice and CHI TxnID; chips pick the sender and CHI issue, the slider the MSHR',''],
  ['<b>How the L2 answers a snoop</b>','Pick a line state and a snoop: the response',''],
  ['Sidebar'],
  ['Sidebar toggle','Collapse or expand the sections sidebar','','desk'],
  ['<b>Sections</b> (narrow screens)','Open the sidebar as a drawer','<kbd>Esc</kbd> closes'],
  ['<b>Search</b>','Filter the list; Enter opens the first match','<kbd>Enter</kbd>'],
  ['Section links','Scroll to a section',''],
  ['Sources (page end)','The repositories at the pinned commits: {chiSrc}',''],
  ['Keyboard','desk'],
  ['<kbd>Tab</kbd>, <kbd>Enter</kbd> / <kbd>Space</kbd>','Move to a block and select it',''],
  ['<kbd>→</kbd> <kbd>←</kbd>','Zoom in / out from the focused block',''],
  ['<kbd>Esc</kbd>','Close this list, the tour or the sections drawer','']
 ],
 pipe:[
  ['Top row'],
  ['<b>Branch</b>','Show the same program on kunminghu-v2 or kunminghu-v3',''],
  ['<b>Compare</b>','V2 and V3 charts together, on one cycle scale (memcpy only)',''],
  ['<b>↑ Up</b>','Back to the core diagram',''],
  ['<b>?</b>','The tour of this page, and this list','<kbd>?</kbd>'],
  ['Choose a chart'],
  ['<b>Program</b>',{v2:'51 ready-made programs, and your own. Type to search, for example <b>f64 vector</b>',v3:'29 ready-made programs, and your own. Type to search, for example <b>f64 scalar</b>. The grey ones cannot run on V3 yet'},'<kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd>'],
  ['<b>Warm · Cold</b>','A later run, with filled caches · the first run',''],
  ['<b>Run your own code</b>','Paste assembly and see its chart. It runs on a server and needs an access key',''],
  ['<b>Open log</b>','Draw a Konata log of RISC-V code from your computer; it stays in this browser. You can also drop it on the chart',''],
  ['<b>Konata log</b>','Save this chart as a log for the Konata viewer',''],
  ['Change the view'],
  ['<b>Every piece · Whole loop</b>','One row for each piece of an instruction · all loop trips, with the pieces as thin lanes. Other programs: <b>Every micro-op · Compact</b>',''],
  ['<b>−</b> · <b>+</b> · <b>Fit</b>','Narrower or wider cycles · show every cycle','<kbd>−</kbd> <kbd>+</kbd> <kbd>0</kbd>'],
  ['Drag across the chart','Zoom in to those cycles. <b>Undo zoom</b> goes back','<kbd>Esc</kbd> cancels','desk'],
  ['Mouse wheel','Move sideways','<kbd>Shift</kbd> + wheel','desk'],
  ['<b>Full screen</b>','Only the diagram. <b>Details</b> adds the panel beside it','<kbd>Esc</kbd> leaves'],
  ['Beside and below the chart'],
  ['A program line','Go to its first row; again: the next loop trip',''],
  ['<b>Row above · Row below</b>','(in the panel) Move the selection; <b>Clear</b> ends it',''],
  ['<b>What to look for</b>','{Click} a note to mark its rows and cycles',''],
  ['Letters and colours'],
  ['<span class="s k s-f w8" aria-hidden="true">f</span> fetch','Fetched, or waiting in the instruction buffer',''],
  ['<span class="s k s-d" aria-hidden="true">d</span> decode','In the decoder',''],
  ['<span class="s k s-r" aria-hidden="true">r</span> rename','At rename or dispatch',''],
  ['<span class="s k s-D" aria-hidden="true">D</span> dispatch','On the way to an issue queue; only some logs have it',''],
  ['<span class="s k s-i w8" aria-hidden="true">i</span> queue','Waits in an issue queue for its data or a free unit',''],
  ['<span class="s k s-a" aria-hidden="true">a</span> issue','Picked, and competing for a register read port',''],
  ['<span class="s k s-g" aria-hidden="true">g</span> read regs',{v2:'Reads its registers',v3:'Reads its registers. The V3 traces do not have it'},''],
  ['<span class="s k s-e" aria-hidden="true">e</span> execute','Runs in its unit',''],
  ['<span class="s k s-b" aria-hidden="true">b</span> bypass','The result leaves the unit; waiting instructions can already take it',''],
  ['<span class="s k s-w w8" aria-hidden="true">w</span> done','Done, waits for older instructions',''],
  ['<span class="s k s-c" aria-hidden="true">c</span> commit','Final: leaves the reorder buffer',''],
  ['Numbers','They count the cycles of a stage after its letter: <b>f 1 2</b> is 3 cycles',''],
  ['Hatched: wrong path','The core guessed a branch wrong and fetched the wrong instructions',''],
  ['{Click} a stage name','(above the chart) Fade the other stages; again to bring them back',''],
  ['In the chart'],
  ['Hover','The line above the chart names the row, cycle and stage','','desk'],
  ['{Click} a block','Its stages, cycles and links to the core, in the panel',''],
  ['{Click} a row name','Select the whole row',''],
  ['{Click} empty space','Clear the selection','<kbd>Esc</kbd>'],
  ['Sidebar'],
  ['<b>Sections</b>','Go to a part of this page, or to another guide',''],
  ['<b>Search</b>','Filter the list','<kbd>Enter</kbd> opens the first'],
  ['Keys, with the chart selected','desk'],
  ['One row · one cycle','','<kbd>↑</kbd> <kbd>↓</kbd> · <kbd>←</kbd> <kbd>→</kbd>'],
  ['Previous or next stage','','<kbd>Shift</kbd> + <kbd>←</kbd> <kbd>→</kbd>'],
  ['Ten rows','','<kbd>Page Up</kbd> <kbd>Page Down</kbd>'],
  ['First · last stage','','<kbd>Home</kbd> <kbd>End</kbd>']
 ]
}
};
