import { describe, it, expect } from 'vitest';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import { keypairFromEnv } from './signer';
import { registerTx, parseRegisterOutput } from './register';

describe('signer', () => {
  it('reconstructs a keypair from a suiprivkey string', () => {
    const kp = Ed25519Keypair.generate();
    const pk = kp.getSecretKey(); // ephemeral, generated in-test
    expect(keypairFromEnv(pk).toSuiAddress()).toBe(kp.toSuiAddress());
  });
});

describe('register', () => {
  it('builds a register_resource tx', () => {
    const tx = registerTx('0xpkg', '0xpkg::mock_usd::MOCK_USD', '1000');
    expect(tx).toBeInstanceOf(Transaction);
    expect(JSON.stringify(tx.getData())).toContain('register_resource');
  });
  it('parses the resource id and owner cap id from objectChanges', () => {
    const raw = JSON.stringify({
      objectChanges: [
        { type: 'created', objectType: '0xpkg::tollgate::MeteredResource<0xpkg::mock_usd::MOCK_USD>', objectId: '0xRES' },
        { type: 'created', objectType: '0xpkg::tollgate::OwnerCap', objectId: '0xCAP' },
      ],
    });
    expect(parseRegisterOutput(raw)).toEqual({ resourceId: '0xRES', ownerCapId: '0xCAP' });
  });
});
