# WageStream — Real-Time USDC Payroll on Arc

> Stream wages to your global workforce in real-time using USDC on Arc. Powered by Circle.

**Live Demo**: [Deploy on Vercel](https://vercel.com/new) · [ArcScan](https://testnet.arcscan.app/address/0x65e04fab8abeae2920cd4287cf420470b54af22f)

**Hackathon**: Ignyte Stablecoin Commerce Stack Challenge  
**Tracks**: Track 1 — Cross-Border Payments & Remittances · Track 2 — SME Trade Finance  
**Stack**: Circle USDC + Arc Blockchain + Circle Wallets

---

## The Problem

The GCC has **8.8 million expat workers** sending **$39B+ home annually**. Payroll and remittance infrastructure is fundamentally broken:

| Pain Point | Current System | WageStream |
|---|---|---|
| Payment speed | 2–3 day bank delays | **< 1 second** (Arc finality) |
| Transaction cost | 5–9% via money changers | **~$0.006/tx** (Arc gas in USDC) |
| Pay cycle | Monthly lump sum | **Per-second streaming** |
| Fund access | Locked until payday | **Withdraw anytime** |
| FX transparency | Hidden spreads, opaque rates | **USDC stable value, real-time AED display** |
| Wallet onboarding | Browser extension required | **One-click local wallet, no extension** |

## The Solution

WageStream is a smart contract payroll system where employers deposit USDC into an escrow contract that streams wages to workers **per second**. Workers see their balance growing in real-time and can withdraw earned wages instantly — all settled on Arc with sub-second finality.

### Key Features

- **Real-time streaming** — Wages accrue every second, visible in the UI with a live counter
- **Multi-wallet support** — Create, switch, and delete wallets persisted in localStorage
- **Remittance corridors** — 6 UAE corridors (IN, PH, PK, BD, EG, LK) with live FX rates and AED display
- **Fee comparison widget** — See WageStream vs traditional remittance savings side-by-side
- **Bulk payroll** — Upload CSV to create multiple streams at once with progress tracking
- **Employer analytics** — Total streams, active workers, USDC deployed, estimated savings
- **Transaction history** — Full on-chain event indexing with settlement receipts and CSV export
- **Worker onboarding** — Copy wallet address, share with employer, withdraw anytime

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js 15)                        │
│                                                                  │
│  ┌────────────────────┐          ┌────────────────────┐          │
│  │ Employer Dashboard │          │  Worker Dashboard  │          │
│  │                    │          │                    │          │
│  │ • Create Stream    │          │ • View Streams     │          │
│  │ • Fund Escrow      │          │ • Live Counter     │          │
│  │ • Cancel Stream    │          │ • Withdraw USDC    │          │
│  │ • Bulk Payroll CSV │          │ • Copy Address     │          │
│  │ • Analytics        │          │ • Tx History       │          │
│  └────────┬───────────┘          └────────┬───────────┘          │
│           │                               │                      │
│           └───────────────┬───────────────┘                      │
│                           │                                      │
│                 ┌─────────▼─────────┐                            │
│                 │   Circle Wallet   │                            │
│                 │  (local key gen,  │                            │
│                 │   localStorage)   │                            │
│                 └─────────┬─────────┘                            │
└───────────────────────────┼──────────────────────────────────────┘
                            │ viem (EIP-1559 local signing)
