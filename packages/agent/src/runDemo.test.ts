import { describe, it, expect } from 'vitest';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { explorerTxUrl, keypairFromEnv } from './runDemo';

describe('runDemo helpers', () => {
  it('builds a Suiscan tx url for the network', () => {
    expect(explorerTxUrl('testnet', '0xabc')).toBe('https://suiscan.xyz/testnet/tx/0xabc');
  });
  it('reconstructs a keypair from a suiprivkey string', () => {
    const kp = Ed25519Keypair.generate();
    const pk = kp.getSecretKey(); // ephemeral, generated in-test — not a real secret
    expect(keypairFromEnv(pk).toSuiAddress()).toBe(kp.toSuiAddress());
  });
});
