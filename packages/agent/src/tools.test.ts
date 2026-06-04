import { describe, it, expect, vi } from 'vitest';
import { toolDefs, createToolHandlers } from './tools';

describe('agent tools', () => {
  it('declares three function tools', () => {
    const names = toolDefs.map((t) => t.function.name);
    expect(names).toEqual(['get_crypto_price', 'get_fx_rate', 'get_news_headlines']);
  });

  it('handlers call the tollgate fetch at the right path and return text', async () => {
    const tfetch = vi.fn().mockResolvedValue(new Response('{"priceUsd":3}', { status: 200 }));
    const handlers = createToolHandlers(tfetch, 'http://srv');
    const out = await handlers.get_crypto_price!({});
    expect(out).toBe('{"priceUsd":3}');
    expect(tfetch).toHaveBeenCalledWith('http://srv/tools/crypto-price');
  });
});
