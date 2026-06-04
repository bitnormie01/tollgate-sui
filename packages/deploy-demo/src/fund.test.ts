import { describe, it, expect } from 'vitest';
import { Transaction } from '@mysten/sui/transactions';
import { buildMintTx } from './fund';

describe('buildMintTx', () => {
  it('builds a mock_usd::mint call', () => {
    const tx = buildMintTx({ packageId: '0xpkg', treasuryCapId: '0xcap', amount: '1000000', recipient: '0xagent' });
    expect(tx).toBeInstanceOf(Transaction);
    expect(JSON.stringify(tx.getData())).toContain('mint');
  });
});
