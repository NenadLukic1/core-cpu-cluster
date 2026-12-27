/* Text for the "?" help: the tour and the button lists. The format is described at the top of help.js.
   Loaded by help.js on first use only. Facts checked against the pages and the pinned RTL:
   V2 KunminghuV2Config at XiangShan f2145ad6 (kunminghu-v2), V3 DefaultConfig at XiangShan 1111077 (kunminghu-v3). */
window.XS_HELP={
version:1,
vars:{
 v2:{branch:'kunminghu-v2',config:'KunminghuV2Config',commit:'f2145ad6',name:'V2',other:'kunminghu-v3',chips:'New in V3',robLines:'151-152',
  cmpEx:'Decode, for example, gets a Δ: 6 wide here, 8 on kunminghu-v3.',
  chiSrc:'XiangShan f2145ad6, CoupledL2 88c39b9e, OpenLLC 9e6f782'},
 v3:{branch:'kunminghu-v3',config:'DefaultConfig',commit:'1111077',name:'V3',other:'kunminghu-v2',chips:'Gone in V3',robLines:'83-84',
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

fn:{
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
  ['Top controls'],
  ['<b>?</b>','This list, and the tour','<kbd>?</kbd>'],
  ['<b>Compare</b>','Show the V2 and V3 charts together on one cycle scale (memcpy only); they scroll and zoom together. Stays on across pages',''],
  ['<b>Branch</b>','Switch kunminghu-v2 / kunminghu-v3; the copy, view, zoom and selection stay',''],
  ['<b>↑ Up</b>','Back to the core drawing on the main page',''],
  ['Above the chart'],
  ['<b>Run your own code</b>','Paste your own assembly and see its chart on this design. It runs on a server, and you need an access key from the person who runs it. The page says whether V3 can run the code, and the server estimates the time first and refuses runs of more than an hour',''],
  ['<b>Program</b>','Pick a ready-made chart or your own code. Type in the box to search by name, type or topic, for example <b>f64 vector</b> or <b>matrix</b>. On V3, programs that it cannot run yet are grey',' <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd>'],
  ['<b>Warm / Cold</b>','A later run (caches filled, most branches learned) or the 1st run',''],
  ['<b>Every piece / Whole loop</b>','Each piece of a vle8 or vse8 on its own row, with letters; or all 4 trips, with the 8 pieces as thin lanes in one row. For other programs than memcpy: <b>Every micro-op / Compact</b>',''],
  ['<b>−</b> <b>+</b> <b>Fit</b>','Cycle width; Fit shows every cycle','<kbd>−</kbd> <kbd>+</kbd> <kbd>0</kbd>'],
  ['<b>Konata log</b>','The trace of this chart as a Kanata log file',''],
  ['<b>Open log</b>','Draw any Konata log of RISC-V code, or drop the file on the chart. Its stage names are translated to the ones of the guide, and you can change that in the panel. The file stays in this browser',''],
  ['<b>Full screen</b>','Only the diagram, over the whole screen or window. <b>Details</b> adds the panel beside it','<kbd>Esc</kbd> leaves'],
  ['<b>Undo zoom</b>','Back to the view before the last zoom by dragging',''],
  ['Chart'],
  ['Letters and numbers','<b>F 1 2 3</b>: the letter is the first cycle of a stage, the numbers count the cycles since then',''],
  ['Hatched block: wrong path','The core guessed a branch wrong, fetched the wrong instructions and threw them away. Select the row to see which branch it was',''],
  ['Ctrl + mouse wheel','In full screen: down moves the diagram left, to later cycles; up moves it right, to earlier ones','','desk'],
  ['Drag across the chart','Hold the left button and draw a section of cycles; let go to zoom in to it','<kbd>Esc</kbd> cancels','desk'],
  ['Hover','Name the row, cycle and stage above the chart','','desk'],
  ['{Click} a cell','Its micro-op, every stage with its cycles, and links to the matching blocks in the panel',''],
  ['{Click} a row label','Select the whole row',''],
  ['A vle8 or vse8 piece','The panel links it to the piece that stores or loads the same data; a line joins the two (not in the V3 real design, where stores do not wait for the data to issue)',''],
  ['{Click} a stage name','(above the chart) Fade the other stages; links for every kind of instruction',''],
  ['{Click} a program line','Go to its first row; again: the next loop trip',''],
  ['{Click} empty space','Clear the selection','<kbd>Esc</kbd> on the chart'],
  ['Panel'],
  ['Stage in the table','Select that stage and get its links',''],
  ['<b>Row above / Row below</b>','Move the selection; <b>Clear</b> ends it',''],
  ['Below the chart'],
  ['<b>What to look for</b>','{Click} a note to mark its rows and cycles',''],
  ['Sidebar'],
  ['Sidebar toggle','Collapse or expand the sections sidebar','','desk'],
  ['<b>Sections</b> (narrow screens)','Open the sidebar as a drawer','<kbd>Esc</kbd> closes'],
  ['<b>Search</b>','Filter the list; Enter opens the first match','<kbd>Enter</kbd>'],
  ['Keyboard, with the chart focused','desk'],
  ['<kbd>↑</kbd> <kbd>↓</kbd> · <kbd>←</kbd> <kbd>→</kbd>','One row · one cycle',''],
  ['<kbd>Shift</kbd>+<kbd>←</kbd> <kbd>→</kbd>','Previous or next stage',''],
  ['<kbd>Page Up</kbd> <kbd>Page Down</kbd> · <kbd>Home</kbd> <kbd>End</kbd>','Ten rows · first or last stage of the row','']
 ]
}
};
