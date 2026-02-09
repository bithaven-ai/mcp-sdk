// examples/langchain-agent.ts
// Example: LangChain agent with Bithaven payment tools.
// Demonstrates how to wrap the BithavenClient as LangChain-compatible tools.
//
// Prerequisites:
//   npm install @bithaven/mcp-sdk langchain @langchain/openai
//
// Usage:
//   BITHAVEN_API_KEY=bh_live_... OPENAI_API_KEY=sk-... npx tsx langchain-agent.ts

import { BithavenClient, PolicyDeniedError } from "@bithaven/mcp-sdk";
import { DynamicTool } from "langchain/tools";
import { initializeAgentExecutorWithOptions } from "langchain/agents";
import { ChatOpenAI } from "@langchain/openai";

// ─── Setup ───
const bithaven = new BithavenClient({
  apiKey: process.env.BITHAVEN_API_KEY!,
  baseUrl: process.env.BITHAVEN_URL || "https://api.bithaven.io",
});

// ─── Wrap Bithaven tools for LangChain ───
const tools = [
  new DynamicTool({
    name: "bithaven_check_balance",
    description:
      "Check the USDC balance and remaining spend caps for the agent wallet.",
    func: async () => {
      const result = await bithaven.checkBalance();
      return JSON.stringify(result);
    },
  }),

  new DynamicTool({
    name: "bithaven_send_payment",
    description:
      "Send USDC payment. Input: JSON with toAddress (string), amount (string), optional memo (string).",
    func: async (input: string) => {
      try {
        const params = JSON.parse(input);
        const result = await bithaven.sendPayment(params);
        return JSON.stringify(result);
      } catch (err) {
        if (err instanceof PolicyDeniedError) {
          return JSON.stringify({
            error: "Payment denied by policy",
            violations: err.violations,
          });
        }
        return JSON.stringify({ error: String(err) });
      }
    },
  }),

  new DynamicTool({
    name: "bithaven_get_tx_history",
    description: "Get transaction history. Optional input: JSON with page and limit.",
    func: async (input: string) => {
      const params = input ? JSON.parse(input) : {};
      const result = await bithaven.getTxHistory(params);
      return JSON.stringify(result);
    },
  }),

  new DynamicTool({
    name: "bithaven_request_approval",
    description:
      "Request human approval for a payment. Input: JSON with toAddress, amount, optional memo and reason.",
    func: async (input: string) => {
      const params = JSON.parse(input);
      const result = await bithaven.requestApproval(params);
      return JSON.stringify(result);
    },
  }),
];

// ─── Create agent ───
async function runAgent(query: string) {
  const model = new ChatOpenAI({ modelName: "gpt-4o", temperature: 0 });

  const executor = await initializeAgentExecutorWithOptions(tools, model, {
    agentType: "openai-functions",
    verbose: true,
  });

  const result = await executor.invoke({ input: query });
  console.log("\n🤖 Result:", result.output);
}

// ─── Run ───
const prompt =
  process.argv[2] ||
  "Check my balance, then send 5 USDC to 0x742d35Cc6634C0532925a3b844Bc9e7595f2bD68 for API credits.";

runAgent(prompt).catch(console.error);
