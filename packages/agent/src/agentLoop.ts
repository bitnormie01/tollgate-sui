import type OpenAI from 'openai';
import type { ToolHandler } from './tools';

export interface AgentResult {
  report: string;
  toolCalls: number;
}

export interface RunAgentParams {
  llm: OpenAI;
  model: string;
  task: string;
  tools: OpenAI.Chat.Completions.ChatCompletionTool[];
  handlers: Record<string, ToolHandler>;
  maxSteps?: number;
}

function safeParse(s: string): Record<string, unknown> {
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function runAgent(p: RunAgentParams): Promise<AgentResult> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: 'You are a market-research agent. Use the provided paid tools to gather data, then write a concise report.' },
    { role: 'user', content: p.task },
  ];
  const maxSteps = p.maxSteps ?? 8;
  let toolCalls = 0;

  for (let step = 0; step < maxSteps; step++) {
    const resp = await p.llm.chat.completions.create({ model: p.model, messages, tools: p.tools });
    const choice = resp.choices[0];
    if (!choice) throw new Error('LLM returned no choices');
    const msg = choice.message;

    const calls = msg.tool_calls ?? [];
    if (calls.length === 0) {
      return { report: msg.content ?? '', toolCalls };
    }

    messages.push({ role: 'assistant', content: msg.content ?? '', tool_calls: msg.tool_calls });
    for (const tc of calls) {
      if (tc.type !== 'function') continue;
      const handler = p.handlers[tc.function.name];
      const content = handler ? await handler(safeParse(tc.function.arguments)) : `error: unknown tool ${tc.function.name}`;
      toolCalls++;
      messages.push({ role: 'tool', tool_call_id: tc.id, content });
    }
  }
  return { report: '', toolCalls };
}
