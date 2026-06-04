import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { decodeSuiPrivateKey } from '@mysten/sui/cryptography';
import type { SuiTransactionBlockResponse } from '@mysten/sui/jsonRpc';
import type { SuiClient } from '@tollgate/shared/client';
import type { Transaction } from '@mysten/sui/transactions';

export function keypairFromEnv(pk: string): Ed25519Keypair {
  const { secretKey } = decodeSuiPrivateKey(pk);
  return Ed25519Keypair.fromSecretKey(secretKey);
}

export async function submitAndWait(
  client: SuiClient,
  signer: Ed25519Keypair,
  tx: Transaction,
): Promise<SuiTransactionBlockResponse> {
  const res = await client.signAndExecuteTransaction({
    signer,
    transaction: tx,
    options: { showObjectChanges: true, showEffects: true },
  });
  await client.waitForTransaction({ digest: res.digest });
  return res;
}
