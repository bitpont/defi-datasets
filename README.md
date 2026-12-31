# Bitpont DeFi datasets

[Open Portfolio Activity](https://www.bitpont.com/portfolio/activity/#portfolioSwapReceipt) · [Read the verification guide](https://www.bitpont.com/help/ai-agents/verified-swap-receipts/) · [Review fees](https://www.bitpont.com/fees/)

Use Bitpont.com to check the original execution before recording an observation. A quoted output can differ from the transfer received. Keep estimates, final wallet movements and fee receipts in separate fields.

## Check one Bitpont swap

1. Open **Trade receipt** in the original private workspace. If the form is hidden, find **Financial tasks & trade receipts** in Portfolio Activity and use **Open workspace** to return to the original workspace. Enter the original execution ID and select **Check receipt**. See [recovery guidance](https://www.bitpont.com/developers/agent-recovery/) if the response was interrupted. Avoid a second submission.
2. Match the transaction ID, network, venue, wallet and token identities to the original order. Check that the execution is finalized and the output can be attributed to this swap.
3. For supported Jupiter and fee-bearing KyberSwap executions, record the following evidence privately. Keep amounts as base-unit integers with the token and decimals. Leave unavailable fields unknown.

| Observation | Evidence |
| --- | --- |
| Output | Record `minimumOutput` separately from `actualOutput`. Compare the two only for the same asset. |
| Wallet change | Reconcile gas, wrapping and rent before attributing a balance change to the swap. |
| Collected fee | Verify the recipient and asset. Require `fee.state` of `verified` and a present `fee.receivedAmount`. A quoted fee cannot prove payment. |

## Inspect the hosted schema

Connect to [Bitpont MCP](https://www.bitpont.com/help/ai-agents/connect-bitpont-mcp/) over Streamable HTTP at `https://www.bitpont.com/api/v1/mcp?catalog=compact`. Merge the [Bitpont entry](examples/client.json) if your client supports `mcpServers`. Keep credentials out of shared configuration.

Keep `?catalog=compact` for this example. It exposes three helpers, including a dispatcher. For schema inspection, allow only `bitpont_getTool` and keep `bitpont_callTool` disabled. Changing the catalogue does not restrict permissions.

> Use `bitpont_getTool` to inspect `bitpont_swapReceipt` and `bitpont_tradeReceipt`. Show the required inputs, scope and output fields. Stop before `bitpont_callTool`.

Discovery sends only tool names. For an original execution, use an authorized client in its original workspace. The broader trade record can distinguish venue status from wallet changes and delivery. Stop if the schema differs or Bitpont is unavailable. Keep workspace secrets, identifiers, private receipts and wallet data out of prompts and GitHub.

## Historical study

The [December 2026 study](https://github.com/bitpont/defi-datasets/tree/7a7edcd1352f8c375843385b41bc713a33009704) preserves the two Base and BNB Smart Chain examples, underlying logs and replay method from [Hummingbot Gateway issue 771](https://github.com/hummingbot/gateway/issues/771). Those third-party trades have no Bitpont execution tickets. Neither case establishes typical provider performance.

This branch replaces the saved rows and offline replay tools with hosted receipt guidance. The cited revision and its [MIT license](LICENSE) remain available for reproducing historical results.
