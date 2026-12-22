import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { rows, addresses } = JSON.parse(readFileSync("data/carry-testnet.json", "utf8"));
assert.equal(addresses.length, 2);
assert.equal(rows.length, 28);
assert.equal(new Set(rows.map(row => row.hash)).size, 28);
assert.equal(new Set(rows.map(row => row.block)).size, 9);
for (const [i, row] of rows.entries()) {
  assert.match(row.hash, /^[a-f0-9]{64}$/);
  assert.match(row.state, /^[a-f0-9]{64}$/);
  assert(row.fee > 0 && row.gas > 0);
  if (i > 0) assert(BigInt(row.lt) > BigInt(rows[i - 1].lt));
}
for (const core of [0,1]) {
  const history = rows.filter(row => row.core === core);
  assert.equal(history[0].event, "activate");
  assert(history.at(-1).halted);
  assert.equal(history.filter(r => r.event === "execute").length, [10,7][core]);
  assert.equal(history.reduce((s,r) => s + r.fee,0), [32852412,27128216][core]);
}
const deliveries = rows.filter(r => r.event === "receive");
assert.deepEqual(deliveries.map(r => [r.port,r.duplicate]), [[0,false],[0,true],[1,false]]);
assert.deepEqual(deliveries.map(r => r.value), [0,0,1]);
assert.equal(deliveries[0].state, deliveries[1].state);
assert.notEqual(deliveries[1].state, deliveries[2].state);
assert.equal(rows.find(r => r.instruction === "ADD R0").acc, 0);
assert.equal(rows.find(r => r.instruction === "OUT").acc, 1);
console.log("V2 snapshot passed · 28 receipts, one duplicate and carry 1");
