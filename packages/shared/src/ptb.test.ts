import { describe, it, expect, vi } from 'vitest';
import type { SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';
import { buildRegisterTx, buildPayTx, buildWithdrawTx } from './ptb';

const PKG = '0xpkg';
const COIN = '0xpkg::mock_usd::MOCK_USD';

describe('ptb builders', () => {
  it('buildRegisterTx targets register_resource with the coin type', () => {
    const tx = buildRegisterTx({ packageId: PKG, coinType: COIN, price: '1000' });
    expect(tx).toBeInstanceOf(Transaction);
    expect(JSON.stringify(tx.getData())).toContain('register_resource');
  });

  it('buildWithdrawTx targets withdraw', () => {
    const tx = buildWithdrawTx({ packageId: PKG, coinType: COIN, resourceObjectId: '0xr', ownerCapId: '0xcap', amount: '500' });
    expect(JSON.stringify(tx.getData())).toContain('withdraw');
  });

  it('buildPayTx selects a coin and targets pay', async () => {
    const client = { getCoins: vi.fn().mockResolvedValue({ data: [{ coinObjectId: '0xc1', balance: '5000' }] }) } as unknown as SuiClient;
    const tx = await buildPayTx(client, { packageId: PKG, coinType: COIN, resourceObjectId: '0xr', owner: '0xowner', amount: '1000', nonceHex: 'a1b2' });
    const data = JSON.stringify(tx.getData());
    expect(data).toContain('pay');
    expect(data).toContain('SplitCoins');
  });
});
