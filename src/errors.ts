// @bithaven/mcp-sdk - errors.ts
// Typed error classes for Bithaven MCP operations.

import type { PolicyViolation, McpError } from "./types.js";

export class BithavenError extends Error {
  public code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "BithavenError";
    this.code = code;
  }
}

/**
 * Thrown when a transaction is denied by the policy engine.
 * Contains the specific policy violations that caused the denial.
 */
export class PolicyDeniedError extends BithavenError {
  public violations: PolicyViolation[];

  constructor(message: string, violations: PolicyViolation[] = []) {
    super("POLICY_DENIED", message);
    this.name = "PolicyDeniedError";
    this.violations = violations;
  }
}

/**
 * Thrown when the on-chain transaction execution fails.
 */
export class ExecutionFailedError extends BithavenError {
  public txHash: string | null;

  constructor(message: string, txHash: string | null = null) {
    super("TX_EXECUTION_FAILED", message);
    this.name = "ExecutionFailedError";
    this.txHash = txHash;
  }
}

/**
 * Thrown when the agent wallet has insufficient USDC balance.
 */
export class InsufficientBalanceError extends BithavenError {
  constructor(message: string = "Insufficient balance") {
    super("INSUFFICIENT_BALANCE", message);
    this.name = "InsufficientBalanceError";
  }
}

/**
 * Thrown when the API key is invalid or revoked.
 */
export class AuthenticationError extends BithavenError {
  constructor(message: string = "Invalid or revoked API key") {
    super("AUTH_ERROR", message);
    this.name = "AuthenticationError";
  }
}

/**
 * Thrown when rate limit is exceeded.
 */
export class RateLimitError extends BithavenError {
  public retryAfter: number;

  constructor(message: string = "Rate limit exceeded", retryAfter: number = 60) {
    super("RATE_LIMITED", message);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

/**
 * Convert an MCP error response to the appropriate typed error.
 */
export function toTypedError(error: McpError, status: number): BithavenError {
  switch (error.code) {
    case "POLICY_DENIED":
      return new PolicyDeniedError(error.message, error.violations);
    case "TX_EXECUTION_FAILED":
      return new ExecutionFailedError(error.message);
    case "INSUFFICIENT_BALANCE":
      return new InsufficientBalanceError(error.message);
    case "RATE_LIMITED":
      return new RateLimitError(error.message);
    case "MCP_AUTH_MISSING":
    case "MCP_AUTH_INVALID":
      return new AuthenticationError(error.message);
    default:
      return new BithavenError(error.code, error.message);
  }
}
