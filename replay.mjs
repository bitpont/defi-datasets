// Deliberately narrow replay for two direct, single-pool swaps in Gateway issue 771.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import cases from "./data/cases.json" with { type: "json" };
import receipts from "./data/receipts.json" with { type: "json" };

const transfer = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const swap = "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67";

export function parseUnits(value, decimals) {
  assert.ok(Number.isInteger(decimals) && decimals >= 0 && decimals <= 255);
  assert.match(value, /^(0|[1-9]\d*)(\.\d+)?$/);
  const [whole, fraction = ""] = value.split(".");
  assert.ok(fraction.length <= decimals, "Precision exceeds token decimals");
  return BigInt(whole + fraction.padEnd(decimals, "0"));
}

function decimal(amount, digits) {
  const magnitude = amount < 0n ? -amount : amount;
  const raw = magnitude.toString().padStart(digits + 1, "0");
  if (!digits) return String(amount);
  const tail = raw.slice(-digits).replace(/0+$/, "");
  return (amount < 0n ? "-" : "") + raw.slice(0, -digits) + (tail ? "." + tail : "");
}

// Round once to 5 decimal places, with ties away from zero.
function basisPoints(delta, reported) {
  assert.ok(reported > 0n);
  const abs = delta < 0n ? -delta : delta;
  const scaled = (abs * 10000n * 100000n + reported / 2n) / reported;
  return decimal(delta < 0n ? -scaled : scaled, 5);
}

function address(topic) {
  assert.match(topic, /^0x0{24}[0-9a-f]{40}$/);
  return "0x" + topic.slice(-40);
}

function one(logs, signature, contract) {
  const matches = logs.filter(l => l.topics[0] === signature && l.address === contract);
  assert.equal(matches.length, 1, "Expected exactly one matching event for " + contract);
  const [log] = matches;
  assert.equal(log.topics.length, 3);
  return log;
}

export function replay(row, receipt) {
  const { chain, chainId, block, transactionHash, input, output, recipient, reported } = row;
  assert.equal(({ base: 8453, bsc: 56 })[chain], chainId);
  assert.equal(transactionHash, receipt.transactionHash);
  assert.equal(block, Number(receipt.blockNumber));
  assert.equal(receipt.status, "0x1", "Receipt must indicate success");
  assert.equal(receipt.from, recipient);
  assert.match(receipt.blockHash, /^0x[0-9a-f]{64}$/);
  const { logs } = receipt;
  assert.ok(logs.every(l => l.removed === false), "Removed log");
  const indexes = logs.map(l => Number(l.logIndex));
  assert.ok(indexes.every(n => Number.isSafeInteger(n) && n >= 0));
  assert.equal(new Set(indexes).size, indexes.length, "Duplicate block log index");

  const debit = one(logs, transfer, input.address);
  const credit = one(logs, transfer, output.address);
  const pool = address(credit.topics[1]);
  assert.equal(address(debit.topics[1]), recipient);
  assert.equal(address(debit.topics[2]), pool);
  assert.equal(address(credit.topics[2]), recipient, "Unexpected output recipient");
  assert.notEqual(pool, recipient);
  for (const log of [debit, credit]) assert.match(log.data, /^0x[0-9a-f]{64}$/);
  const paid = BigInt(debit.data);
  const received = BigInt(credit.data);
  assert.equal(paid, parseUnits(reported.amountIn, input.decimals));
  assert.ok(paid > 0n && received > 0n);

  // The recorded pools have the sold token at token0, and the bought token at token1.
  const event = one(logs, swap, pool);
  assert.equal(address(event.topics[1]), receipt.to);
  assert.equal(address(event.topics[2]), recipient);
  assert.match(event.data, /^0x[0-9a-f]{320}$/);
  const word = i => BigInt.asIntN(256, BigInt("0x" + event.data.slice(2 + 64 * i, 66 + 64 * i)));
  assert.equal(word(0), paid, "Swap amount0 differs from transfer");
  assert.equal(word(1), -received, "Swap amount1 differs from transfer");

  const quoted = parseUnits(reported.quotedAmountOut, output.decimals);
  const reply = parseUnits(reported.executeAmountOut, output.decimals);
  const gap = received - reply;
  return {
    ...row, blockHash: receipt.blockHash,
    blockTimeUTC: new Date(Number(receipt.blockTimestamp) * 1000).toISOString(),
    pool, inputLogIndex: Number(debit.logIndex), outputLogIndex: Number(credit.logIndex),
    swapLogIndex: Number(event.logIndex), paidRaw: String(paid),
    quotedRaw: String(quoted), reportedRaw: String(reply), receivedRaw: String(received),
    received: decimal(received, output.decimals), gapRaw: String(gap),
    gap: decimal(gap, output.decimals), gapBps: basisPoints(gap, reply),
    replyEqualsQuote: quoted === reply, replyEqualsTransfer: reply === received
  };
}

export function dataset() {
  return cases.map(row => replay(row, receipts[row.chain]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(dataset(), null, 2));
}
