// Optional external check. Only call read methods on the fixed public endpoints.
import assert from "node:assert/strict";
import { dataset } from "./replay.mjs";
import receipts from "./data/receipts.json" with { type: "json" };

const urls = { base: "https://mainnet.base.org", bsc: "https://bnb-mainnet.g.alchemy.com/public" };
for (const row of dataset()) {
  const { chain, transactionHash, chainId, input, output, pool } = row;
  const rpc = async (method, params) => {
    const response = await fetch(urls[chain], {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params })
    });
    if (!response.ok) throw Error(chain + " HTTP " + response.status);
    const body = await response.json();
    if (body.error || body.result == null) throw Error(chain + ": " + (body.error?.message ?? "No result"));
    return body.result;
  };

  assert.equal(Number(await rpc("eth_chainId", [])), chainId);
  const receipt = await rpc("eth_getTransactionReceipt", [transactionHash]);
  const { blockHash, blockNumber, from, to, status } = receipt;
  const logs = receipt.logs.map(l => {
    assert.equal(l.transactionHash, transactionHash);
    assert.equal(l.blockHash, blockHash);
    assert.equal(l.blockNumber, blockNumber);
    const { logIndex, address, topics, data, removed } = l;
    return { logIndex, address, topics, data, removed };
  });
  const block = await rpc("eth_getBlockByNumber", [blockNumber, false]);
  assert.equal(block.hash, blockHash);
  assert.equal(receipt.transactionHash, transactionHash);
  assert.deepEqual({ transactionHash, blockHash, blockNumber, blockTimestamp: block.timestamp,
    from, to, status, logs }, receipts[chain]);

  const call = (to, data) => rpc("eth_call", [{ to, data }, blockNumber]);
  for (const [asset, selector] of [[input, "0x0dfe1681"], [output, "0xd21220a7"]]) {
    const token = await call(pool, selector); // token0(), token1()
    assert.equal(token, "0x" + asset.address.slice(2).padStart(64, "0"));
    assert.equal(BigInt(await call(asset.address, "0x313ce567")), BigInt(asset.decimals)); // decimals()
    const symbol = await call(asset.address, "0x95d89b41"); // symbol(), dynamic UTF-8 string
    const bytes = Buffer.from(asset.symbol, "utf8");
    const word = n => n.toString(16).padStart(64, "0");
    assert.equal(symbol, "0x" + word(32) + word(bytes.length) + bytes.toString("hex").padEnd(64, "0"));
  }
  console.log(chain + ": matching block, receipt logs, pool token order, symbols and decimals");
}
