import test from "node:test";
import assert from "node:assert/strict";
import { dataset, replay, parseUnits } from "../replay.mjs";
import cases from "../data/cases.json" with { type: "json" };
import receipts from "../data/receipts.json" with { type: "json" };
import published from "../data/fills.json" with { type: "json" };

test("published dataset is reproducible", () => {
  assert.deepEqual(dataset(), published);
});

test("Base under-report is 285 micro-USDC", () => {
  const row = dataset()[0];
  assert.equal(row.outputLogIndex, 26);
  assert.equal(row.receivedRaw, "2052596");
  assert.equal(row.received, "2.052596");
  assert.equal(row.gapRaw, "285");
  assert.equal(row.gapBps, "1.38868");
  assert.equal(row.replyEqualsQuote, true);
  assert.equal(row.replyEqualsTransfer, false);
});

test("BSC over-report is 2,389,487,428,542 raw WBNB units", () => {
  const row = dataset()[1];
  assert.equal(row.outputLogIndex, 344);
  assert.equal(row.paidRaw, "3000000000000000000");
  assert.equal(row.receivedRaw, "5341482781839096");
  assert.equal(row.gapRaw, "-2389487428542");
  assert.equal(row.gap, "-0.000002389487428542");
  assert.equal(row.gapBps, "-4.47145");
  assert.equal(row.replyEqualsQuote, true);
  assert.equal(row.replyEqualsTransfer, false);
});

test("compare to the reply independently of the quote", () => {
  const input = structuredClone(cases[0]);
  input.reported.executeAmountOut = "2.052596";
  const result = replay(input, receipts.base);
  assert.equal(result.gap, "0");
  assert.equal(result.gapBps, "0");
  assert.equal(result.replyEqualsQuote, false);
  assert.equal(result.replyEqualsTransfer, true);
});

test("array position and other events do not define output", () => {
  const receipt = structuredClone(receipts.bsc);
  receipt.logs.reverse();
  assert.deepEqual(replay(cases[1], receipt), published[1]);
});

test("only exact decimal strings are accepted", () => {
  assert.equal(parseUnits("3.000000000000000001", 18), 3000000000000000001n);
  for (const bad of [2.052311, "-1", "2e0", "0.0000001", "1.2.3"]) {
    assert.throws(() => parseUnits(bad, 6));
  }
});

for (const [label, change] of [
  ["failed receipt", r => { r.status = "0x0"; }],
  ["wrong transaction", r => { r.transactionHash = receipts.bsc.transactionHash; }],
  ["wrong block", r => { r.blockNumber = receipts.bsc.blockNumber; }],
  ["removed event", r => { r.logs[0].removed = true; }],
  ["reused index", r => { r.logs[0].logIndex = r.logs[1].logIndex; }],
  ["wrong asset", r => { r.logs[0].address = receipts.bsc.logs[0].address; }],
  ["wrong recipient", r => { r.logs[0].topics[2] = r.logs[0].topics[1]; }],
  ["wrong signature", r => { r.logs[0].topics[0] = r.logs[2].topics[0]; }],
  ["second output", r => { r.logs.push({ ...r.logs[0], logIndex: "0x55" }); }],
  ["short data", r => { r.logs[0].data = "0x1f51f4"; }],
  ["mismatched pool amount", r => { r.logs[0].data = r.logs[1].data; }]
]) {
  test("reject " + label, () => {
    const receipt = structuredClone(receipts.base);
    change(receipt);
    assert.throws(() => replay(cases[0], receipt));
  });
}
