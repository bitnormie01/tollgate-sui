import { describe, it, expect, vi } from 'vitest';
import type OpenAI from 'openai';
import { runAgent } from './agentLoop';

describe('runAgent', () => {
  it('executes a tool call then returns the final report', async () => {
    const create = vi.fn()
      .mockResolvedValueOnce({ choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 't1', type: 'function', function: { name: 'get_crypto_price', arguments: '{}' } }] } }] })
      .mockResolvedValueOnce({ choices: [{ message: { role: 'assistant', content: 'Report: SUI looks healthy.' } }] });
    const llm = { chat: { completions: { create } } } as unknown as OpenAI;
    const getPrice = vi.fn().mockResolvedValue('{"priceUsd":3}');

    const result = await runAgent({ llm, model: 'm', task: 'compile a report', tools: [], handlers: { get_crypto_price: getPrice } });

    expect(result.toolCalls).toBe(1);
    expect(result.report).toContain('Report');
    expect(getPrice).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('returns immediately when the model emits no tool calls', async () => {
    const create = vi.fn().mockResolvedValueOnce({ choices: [{ message: { role: 'assistant', content: 'Done.' } }] });
    const llm = { chat: { completions: { create } } } as unknown as OpenAI;
    const result = await runAgent({ llm, model: 'm', task: 't', tools: [], handlers: {} });
    expect(result).toEqual({ report: 'Done.', toolCalls: 0 });
  });
});
