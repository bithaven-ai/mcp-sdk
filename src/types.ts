// @bithaven/mcp-sdk - types.ts
// Type definitions for MCP tool requests and responses.

export interface BithavenConfig {
  apiKey: string;
  baseUrl?: string; // Defaults to https://api.bithaven.io
}

// ─── API response envelope ───
export interface McpResponse<T = unknown> {
  success: boolean;
  tool: string;
  data?: T;
  error?: McpError;
}

export interface McpError {
  code: string;
  message: string;
  violations?: PolicyViolation[];
}

export interface PolicyViolation {
  policyId: string;
  policyType: string;
  reason: string;
}

// ─── check_balance ───
export interface BalanceResult {
  walletId: string;
  balance: string;
  currency: "USDC";
  dailyCapRemaining: string | null;
  totalCapRemaining: string | null;
}

// ─── send_payment ───
export interface SendPaymentInput {
  toAddress: string;
  amount: string;
  memo?: string;
}

export interface SendPaymentResult {
  txId: string;
  status: "completed" | "rejected" | "failed";
  txHash: string | null;
  amount: string;
  toAddress: string;
  rejectionReason: string | null;
  violations?: PolicyViolation[];
}

// ─── get_tx_history ───
export interface TxHistoryInput {
  page?: number;
  limit?: number;
}

export interface TxHistoryResult {
  transactions: TxRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface TxRecord {
  id: string;
  toAddress: string;
  amount: string;
  memo: string | null;
  status: string;
  txHash: string | null;
  createdAt: string;
}

// ─── request_approval ───
export interface RequestApprovalInput {
  toAddress: string;
  amount: string;
  memo?: string;
  reason?: string;
}

export interface RequestApprovalResult {
  txId: string;
  status: "pending";
  message: string;
}
