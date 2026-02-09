// @bithaven/mcp-sdk - client.ts
// Main client class for interacting with the Bithaven MCP server.
// Provides typed methods for all four MCP tools.

import type {
  BithavenConfig,
  McpResponse,
  BalanceResult,
  SendPaymentInput,
  SendPaymentResult,
  TxHistoryInput,
  TxHistoryResult,
  RequestApprovalInput,
  RequestApprovalResult,
} from "./types.js";
import {
  toTypedError,
  AuthenticationError,
  PolicyDeniedError,
  RateLimitError,
  BithavenError,
} from "./errors.js";

const DEFAULT_BASE_URL = "https://api.bithaven.io";

export class BithavenClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: BithavenConfig) {
    if (!config.apiKey) {
      throw new Error("API key is required. Get one from your Bithaven dashboard.");
    }
    if (!config.apiKey.startsWith("bh_live_")) {
      throw new Error('Invalid API key format. Keys start with "bh_live_".');
    }
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
  }

  // ─── Tools ───

  /**
   * Check the agent wallet's current USDC balance and remaining spend caps.
   */
  async checkBalance(): Promise<BalanceResult> {
    const res = await this.callTool<BalanceResult>("check_balance", {});
    return res;
  }

  /**
   * Send a USDC payment to a specified address.
   * The payment is evaluated against all active policies before execution.
   *
   * @throws {PolicyDeniedError} if the transaction violates any policy
   * @throws {ExecutionFailedError} if the on-chain transfer fails
   * @throws {InsufficientBalanceError} if the wallet lacks funds
   */
  async sendPayment(input: SendPaymentInput): Promise<SendPaymentResult> {
    const res = await this.callTool<SendPaymentResult>("send_payment", input);
    return res;
  }

  /**
   * Get paginated transaction history for the agent wallet.
   */
  async getTxHistory(input?: TxHistoryInput): Promise<TxHistoryResult> {
    const res = await this.callTool<TxHistoryResult>("get_tx_history", input || {});
    return res;
  }

  /**
   * Request human approval for a transaction.
   * The transaction is queued for the wallet owner to approve or reject.
   */
  async requestApproval(input: RequestApprovalInput): Promise<RequestApprovalResult> {
    const res = await this.callTool<RequestApprovalResult>("request_approval", input);
    return res;
  }

  /**
   * List available tools and their parameters.
   */
  async listTools(): Promise<any> {
    const res = await fetch(`${this.baseUrl}/mcp/v1/tools`, {
      method: "GET",
      headers: this.headers(),
    });
    const json = await res.json();
    return json;
  }

  // ─── Internal ───

  private headers(): Record<string, string> {
    return {
      "Authorization": `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "@bithaven/mcp-sdk/1.0.0",
    };
  }

  private async callTool<T>(toolName: string, params: object): Promise<T> {
    const url = `${this.baseUrl}/mcp/v1/tools/${toolName}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ params }),
      });
    } catch (err: any) {
      throw new BithavenError("NETWORK_ERROR", `Failed to connect to Bithaven: ${err.message}`);
    }

    // Handle HTTP-level errors
    if (res.status === 401) {
      throw new AuthenticationError();
    }

    if (res.status === 429) {
      const retryAfter = parseInt(res.headers.get("Retry-After") || "60");
      throw new RateLimitError(`Rate limit exceeded for ${toolName}`, retryAfter);
    }

    const json = (await res.json()) as McpResponse<T>;

    // Tool returned a structured error (e.g., policy denial)
    if (!json.success && json.error) {
      throw toTypedError(json.error, res.status);
    }

    if (!json.data) {
      throw new BithavenError("EMPTY_RESPONSE", `No data returned from ${toolName}`);
    }

    return json.data;
  }
}
