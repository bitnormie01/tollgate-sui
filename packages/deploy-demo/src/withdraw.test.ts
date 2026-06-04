import { describe, it, expect } from 'vitest';
import { Transaction } from '@mysten/sui/transactions';
import { withdrawTx } from './withdraw';

describe('withdrawTx', () => {
  it('builds a withdraw call', () => {
    const tx = withdrawTx({ packageId: '0xpkg', coinType: '0xpkg::mock_usd::MOCK_USD', resourceObjectId: '0xr', ownerCapId: '0xcap', amount: '500' });
    expect(tx).toBeInstanceOf(Transaction);
    expect(JSON.stringify(tx.getData())).toContain('withdraw');
  });
});
