# Tollgate — the machine-payable web on Sui

HTTP 402, reborn for AI agents. Any API wraps an endpoint in Tollgate middleware; an autonomous
agent that hits it gets `402` + a Sui payment intent, auto-pays a stablecoin micropayment on-chain
from its own wallet, and retries with the on-chain receipt as proof. No accounts, no API keys, no
Stripe — the on-chain `PaymentReceipt` **is** the access credential.

- **Track:** The Agentic Web (primary) · DeFi & Payments (secondary)
- **Chain:** Sui testnet · **Money:** mintable `mUSD` (module is generic over `Coin<T>`; real USDC = one type-arg swap)
- **Package ID:** see `deployment.json` (`packageId`) after the publish step below.

## Architecture

```
packages/shared       @tollgate/shared      types, Sui client, PTB builders, receipt read/verify
packages/middleware   @tollgate/middleware  tollgate() 402 middleware + paid demo server (3 tools)
packages/agent        @tollgate/agent       payAndRetry SDK + DGrid LLM tool-use loop (the money shot)
packages/dashboard    @tollgate/dashboard   React real-time 402→payment→receipt→withdraw view
packages/deploy-demo  @tollgate/deploy-demo publish / register / fund / withdraw scripts
move/tollgate         Move package          MeteredResource<T>, pay<T>, withdraw, PaymentReceipt, mock_usd
```

Flow: `agent → GET /tool` → `402 + {price, nonce}` → `tollgate::pay<mUSD>(coin, nonce)` on Sui →
retry with `X-Tollgate-Payment: <digest>` → middleware reads the tx, verifies the `PaymentReceipt`,
consumes the nonce (replay guard) → serves the data. Provider `withdraw`s accrued earnings.

## Prerequisites

- Node ≥ 20, npm
- Sui CLI (testnet) with a funded address (`sui client faucet`)
- A DGrid API key (https://dgrid.ai) for the agent LLM

## Setup

```bash
npm install
cp .env.example .env   # fill in values after the deploy steps below
```

## Why Sui

Sub-cent, accountless, ~sub-second-finality, global stablecoin micropayments with an on-chain access
receipt — unachievable on Stripe/Web2 rails. Settlement, the access credential, and provider
withdraw all live on Sui; the module is generic over `Coin<T>`.

## Judging Quickstart (human-gated runbook)

> These steps broadcast transactions / move test funds, so a human runs them.

1. **Publish the Move package** (captures the Package ID, writes `deployment.json`):
   ```bash
   sui client publish --json move/tollgate > publish.json
   npx tsx packages/deploy-demo/src/publish.ts          # writes deployment.json (packageId, treasuryCap, coin type)
   ```
   Copy `packageId` → `TOLLGATE_PACKAGE_ID` and `musdCoinType` → `MUSD_COIN_TYPE` in `.env`.
2. **Register the 3 metered resources** (writes `deployment.json` resources):
   ```bash
   DEPLOYER_PK=<suiprivkey> npx tsx packages/deploy-demo/src/register.ts
   ```
3. **Fund the agent wallet** (mUSD + SUI gas):
   ```bash
   DEPLOYER_PK=<suiprivkey> AGENT_ADDRESS=<agent 0x…> npx tsx packages/deploy-demo/src/fund.ts
   ```
4. **Start the paid server and the dashboard:**
   ```bash
   npm run start -w @tollgate/middleware       # :8402
   npm run dev   -w @tollgate/dashboard        # Vite dev server
   ```
5. **Run the money shot** (the agent pays its own way across 3 paid tools):
   ```bash
   AGENT_PK=<suiprivkey> DGRID_API_KEY=<key> npm run demo -w @tollgate/agent
   ```
   Watch 3 real on-chain `mUSD` micropayments fire; each logs a Sui Explorer link, and the dashboard
   timeline updates live. The agent's `payAndRetry` wrapper turns each `402` into a signed Sui payment
   and retries transparently.
6. **Withdraw provider earnings** (the closer):
   ```bash
   DEPLOYER_PK=<suiprivkey> WITHDRAW_AMOUNT=<base units> \
     npx tsx packages/deploy-demo/src/withdraw.ts
   ```

## What was built during the hackathon

Everything in this repo: the `tollgate` Move module + `mock_usd` coin, the 402 middleware, the
`payAndRetry` agent SDK, the DGrid-backed LLM loop, the React dashboard, and the deploy scripts.

## Security

No keys/secrets are committed. Keys are env-only (`DEPLOYER_PK`, `AGENT_PK`, `DGRID_API_KEY`); `.env`
is git-ignored. Deploy/fund/withdraw/demo steps are human-run.

## Deadline

Target **June 20, 2026 (Pacific)** — the earlier of the handbook (June 21) and DeepSurge (June 20)
dates. Confirm the exact cutoff in the DeepSurge submission UI before tagging the final commit.

## Out of scope (v1)

TEE/verifiable-compute, refunds/disputes/escrow, agent identity/KYC, marketplace/discovery,
payment channels/batching, mainnet/real money, governance token.
