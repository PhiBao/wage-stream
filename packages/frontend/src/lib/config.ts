import { http, createConfig } from "wagmi";
import { type Chain } from "viem";

export const arcTestnet = {
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.testnet.arc.network"] },
  },
  blockExplorers: {
    default: { name: "ArcScan", url: "https://testnet.arcscan.app" },
  },
  contracts: {
    multicall3: {
      address: "0xca11bde05977b3631167028862be2a173976ca11",
      blockCreated: 0,
    },
  },
} as const satisfies Chain;

export const wagmiConfig = createConfig({
  chains: [arcTestnet],
  transports: { [arcTestnet.id]: http() },
});

export const USDC_ADDRESS = "0x3600000000000000000000000000000000000000" as const;
export const PAYROLL_STREAM_ADDRESS = "0x65e04fab8abeae2920cd4287cf420470b54af22f" as const;

export const PAYROLL_STREAM_ABI = [
  { type: "constructor", inputs: [{ name: "_usdc", type: "address", internalType: "address" }], stateMutability: "nonpayable" },
  { type: "function", name: "nextStreamId", inputs: [], outputs: [{ name: "", type: "uint256", internalType: "uint256" }], stateMutability: "view" },
  { type: "function", name: "usdc", inputs: [], outputs: [{ name: "", type: "address", internalType: "address" }], stateMutability: "view" },
  { type: "function", name: "streams", inputs: [{ name: "", type: "uint256", internalType: "uint256" }], outputs: [
    { name: "id", type: "uint256" }, { name: "employer", type: "address" }, { name: "worker", type: "address" },
    { name: "totalDeposit", type: "uint256" }, { name: "startTime", type: "uint256" }, { name: "endTime", type: "uint256" },
    { name: "amountPerSecond", type: "uint256" }, { name: "withdrawn", type: "uint256" }, { name: "active", type: "bool" },
  ], stateMutability: "view" },
  { type: "function", name: "createStream", inputs: [
    { name: "_worker", type: "address" }, { name: "_totalDeposit", type: "uint256" }, { name: "_duration", type: "uint256" },
  ], outputs: [{ name: "", type: "uint256" }], stateMutability: "nonpayable" },
  { type: "function", name: "getAvailable", inputs: [{ name: "_streamId", type: "uint256" }], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "withdraw", inputs: [{ name: "_streamId", type: "uint256" }, { name: "_amount", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "cancelStream", inputs: [{ name: "_streamId", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "getStreamsForEmployer", inputs: [{ name: "_employer", type: "address" }], outputs: [{ name: "", type: "uint256[]" }], stateMutability: "view" },
  { type: "function", name: "getStreamsForWorker", inputs: [{ name: "_worker", type: "address" }], outputs: [{ name: "", type: "uint256[]" }], stateMutability: "view" },
  { type: "function", name: "getStreamStatus", inputs: [{ name: "_streamId", type: "uint256" }], outputs: [
    { name: "totalVested", type: "uint256" }, { name: "available", type: "uint256" }, { name: "withdrawn", type: "uint256" },
    { name: "isActive", type: "bool" }, { name: "remaining", type: "uint256" },
  ], stateMutability: "view" },
  { type: "event", name: "StreamCreated", inputs: [
    { name: "id", type: "uint256", indexed: true }, { name: "employer", type: "address", indexed: true },
    { name: "worker", type: "address", indexed: true }, { name: "totalDeposit", type: "uint256", indexed: false },
    { name: "duration", type: "uint256", indexed: false }, { name: "amountPerSecond", type: "uint256", indexed: false },
  ], anonymous: false },
  { type: "event", name: "Withdrawn", inputs: [
    { name: "id", type: "uint256", indexed: true }, { name: "worker", type: "address", indexed: true },
    { name: "amount", type: "uint256", indexed: false },
  ], anonymous: false },
  { type: "event", name: "StreamCancelled", inputs: [
    { name: "id", type: "uint256", indexed: true }, { name: "refundAmount", type: "uint256", indexed: false },
  ], anonymous: false },
  { type: "error", name: "OnlyEmployer", inputs: [] },
  { type: "error", name: "OnlyWorker", inputs: [] },
  { type: "error", name: "StreamNotActive", inputs: [] },
  { type: "error", name: "InsufficientDeposit", inputs: [] },
  { type: "error", name: "NothingToWithdraw", inputs: [] },
  { type: "error", name: "ZeroAddress", inputs: [] },
] as const;

export const USDC_ABI = [
  { type: "function", name: "approve", inputs: [{ name: "spender", type: "address" }, { name: "value", type: "uint256" }], outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable" },
  { type: "function", name: "balanceOf", inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "allowance", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "decimals", inputs: [], outputs: [{ name: "", type: "uint8" }], stateMutability: "view" },
] as const;
