import { describe, it, expect, vi } from 'vitest';
import type { SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';
import { prepareExactCoin } from './coins';

function clientWith(coins: { coinObjectId: string; balance: string }[]): SuiClient {
  return { getCoins: vi.fn().mockResolvedValue({ data: coins }) } as unknown as SuiClient;
}

describe('prepareExactCoin', () => {
  it('returns a coin argument and records split/merge commands', async () => {
    const tx = new Transaction();
    const client = clientWith([{ coinObjectId: '0xc1', balance: '700' }, { coinObjectId: '0xc2', balance: '700' }]);
    const coin = await prepareExactCoin(tx, client, '0xowner', '0xp::mock_usd::MOCK_USD', 1000n);
    expect(coin).toBeDefined();
    const data = JSON.stringify(tx.getData());
    expect(data).toContain('MergeCoins');
    expect(data).toContain('SplitCoins');
  });
  it('throws when no coins', async () => {
    const tx = new Transaction();
    await expect(prepareExactCoin(tx, clientWith([]), '0xo', '0xc', 1n)).rejects.toThrow(/no .* coins/);
  });
  it('throws when insufficient balance', async () => {
    const tx = new Transaction();
    const client = clientWith([{ coinObjectId: '0xc1', balance: '100' }]);
    await expect(prepareExactCoin(tx, client, '0xo', '0xc', 1000n)).rejects.toThrow(/insufficient/);
  });
});
