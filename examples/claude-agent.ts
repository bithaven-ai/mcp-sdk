// examples/claude-agent.ts
// Example: Claude agent with Bithaven payment tools.
// This agent can check its balance, send USDC payments, and request human approval.
//
// Prerequisites:
//   npm install @bithaven/mcp-sdk @anthropic-ai/sdk
//
// Usage:
//   BITHAVEN_API_KEY=bh_live_... ANTHROPIC_API_KEY=sk-... npx tsx claude-agent.ts

import Anthropic from "@anthropic-ai/sdk";
import { BithavenClient, bithavenTools, toolNameMap, PolicyDeniedError } from "@bithaven/mcp-sdk";

// ─── Setup ───
const bithaven = new BithavenClient({
  apiKey: process.env.BITHAVEN_API_KEY!,
  baseUrl: process.env.BITHAVEN_URL || "https://api.bithaven.io",
});

const anthropic = new Anthropic();

// ─── Tool execution handler ───
async function executeTool(toolName: string, input: any): Promise<string> {
  const mcpTool = toolNameMap[toolName];

  switch (mcpTool) {
    case "check_balance": {
      const result = await bithaven.checkBalance();
      return JSON.stringify(result);
    }
    case "send_payment": {
      try {
        const result = await bithaven.sendPayment({
          toAddress: input.toAddress,
          amount: input.amount,
          memo: input.memo,
        });
        return JSON.stringify(result);
      } catch (err) {
        if (err instanceof PolicyDeniedError) {
          return JSON.stringify({
            error: "Payment denied by policy",
            violations: err.violations,
            suggestion: "Use bithaven_request_approval to ask the wallet owner for permission.",
          });
        }
        throw err;
      }
    }
    case "get_tx_history": {
      const result = await bithaven.getTxHistory({
        page: input.page,
        limit: input.limit,
      });
      return JSON.stringify(result);
    }
    case "request_approval": {
      const result = await bithaven.requestApproval({
        toAddress: input.toAddress,
        amount: input.amount,
        memo: input.memo,
        reason: input.reason,
      });
      return JSON.stringify(result);
    }
    default:
      return JSON.stringify({ error: `Unknown tool: ${toolName}` });
  }
}

// ─── Agent loop ───
async function runAgent(userMessage: string) {
  console.log(`\n🤖 User: ${userMessage}\n`);

  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  // Agent loop: keep running until Claude stops calling tools
  while (true) {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 1024,
      system:
        "You are an AI agent with access to a Bithaven USDC wallet. " +
        "You can check your balance, send payments, view transaction history, and request human approval for large transactions. " +
        "Always check your balance before sending payments. " +
        "If a payment is denied by policy, explain why and offer to request human approval.",
      tools: bithavenTools as any,
      messages,
    });

    // Collect text and tool use blocks
    const assistantContent = response.content;
    messages.push({ role: "assistant", content: assistantContent });

    // Print any text blocks
    for (const block of assistantContent) {
      if (block.type === "text") {
        console.log(`🤖 Agent: ${block.text}`);
      }
    }

    // If no tool use, we're done
    const toolUses = assistantContent.filter((b) => b.type === "tool_use");
    if (toolUses.length === 0) break;

    // Execute tools and provide results
    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const toolUse of toolUses) {
      if (toolUse.type !== "tool_use") continue;
      console.log(`   🔧 Calling ${toolUse.name}(${JSON.stringify(toolUse.input)})`);

      const result = await executeTool(toolUse.name, toolUse.input);
      console.log(`   ✅ Result: ${result.slice(0, 200)}${result.length > 200 ? "..." : ""}`);

      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: result,
      });
    }

    messages.push({ role: "user", content: toolResults });
  }
}

// ─── Run ───
const prompt = process.argv[2] || "Check my wallet balance and show my recent transactions.";
runAgent(prompt).catch(console.error);
