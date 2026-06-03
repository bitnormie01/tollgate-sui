import type { SuiClient } from '@mysten/sui/client';
import type { Transaction, TransactionObjectArgument } from '@mysten/sui/transactions';

/**
 * Within `tx`, merge all `coinType` coins owned by `owner` and split off exactly `amount`.
 * Returns the split coin argument to pass into a moveCall.
 */
export async function prepareExactCoin(
  tx: Transaction,
  client: SuiClient,
  owner: string,
  coinType: string,
  amount: bigint,
): Promise<TransactionObjectArgument> {
  const { data } = await client.getCoins({ owner, coinType });
  if (data.length === 0) throw new Error(`no ${coinType} coins owned by ${owner}`);
  const total = data.reduce((sum, c) => sum + BigInt(c.balance), 0n);
  if (total < amount) throw new Error(`insufficient ${coinType}: have ${total}, need ${amount}`);

  const primary = data[0];
  if (!primary) throw new Error(`no ${coinType} coins owned by ${owner}`);
  const primaryRef = tx.object(primary.coinObjectId);
  const rest = data.slice(1);
  if (rest.length > 0) {
    tx.mergeCoins(primaryRef, rest.map((c) => tx.object(c.coinObjectId)));
  }
  const split = tx.splitCoins(primaryRef, [tx.pure.u64(amount)]);
  const exact = split[0];
  if (!exact) throw new Error('split produced no coin');
  return exact;
}
