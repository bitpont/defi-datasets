# Bitpont DeFi datasets

**Did the swap reply match the transfer?** In both cases from [Hummingbot Gateway #771](https://github.com/hummingbot/gateway/issues/771), the reported execution reply equals the quote. Both receipts show a different amount sent to the recipient. The difference changes sign across the two cases.

| Transaction · 1 Dec 2026 UTC | Input | Reported output | Transfer to recipient | Transfer − reply (bps) |
| --- | --- | ---: | ---: | ---: |
| [Base · 12:08:58](https://basescan.org/tx/0xf786a1537a52cf29ed2facdb787e63570e7a234120faf29ef59185fc2c404385#eventlog) | 0.0012 WETH | 2.052311 USDC | 2.052596 USDC | +1.38868 |
| [BNB Smart Chain · 14:02:24](https://bscscan.com/tx/0xe6724562f97658639701a74b118957d6a6a8af23f0a05cf1c6ba635883e706f4#eventlog) | 3 USDT | 0.005343872269267638 WBNB | 0.005341482781839096 WBNB | −4.47145 |

[Download the two annotated rows](data/fills.json) · [Inspect the receipt logs](data/receipts.json) · [Review the case inputs](data/cases.json)

## Use with Bitpont

[Build a market data integration ↗](https://www.bitpont.com/developers/?utm_source=github&utm_medium=readme&utm_campaign=defi-datasets) · [Partner integrations](https://www.bitpont.com/business/?utm_source=github&utm_medium=readme&utm_campaign=defi-datasets&utm_content=partner)

Use public market reads for new observations and record source times separately from execution receipts.

The local analysis is free. [Route and network fees](https://www.bitpont.com/fees/) can apply when you transact. The links include this project’s campaign name and carry no receipt or wallet data.

## Reproduce offline

Use Node.js 24 from the repository root. No install, credentials or wallet required.

```sh
node replay.mjs
node --test
```

The first command prints the complete JSON dataset. The second rebuilds it in memory, compares every field with the published rows, then exercises reject cases, including a changed recipient, duplicate output and inconsistent pool amounts. Neither command makes network requests.

## Follow one observation

In the Base receipt, block **64682812**, the USDC transfer at block log index **26** has data ending in `1f51f4`. Interpreting the full 32-byte word as an unsigned integer yields `2052596`. With six decimals, this is 2.052596 USDC. Subtract the issue's reported 2.052311 USDC to get **+285 raw units**.

The BNB Smart Chain receipt, block **136818699**, credits WBNB at index **344**. Its 18-decimal value differs from the reply by **−2389487428542 raw units**. The first transfer in both receipts happens to be the output. The replay matches the contract, event signature and indexed addresses regardless of array order.

## Data and method

- [Case inputs](data/cases.json) identify the network, transaction, block, recipient, assets and decimal counts. The `reported` fields transcribe three numeric strings per test from [issue #771](https://github.com/hummingbot/gateway/issues/771), filed against a development build. Public chain data cannot establish the original quote or what Gateway returned.
- [Receipt extracts](data/receipts.json) retain the transaction and block IDs, block time, sender, target, status and every log's index, emitter, topics, data and removal flag. Ancillary fields such as gas and bloom filters were omitted. Indices are block-wide.
- [Replay](replay.mjs) requires a successful receipt and one [ERC-20 Transfer](https://eips.ethereum.org/EIPS/eip-20#transfer-1) per selected contract. The input goes from the recipient to the pool. The output travels back. As a consistency check the pool's [Swap event](https://github.com/Uniswap/v3-core/blob/main/contracts/interfaces/pool/IUniswapV3PoolEvents.sol) must show the same signed deltas, positive for token0 in and negative for token1 out. Both events come from the same transaction.
- [Annotated rows](data/fills.json) use string amounts. `paidRaw`, `quotedRaw`, `reportedRaw` and `receivedRaw` are integer base units. `gapRaw = receivedRaw − reportedRaw`. The `received` and `gap` columns use the output asset's decimals. `gapBps = 10000 × gapRaw / reportedRaw`, rounded once to five decimal places with ties away from zero. The two equality flags compare the execution reply separately to the quote and to the output transfer.

## Check the public sources

```sh
node verify.mjs
```

This optional online check calls [Base](https://mainnet.base.org) and [BNB Smart Chain via Alchemy](https://www.alchemy.com/rpc/bnb). It compares chain ID, block hash and timestamp, receipt fields and all logs. Read-only calls at each transaction's block check `token0()`, `token1()`, `symbol()` and `decimals()`. The initial BSC receipt was also retrieved from [BNB Chain's public endpoint](https://bsc-dataseed.binance.org). Public RPCs may rate limit or prune historical state. An unavailable check does not change the stored observations.

## Scope and reuse

These are two cases selected because someone reported a discrepancy. They cannot establish prevalence, execution quality, trading profit or the behavior of another release. A transfer to a recipient is an event-level observation. This replay does not reconstruct wallet balances, gas, fees, native transfers, rebases, multiple routes or finality. It makes no claim about who controls the recipient.

The dataset records factual values from public chain data and the linked issue, checked on 18 December 2026. Preserve the source links, chain IDs, transaction hashes and log indices when citing observations. The project license covers Bitpont's original work. Third-party text, brands and services remain subject to their own terms. No affiliation or endorsement is implied.

[MIT license](LICENSE) · [Contribute](CONTRIBUTING.md) · [Security](SECURITY.md)
