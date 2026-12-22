// Offline only. Use the compiled verifier from the evidence checkout, leaving V1 pinned.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const root = resolve(process.argv[2] ?? "../Tonolith");
const fromCore = createRequire(resolve(root, "package.json"));
const { Address, Cell } = fromCore("@ton/core");
const load = (file) => import(pathToFileURL(resolve(root, "dist/packages", file + ".js")));
const { buildV2CarryDeployment } = await load("sdk/src/carry");
const { verifyRunFromSources, verifyV2CarryHistory } = await load("verifier/src/index");
const read = (filename) => JSON.parse(readFileSync(resolve(root, "benchmarks/v2", filename), "utf8"));
const { descriptor, network, evidence } = read("carry-testnet.json");
const finality = read("carry-testnet-finality.json");
assert.equal(network, "testnet");
const plan = buildV2CarryDeployment({
  ...descriptor,
  bootstrapCode: Cell.fromBase64(descriptor.bootstrapCode),
  runtimeCode: Cell.fromBase64(descriptor.runtimeCode),
  initializer: Address.parse(descriptor.initializer),
});
const report = await verifyV2CarryHistory(plan, network, evidence);
assert(report.verified);
assert.equal(plan.runId, "a0c0491fc153b120e0b2c7d5a1f5c2be0eef7cfc5232f763d4706c8cbbb8b714");
const rows = [];
for (const [id, core] of plan.cores.entries()) {
  const address = core.bootstrap.address.toRawString();
  const { trace } = await verifyRunFromSources(address, {
    ...core.artifact.manifest, address, network,
    codeHash: core.runtime.codeHash, dataHash: core.runtime.dataHash,
    bootstrapCodeHash: core.bootstrap.stateInit.code.hash().toString("hex"),
    stateInitHash: core.bootstrap.stateInitCell.hash().toString("hex"),
  }, evidence[id].map(snapshot => ({ id: snapshot.source, fetchSnapshot: async () => snapshot })),
  { initialState: core.runtime.initialState, rom: core.artifact.assembly.words }, { includeTrace: true });
  assert(trace);
  let state = trace.frames[0].before;
  for (const receipt of report.fees[id]) {
    const { hash, lt, totalFeesNano, gasUsed } = receipt;
    const block = finality.find(item => item.hash === hash);
    assert.equal(block.address, address);
    assert.equal(block.lt, lt);
    assert.equal(block.feesNano, totalFeesNano.toString());
    const frame = trace.frames.find(item => item.transactionHash === hash);
    const link = report.inputLinks.find(item => [item.source, item.destination].includes(hash));
    const ack = report.acknowledgementLinks.find(item => item.destination === hash);
    const input = link ?? report.inputLinks.find(item => item.destination === ack?.source);
    const instruction = frame?.instructionWord === undefined ? null :
      core.artifact.assembly.sourceMap.find(item => item.address === frame.before.pc).source;
    const event = hash === report.cores[id].deployment.transactionHash ? "activate" :
      instruction ? "execute" : ack ? "ack" : link?.source === hash ? "dispatch" :
      link?.destination === hash ? "receive" : null;
    assert(event);
    if (frame) {
      assert.equal(frame.before.stateHash, state.stateHash);
      state = frame.after;
    }
    rows.push({
      hash, lt, core: id, block: Number(block.masterchain.id.split(",").pop().slice(0, -1)),
      fee: Number(totalFeesNano), gas: Number(gasUsed), event, instruction,
      port: input?.message.sourcePort ?? null, value: input?.message.value ?? null,
      duplicate: input?.destination === report.duplicate.repeatedTransaction,
      state: state.stateHash, pc: state.pc, acc: state.accumulator, halted: state.status === 3,
    });
  }
  assert.equal(state.stateHash, report.cores[id].finalStateHash);
}
rows.sort((a,b) => Number(BigInt(a.lt) - BigInt(b.lt)));
assert.equal(rows.length, 28);
assert.equal(new Set(rows.map(row => row.hash)).size, finality.length);
assert.equal(rows.reduce((sum, row) => sum + row.fee, 0), 59980628);
const original = rows.find(row => row.hash === report.duplicate.originalTransaction);
const duplicate = rows.find(row => row.hash === report.duplicate.repeatedTransaction);
assert.equal(original.state, duplicate.state);
assert.equal(duplicate.state, report.duplicate.afterStateHash);
const snapshot = {
  runId: report.runId,
  addresses: plan.cores.map(core => core.bootstrap.address.toString({testOnly: true})),
  rows,
};
writeFileSync("data/carry-testnet.json", JSON.stringify(snapshot, null, 2) + "\n");
