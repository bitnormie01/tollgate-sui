import { describe, it, expect } from 'vitest';
import { SuiJsonRpcClient } from '@mysten/sui/jsonRpc';
import { defaultRpcUrl, getSuiClient } from './client';

describe('client', () => {
  it('builds a testnet fullnode url', () => {
    expect(defaultRpcUrl('testnet')).toContain('testnet');
  });
  it('returns a SuiClient instance', () => {
    const client = getSuiClient({ rpcUrl: defaultRpcUrl('testnet') });
    expect(client).toBeInstanceOf(SuiJsonRpcClient);
  });
});
