import { describe, it, expect } from 'vitest';
import { loadConfig } from './config';

const base = {
  SUI_NETWORK: 'testnet',
  SUI_RPC_URL: 'https://fullnode.testnet.sui.io:443',
  TOLLGATE_PACKAGE_ID: '0xpkg',
  MUSD_COIN_TYPE: '0xpkg::mock_usd::MOCK_USD',
} as NodeJS.ProcessEnv;

describe('loadConfig', () => {
  it('loads a valid config', () => {
    const cfg = loadConfig(base);
    expect(cfg.network).toBe('testnet');
    expect(cfg.packageId).toBe('0xpkg');
    expect(cfg.musdCoinType).toContain('MOCK_USD');
  });
  it('throws naming the missing var', () => {
    const { TOLLGATE_PACKAGE_ID, ...rest } = base;
    expect(() => loadConfig(rest as NodeJS.ProcessEnv)).toThrow(/TOLLGATE_PACKAGE_ID/);
  });
});
