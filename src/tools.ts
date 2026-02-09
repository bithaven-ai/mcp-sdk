// @bithaven/mcp-sdk - tools.ts
// Tool definitions compatible with Anthropic Claude tool_use format
// and easily adaptable to LangChain, OpenAI, and other frameworks.

/**
 * Anthropic Claude tool_use definitions for Bithaven MCP tools.
 * Pass these directly to the `tools` parameter in a Claude API call.
 *
 * @example
 * ```ts
 * import { bithavenTools } from '@bithaven/mcp-sdk';
 *
 * const response = await anthropic.messages.create({
 *   model: 'claude-sonnet-4-5-20250929',
 *   tools: bithavenTools,
 *   messages: [{ role: 'user', content: 'Check my wallet balance' }],
 * });
 * ```
 */
export const bithavenTools = [
  {
    name: "bithaven_check_balance",
    description:
      "Check the current USDC balance of your Bithaven agent wallet. " +
      "Returns the available balance and remaining daily/total spend caps. " +
      "Use this before making payments to verify you have sufficient funds.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [] as string[],
    },
  },
  {
    name: "bithaven_send_payment",
    description:
      "Send a USDC payment to a specified Ethereum address. " +
      "The payment is automatically evaluated against all active policies (spend caps, address whitelists). " +
      "If the payment passes all policies, it is executed on-chain immediately. " +
      "If it violates a policy, the transaction is rejected with details about which policy was violated.",
    input_schema: {
      type: "object" as const,
      properties: {
        toAddress: {
          type: "string",
          description: "Destination Ethereum address (0x-prefixed, 40 hex characters)",
        },
        amount: {
          type: "string",
          description: "USDC amount to send (e.g., '10.50')",
        },
        memo: {
          type: "string",
          description: "Optional memo describing the purpose of the payment",
        },
      },
      required: ["toAddress", "amount"],
    },
  },
  {
    name: "bithaven_get_tx_history",
    description:
      "Retrieve the transaction history for your agent wallet. " +
      "Returns paginated list of all transactions (completed, rejected, pending, failed) " +
      "with amounts, destinations, statuses, and on-chain transaction hashes.",
    input_schema: {
      type: "object" as const,
      properties: {
        page: {
          type: "number",
          description: "Page number (default: 1)",
        },
        limit: {
          type: "number",
          description: "Results per page (default: 20, max: 100)",
        },
      },
      required: [] as string[],
    },
  },
  {
    name: "bithaven_request_approval",
    description:
      "Request human approval for a transaction that you want to make but may be outside normal parameters. " +
      "Use this for large or unusual payments where you want explicit human sign-off. " +
      "The transaction is queued and the wallet owner is notified. " +
      "They can approve or reject it from their dashboard.",
    input_schema: {
      type: "object" as const,
      properties: {
        toAddress: {
          type: "string",
          description: "Destination Ethereum address",
        },
        amount: {
          type: "string",
          description: "USDC amount",
        },
        memo: {
          type: "string",
          description: "Optional memo for the transaction",
        },
        reason: {
          type: "string",
          description: "Explain why you're requesting manual approval",
        },
      },
      required: ["toAddress", "amount"],
    },
  },
];

/**
 * Map from tool name back to the MCP endpoint name.
 * Useful when processing Claude tool_use responses.
 */
export const toolNameMap: Record<string, string> = {
  bithaven_check_balance: "check_balance",
  bithaven_send_payment: "send_payment",
  bithaven_get_tx_history: "get_tx_history",
  bithaven_request_approval: "request_approval",
};
