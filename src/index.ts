// @bithaven/mcp-sdk
// The open-source client SDK for Bithaven agent finance.
// Agents use this to check balances, send payments, query history, and request approvals.

export { BithavenClient } from "./client.js";
export { bithavenTools, toolNameMap } from "./tools.js";
export {
  BithavenError,
  PolicyDeniedError,
  ExecutionFailedError,
  InsufficientBalanceError,
  AuthenticationError,
  RateLimitError,
} from "./errors.js";
export type {
  BithavenConfig,
  McpResponse,
  McpError,
  PolicyViolation,
  BalanceResult,
  SendPaymentInput,
  SendPaymentResult,
  TxHistoryInput,
  TxHistoryResult,
  TxRecord,
  RequestApprovalInput,
  RequestApprovalResult,
} from "./types.js";
