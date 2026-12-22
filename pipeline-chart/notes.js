/* Notes for the pipeline timeline page. The format is described at the top of chart.js.
   Every row and cycle below was checked against the traces. If the traces are made again, check them again. */
(function(){
const G='https://github.com/OpenXiangShan/GEM5/blob/51fda4fe258dd9635c243392ed93090673fd6f52/',
 X='https://github.com/OpenXiangShan/XiangShan/blob/',S='/src/main/scala/xiangshan/',
 A=X+'f2145ad6dd8cd2568711123c28ea5859ef1a60f6'+S,B=X+'111107722fb71aede19ef2195212f5605a296b2f'+S;
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
window.XS_PIPE_NOTES={
watch:[
 /* ---------- V2 ---------- */
 {title:'Loads issue three per cycle',br:'v2',run:'warm',rows:seq(2,9),cycles:[7,14],
  text:'The 8 pieces of the first <code>vle8.v</code> issue (<b>a</b>) in cycles 7, 8 and 9: three, three, then two. Each piece writes back (<b>w</b>) 5 cycles after it issues.'},
 {title:'Stores wait for the load data',br:'v2',run:'warm',rows:[2].concat(seq(10,17)),cycles:[12,18],
  text:'Store piece 1 stores the data of load piece 1, through the same register, and so on for all 8. Load piece 1 writes back in cycle 12, and store piece 1 issues in 14. The store pieces issue in pairs, in cycles 14, 15, 17 and 18. The gap after 15 comes from a 3-cycle split step for stores in the model.'},
 {title:'Loop trips overlap',br:'v2',run:'warm',rows:[16,17].concat(seq(23,30)),cycles:[13,18],
  text:'The loads of trip 2 issue from cycle 13. The last two store pieces of trip 1 issue in 18. Both trips use <code>v0</code> to <code>v7</code>, but rename gives each trip its own physical registers.'},
 {title:'Done early, committed in order',br:'v2',run:'warm',rows:seq(16,21),cycles:[13,25],
  text:'The two <code>add</code> and the <code>sub</code> of trip 1 are done in cycle 13, long before the last store pieces, which are done in 23. They stay in <b>w</b> and commit with those stores in 25.'},
 {title:'A commit gap that memcpy did not cause',br:'v2',run:'warm',rows:seq(47,54),cycles:[32,38],
  text:'Nothing commits in cycles 32 to 37. After this last copy, a branch in the test program that called memcpy is mispredicted, and commit stops. The 3rd copy has no such gap, and it also ends in cycle 43.'},
 {title:'Cold: the loop branch is mispredicted',br:'v2',run:'cold',rows:[21,22],cycles:[15,21],
  text:'The <code>bnez</code> of trip 1 is done in cycle 15, and trip 2 is fetched only in 21. In the warm run trip 2 is fetched in cycle 2. The model uses a V3-style branch predictor here, so this says nothing about V2 hardware.'},
 /* ---------- V3 ---------- */
 {title:'Load data comes 8 cycles after issue',br:'v3',run:'warm',rows:seq(2,9),cycles:[8,18],
  text:'The 8 pieces of the first <code>vle8.v</code> issue (<b>a</b>) in cycles 8, 9 and 10 and write back (<b>w</b>) in 16, 17 and 18. Three of the 8 cycles are a fixed wait that this model adds after every vector memory operation. We did not find that wait in the V3 RTL.'},
 {title:'Stores wait for the load data',br:'v3',run:'warm',rows:[2].concat(seq(10,17)),cycles:[16,25],
  text:'Store piece 1 stores the data of load piece 1, through the same register, and so on for all 8. Load piece 1 writes back in cycle 16, and store piece 1 issues in 21. The store pieces issue in pairs, in cycles 21, 22, 24 and 25. Select any piece to see the line to its partner.'},
 {title:'Loop trips overlap',br:'v3',run:'warm',rows:seq(10,17).concat(seq(23,30)),cycles:[17,25],
  text:'The four trips are fetched in cycles 0, 1, 2 and 3. The loads of trip 2 issue from cycle 17, before the stores of trip 1 issue in 21 to 25. Trip 1 commits its last row in 39.'},
 {title:'Trips overlap, but loads wait for the trip before (model only)',br:'v3',run:'warm',rows:[2,23],cycles:[9,17],
  text:'In the model a load piece also reads the old value of its destination register. So piece 1 of trip 2 waits until piece 1 of trip 1 writes back in cycle 16, and issues in 17. Trip 4 waits the same way and starts in 33. Trip 3 has the same dependence, but the model wakes its first piece early, so it starts in 24, one cycle before the write-back. The V3 RTL load queue does not read an old vector value.'},
 {title:'One load is replayed',br:'v3',run:'warm',rows:[24,28],cycles:[18,29],
  text:'Load pieces 2 and 6 of trip 2 issue together in cycle 18 and need the same data-cache bank, in different sets. Piece 6 (↻) loses and has to go again. Its first try, in cycles 20 and 21, is not recorded, so its register read (<b>g</b>) looks longer than it was. Piece 2 writes back in 26, piece 6 in 29. The V3 RTL has the same conflict rule.'},
 {title:'Stores issue out of order, commit in order',br:'v3',run:'warm',rows:seq(31,38),cycles:[27,36],
  text:'In trip 2, store piece 3 issues in cycle 30, before piece 2 in 31. Piece 6 stores the data of the replayed load and issues last, in 36. All 8 pieces still commit (<b>c</b>) in program order, in cycles 40 to 46.'},
 {title:'A commit gap that memcpy did not cause',br:'v3',run:'warm',rows:seq(10,17),cycles:[29,38],
  text:'The store pieces of trip 1 are done in cycles 29 to 33 but all commit in 38. After this last copy, a branch in the test program that called memcpy is mispredicted, and commit stops. In the 3rd copy they commit in 31 to 35, and it also ends in cycle 61.'},
 {title:'Cold: the loop branch is mispredicted',br:'v3',run:'cold',rows:[21,22],cycles:[14,22],
  text:'The <code>bnez</code> of trip 1 is done in cycle 14, and trip 2 is fetched only in 22. In the warm run the branch is predicted correctly and trip 2 is fetched in cycle 1.'}
],
trust:[
 {title:'43 and 61 cycles do not compare V2 and V3 hardware',br:null,
  text:'The warm copy ends in cycle 43 in the V2 model and 61 in the V3 model. One model setting makes 17 of these 18 cycles: a 3-cycle wait after each vector memory operation, on for V3 and off for V2. With the wait off, V3 ends in 44. With the wait on, V2 ends in 59. It costs so much because, in the model, each trip waits for the loads of the trip before. We found neither that wait in the V3 RTL nor that dependence in either RTL for this loop. The total also moves with the code around the copy: with one extra instruction in the test program, the V2 warm run ends in 45.',
  src:[['the wait, V3 config',G+'configs/example/kmhv3.py#L133'],['the wait, default 0',G+'src/cpu/o3/BaseO3CPU.py#L218'],['old destination as a source, model',G+'src/arch/riscv/isa/vector/base/vector_mem.temp.isa#L163'],['ignored in the V2 RTL',A+'backend/issue/EntryBundles.scala#L330'],['load queue sources, V3 RTL',B+'Parameters.scala#L370-L380'],['load wakeup, V3 RTL',B+'mem/pipeline/NewLoadUnit.scala#L1768-L1770']]},
 {title:'A model, not the RTL',br:null,
  text:'All cycles come from XiangShan\'s GEM5 model. No RTL simulation was run. What these notes say about the RTL comes from reading the code. Use the chart to see how the pieces, trips and commits fit together, not to quote a cycle count for the hardware. One RTL simulation of the same program would settle most of the open points.',
  src:[['V2 model config',G+'configs/example/kmhv2.py'],['V3 model config',G+'configs/example/kmhv3.py']]},
 {title:'V2: the model has too many paths for vector loads and stores',br:'v2',
  text:'In the V2 RTL, <code>vle8.v</code> and <code>vse8.v</code> share two queues, VLSU0 and VLSU1, and only two load pipes take vector loads. The model sends them to three load queues and two store queues. Two queues need at least 8 cycles for the 16 pieces of one trip. The model starts a new trip about every 6 cycles, which this RTL cannot do. The guide links next to the chart open the RTL queues.',
  src:[['VLSU queues, V2 RTL',A+'Parameters.scala#L487-L492'],['vector load pipes, V2 RTL',A+'Parameters.scala#L216'],['queues in the model',G+'configs/common/FUScheduler.py#L125-L140']]},
 {title:'V2: the RTL does more work per access',br:'v2',
  text:'The V2 RTL makes 9 micro-ops for each of these loads and stores: one moves the base address to a vector register, then 8 access memory. The model makes 8. The RTL also splits <code>vsetvli</code> into 2 micro-ops, one for <code>t0</code> and one for the vector length; the model uses 1. The RTL also passes vector loads through split and merge buffers, which the model leaves out.',
  src:[['micro-op split, V2 RTL',A+'backend/decode/DecodeUnitComp.scala#L1740-L1764'],['micro-op counts, V2 RTL',A+'backend/decode/UopInfoGen.scala#L199'],['split buffer',A+'mem/vector/VSplit.scala#L282'],['merge buffer',A+'mem/vector/VMergeBuffer.scala#L254']]},
 {title:'V3: loads are close to the RTL in structure',br:'v3',
  text:'The V3 model has the same three load queues with 20 entries each, the same 32 data-cache banks and the same bank-conflict rule as the V3 RTL. This is about structure. We did not compare cache latencies or the exact time a vector load takes.',
  src:[['load queues, V3 RTL',B+'Parameters.scala#L370-L403'],['load queues, model',G+'configs/common/FUScheduler.py#L225-L235'],['32 banks, V3 RTL',B+'cache/dcache/DCacheWrapper.scala#L173'],['bank conflict, V3 RTL',B+'cache/dcache/data/BankedDataArray.scala#L757'],['bank conflict, model',G+'src/cpu/o3/lsq.cc#L1428']]},
 {title:'V3: stores take an extra step in the model',br:'v3',
  text:'In the model a store piece issues only when its address and its data are both ready, and first spends 3 cycles in a split step. The V3 RTL has no such step, and it issues the address (STA0, STA1) and the data (VSTD0, VSTD1) from separate queues.',
  src:[['split step, model',G+'src/cpu/o3/issue_queue.cc#L788'],['VSTD queues, V3 RTL',B+'Parameters.scala#L517-L532'],['copy to the VSTD queue, V3 RTL',B+'backend/Region.scala#L307-L335']]},
 {title:'What the chart does not record',br:null,
  text:'Only the last try of each stage is kept, so the first try of a replayed load and cancelled issues are missing. For a store, <b>w</b> means finished, not written to the cache, and its <b>i</b> includes the split step. The dispatch queue (<b>D</b>) is never recorded, and the <code>mv</code> has no stages between rename and commit.',
  src:[['stage names, GEM5',G+'docs/tools/alignToRTL/PerfCCT_usage.md']]},
 {title:'What this view is good for, and what comes next',br:null,
  text:'<b>Good for:</b> seeing how pieces, trips, replays and commits fit together, and which stage an instruction waits in. <b>Not good for:</b> cycle counts of the hardware, or V2 against V3. <b>More loops</b> on this model would show other patterns, with the same limits. <b>The next step</b> for hardware answers is the same chart from an RTL simulation: both RTL branches contain the same kind of lifetime trace (PerfCCT). We have not run it.',
  src:[['PerfCCT, V2 RTL',A+'backend/rob/Rob.scala#L820'],['PerfCCT, V3 RTL',B+'backend/rob/Rob.scala#L2095-L2116']]}
]};
})();