┌───────────────────────────▼──────────────────────────────────────┐
│                  Arc Testnet (Chain ID: 5042002)                 │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │                  PayrollStream.sol                       │    │
│  │                                                          │    │
│  │  createStream(worker, totalDeposit, duration) → streamId │    │
│  │  getAvailable(streamId) → vested - withdrawn             │    │
│  │  withdraw(streamId, amount)                              │    │
│  │  cancelStream(streamId)                                  │    │
│  │  getStream(streamId) → (employer, worker, rate, etc.)    │    │
│  └────────────────────────┬─────────────────────────────────┘    │
│                           │                                      │
│  ┌────────────────────────▼─────────────────────────────────┐    │
│  │              USDC (0x3600...0000)                        │    │
│  │  approve() · transferFrom() · balanceOf()                │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Gas: paid in USDC (~$0.006/tx) · Finality: sub-second           │
└──────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Employer creates wallet** → EVM keypair generated locally, persisted in `localStorage`
2. **Employer funds wallet** → Gets testnet USDC from [Circle Faucet](https://faucet.circle.com)
3. **Employer creates stream** → Approves USDC → Calls `createStream()` → Contract holds escrow
4. **Worker creates wallet** → Shares address with employer → Stream is linked
5. **Wages stream per second** → `getAvailable()` calculates `rate × elapsed - withdrawn`
6. **Worker withdraws** → Calls `withdraw()` → USDC transferred to worker wallet
7. **Employer cancels** → Calls `cancelStream()` → Remaining balance refunded

---

## Smart Contract

**`PayrollStream.sol`** — deployed on Arc Testnet

| Field | Value |
|---|---|
| Address | `0x65e04fab8abeae2920cd4287cf420470b54af22f` |
| Network | Arc Testnet |
| Chain ID | `5042002` |
| USDC | `0x3600000000000000000000000000000000000000` |
| Explorer | [ArcScan](https://testnet.arcscan.app/address/0x65e04fab8abeae2920cd4287cf420470b54af22f) |

### Core Functions

| Function | Visibility | Description |
|---|---|---|
| `createStream(worker, totalDeposit, duration)` | external | Creates a new wage stream. Transfers USDC from employer. Returns `streamId`. |
| `getAvailable(streamId)` | view | Returns vested but unwithdrawn USDC at current block timestamp. |
| `withdraw(streamId, amount)` | external | Worker pulls earned wages. Reverts if `amount > available`. |
| `cancelStream(streamId)` | external | Employer stops stream. Refunds remaining balance. Emits `StreamCancelled`. |
| `getStream(streamId)` | view | Returns full stream struct: employer, worker, rate, duration, deposited, withdrawn, active. |

### Events

| Event | Fields |
|---|---|
| `StreamCreated` | `streamId, employer, worker, totalDeposit, duration, rate` |
| `Withdrawn` | `streamId, worker, amount` |
| `StreamCancelled` | `streamId, employer, refund` |

### Design Decisions

- **Time-based vesting**: Uses `block.timestamp` for deterministic per-second accrual
- **Pull pattern**: Workers withdraw themselves (no push to unknown addresses)
- **USDC approval flow**: Standard ERC-20 `approve` + `transferFrom` — employer must approve first
- **No re-entrancy guards needed**: No external calls during state changes
- **6-decimal USDC**: All amounts use USDC's native 6-decimal precision

---

## Circle Tools Used

| Product | Usage | Why Chosen |
|---|---|---|
| **USDC** | Settlement currency for all wage streams. Gas token on Arc. | Regulated, dollar-pegged, dominant in GCC remittance corridors |
| **Arc** | L1 blockchain — sub-second deterministic finality enables per-second streaming | Only L1 with deterministic finality fast enough for per-second UX |
| **Circle Wallets** | Embedded wallet creation — local EVM keypair in localStorage | Workers don't need browser extensions; critical for 8.8M GCC expats |
| **CCTP** | (Architecture) Cross-chain USDC bridging for multi-rail payroll | Enables employers to fund from any CCTP-supported chain |

---

## Project Structure

```
wagestream/
├── .env.example              # Environment variable template
├── .gitignore
├── vercel.json               # Vercel deployment config
├── package.json              # Root workspace scripts
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── README.md
│
├── packages/
│   ├── contracts/            # Solidity smart contracts
│   │   ├── contracts/
│   │   │   └── PayrollStream.sol
│   │   ├── scripts/
│   │   │   └── deploy.ts
│   │   ├── hardhat.config.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── frontend/             # Next.js 15 application
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx
│       │   │   ├── page.tsx
│       │   │   ├── globals.css
│       │   │   ├── api/circle/       # API routes for Circle Wallet
│       │   │   └── dashboard/
│       │   │       ├── employer/page.tsx
│       │   │       └── worker/page.tsx
│       │   ├── components/
│       │   │   ├── ui/               # Primitive components
│       │   │   │   ├── badge.tsx
│       │   │   │   ├── button.tsx
│       │   │   │   ├── card.tsx
│       │   │   │   ├── input.tsx
│       │   │   │   └── tabs.tsx
│       │   │   ├── WalletConnect.tsx
│       │   │   ├── StreamCard.tsx
│       │   │   ├── StreamVisualizer.tsx
│       │   │   ├── TransactionHistory.tsx
│       │   │   ├── AnalyticsCards.tsx
│       │   │   ├── RemittanceComparison.tsx
│       │   │   ├── CurrencyDisplay.tsx
│       │   │   └── Navbar.tsx
│       │   ├── dashboard/
│       │   │   ├── CreateStreamForm.tsx
│       │   │   ├── EmployerStreamList.tsx
│       │   │   └── BulkPayroll.tsx
│       │   ├── hooks/
│       │   │   ├── useWallet.ts
│       │   │   ├── useMounted.ts
│       │   │   ├── usePayrollStream.ts
│       │   │   ├── useEmployerAnalytics.ts
│       │   │   ├── useTransactionHistory.ts
│       │   │   └── useCircleWallet.ts
│       │   └── lib/
│       │       ├── config.ts
│       │       ├── utils.ts
│       │       ├── fx.ts
│       │       ├── corridors.ts
│       │       ├── tx-utils.ts
│       │       ├── circle-api.ts
│       │       ├── circle-types.ts
│       │       └── providers.tsx
│       ├── next.config.ts
│       ├── package.json
│       └── tsconfig.json
```

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- [pnpm](https://pnpm.io/) 8+

### Local Development

```bash
# 1. Clone and install
git clone <repo-url> wagestream
cd wagestream
pnpm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your values (see Environment Variables below)

# 3. Start the dev server
pnpm dev
```

Frontend runs at `http://localhost:3000`

### Deploy Contract

```bash
cd packages/contracts

# Set deployer private key in .env or inline
DEPLOYER_PRIVATE_KEY=0x... npx hardhat run scripts/deploy.ts --network arcTestnet
```

### Build

```bash
# Build frontend only
pnpm build

# Compile contracts
pnpm compile
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_ARC_RPC_URL` | Yes | `https://rpc.testnet.arc.network` | Arc Testnet RPC endpoint |
| `NEXT_PUBLIC_PAYROLL_STREAM_ADDRESS` | Yes | — | Deployed PayrollStream contract address |
| `NEXT_PUBLIC_USDC_ADDRESS` | Yes | `0x3600...0000` | USDC contract address on Arc Testnet |
| `CIRCLE_API_KEY` | No | — | Circle API key for platform wallet features |
| `CIRCLE_WALLET_SET_ID` | No | — | Circle Wallet Set ID |
| `DEPLOYER_PRIVATE_KEY` | No | — | Private key for contract deployment (contracts only) |

### Vercel Deployment

1. Connect your GitHub repo to Vercel
2. Set environment variables in Vercel dashboard (all `NEXT_PUBLIC_*` vars)
3. Deploy — `vercel.json` handles the monorepo build automatically

Or use the CLI:

```bash
npx vercel --env NEXT_PUBLIC_ARC_RPC_URL=https://rpc.testnet.arc.network \
           --env NEXT_PUBLIC_PAYROLL_STREAM_ADDRESS=0x65e04fab8abeae2920cd4287cf420470b54af22f \
           --env NEXT_PUBLIC_USDC_ADDRESS=0x3600000000000000000000000000000000000000
```

---

## Demo Flow

### Employer

1. Navigate to `/dashboard/employer`
2. Click **Create Wallet** — a new EVM wallet is generated and saved locally
3. Fund wallet with testnet USDC from [Circle Faucet](https://faucet.circle.com)
4. Enter worker address, monthly amount (USDC), and duration
5. Select a remittance corridor to see AED equivalent and fee savings
6. Click **Create Stream** — approve USDC, then confirm the transaction
7. View active streams, analytics, and transaction history

### Worker

1. Navigate to `/dashboard/worker`
2. Click **Create Wallet** — generate a wallet to receive wages
3. Share your wallet address with your employer
4. Once a stream is created, see it listed with a live balance counter
5. Click **Withdraw** to pull earned USDC to your wallet
6. View transaction history and settlement receipts

---

## Remittance Corridors

WageStream supports 6 UAE remittance corridors with real-time FX conversion:

| Corridor | Currency | FX Rate (per USD) | Traditional Fee | WageStream Fee |
|---|---|---|---|---|
| 🇮🇳 India | INR | 83.50 | 3.2% | ~$0.006 |
| 🇵🇭 Philippines | PHP | 56.20 | 4.1% | ~$0.006 |
| 🇵🇰 Pakistan | PKR | 278.50 | 5.8% | ~$0.006 |
| 🇧🇩 Bangladesh | BDT | 110.30 | 6.2% | ~$0.006 |
| 🇪🇬 Egypt | EGP | 48.90 | 7.1% | ~$0.006 |
| 🇱🇰 Sri Lanka | LKR | 305.40 | 5.5% | ~$0.006 |

AED/USD peg: **3.6725** (hardcoded for demo consistency)

---

## Technical Notes

### Why Local EIP-1559 Signing?

Arc Testnet requires EIP-1559 transaction parameters (`maxFeePerGas`, `maxPriorityFeePerGas`). Browser wallets like MetaMask and Rabby send legacy transactions (`type: 0x0`) that get stuck in pending state on Arc. WageStream uses **viem's local EIP-1559 signing** to construct and sign transactions client-side, then broadcasts via `eth_sendRawTransaction`.

### On-Chain Event Indexing

Arc's RPC has a block range limit for `eth_getLogs`. WageStream paginates queries in **10,000-block chunks** to reliably index all events from contract deployment to present.

### Wallet Persistence

Wallets are generated using `viem`'s `generatePrivateKey` and persisted in `localStorage` as encrypted JSON. No browser extension or external service is required. Wallets survive page refreshes and browser restarts.

---

## Circle Product Feedback

### Why WageStream Chose Circle Tools

- **Arc** was selected for its sub-second deterministic finality — wage streaming requires every second to settle instantly, which no other L1 provides. Gas in USDC eliminates the need for workers to hold volatile ETH.
- **USDC** is the settlement currency because it's regulated, dollar-pegged, and already the dominant stablecoin in GCC remittance corridors.
- **Circle Wallets** enables embedded wallet creation for workers who don't have a wallet — critical for reaching the 8.8M expat workers in GCC.

### What Worked Well

- Arc's EVM compatibility meant deploying `PayrollStream.sol` with standard Hardhat tooling
- Sub-second finality was genuinely transformative for the streaming UX — balances update every second
- USDC as gas token simplifies the developer experience — no dual-token accounting

### What Could Improve

- **Browser wallet EIP-1559 support**: MetaMask/Rabby don't support EIP-1559 gas params for Arc Testnet, forcing local signing. Native wallet support would dramatically improve UX.
- **Testnet faucet documentation**: More comprehensive guidance for Arc-specific USDC flows would help developers onboard faster.
- **Streaming primitives**: Time-based payment primitives as first-class Arc protocol features would reduce contract complexity and enable richer payroll products.

---

## Testnet Resources

| Resource | URL |
|---|---|
| Arc Testnet RPC | `https://rpc.testnet.arc.network` |
| Chain ID | `5042002` |
| ArcScan Explorer | https://testnet.arcscan.app |
| Circle Faucet | https://faucet.circle.com |
| PayrollStream Contract | `0x65e04fab8abeae2920cd4287cf420470b54af22f` |
| USDC Contract | `0x3600000000000000000000000000000000000000` |

---

## License

MIT — Built for the Ignyte Stablecoin Commerce Stack Challenge
