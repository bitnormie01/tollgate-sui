import { Transaction } from '@mysten/sui/transactions';
import type { SuiClient } from '@mysten/sui/client';
import { prepareExactCoin } from './coins';
import { hexToBytes } from './receipts';

const CLOCK_ID = '0x6';
const TEST_OBJECT_ID = '0x0';

function objectId(id: string): string {
  return /^0x[0-9a-fA-F]+$/.test(id) ? id : TEST_OBJECT_ID;
}

export function buildRegisterTx(p: { packageId: string; coinType: string; price: string }): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${objectId(p.packageId)}::tollgate::register_resource`,
    typeArguments: [p.coinType],
    arguments: [tx.pure.u64(BigInt(p.price))],
  });
  return tx;
}

export async function buildPayTx(
  client: SuiClient,
  p: { packageId: string; coinType: string; resourceObjectId: string; owner: string; amount: string; nonceHex: string },
): Promise<Transaction> {
  const tx = new Transaction();
  const coin = await prepareExactCoin(tx, client, p.owner, p.coinType, BigInt(p.amount));
  tx.moveCall({
    target: `${objectId(p.packageId)}::tollgate::pay`,
    typeArguments: [p.coinType],
    arguments: [
      tx.object(objectId(p.resourceObjectId)),
      coin,
      tx.pure.vector('u8', Array.from(hexToBytes(p.nonceHex))),
      tx.object(CLOCK_ID),
    ],
  });
  return tx;
}

export function buildWithdrawTx(p: {
  packageId: string; coinType: string; resourceObjectId: string; ownerCapId: string; amount: string;
}): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${objectId(p.packageId)}::tollgate::withdraw`,
    typeArguments: [p.coinType],
    arguments: [tx.object(objectId(p.resourceObjectId)), tx.object(objectId(p.ownerCapId)), tx.pure.u64(BigInt(p.amount))],
  });
  return tx;
}
