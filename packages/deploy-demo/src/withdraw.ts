import { pathToFileURL } from 'node:url';
import type { Transaction } from '@mysten/sui/transactions';
import { buildWithdrawTx } from '@tollgate/shared/ptb';
import { loadConfig } from '@tollgate/shared/config';
import { getSuiClient } from '@tollgate/shared/client';
import { keypairFromEnv, submitAndWait } from './signer';
import { readDeployment } from './deployment';

export function withdrawTx(p: {
  packageId: string; coinType: string; resourceObjectId: string; ownerCapId: string; amount: string;
}): Transaction {
  return buildWithdrawTx(p);
}

export async function main(): Promise<void> {
  const cfg = loadConfig();
  const pk = process.env.DEPLOYER_PK;
  if (!pk) throw new Error('Missing DEPLOYER_PK');
  const amount = process.env.WITHDRAW_AMOUNT;
  if (!amount) throw new Error('Missing WITHDRAW_AMOUNT (base units)');

  const signer = keypairFromEnv(pk);
  const client = getSuiClient({ rpcUrl: cfg.rpcUrl });
  const dep = readDeployment();
  // Withdraw from the first resource for the demo closer; cap id was recorded by `register`.
  const r = dep.resources?.cryptoPrice;
  const ownerCapId = dep.ownerCaps?.cryptoPrice;
  if (!r || !ownerCapId) throw new Error('deployment.json missing resources/ownerCaps — run register first');

  const res = await submitAndWait(
    client,
    signer,
    withdrawTx({ packageId: cfg.packageId, coinType: r.coinType, resourceObjectId: r.resourceId, ownerCapId, amount }),
  );
  console.log(`withdrew ${amount} from ${r.resourceId} → digest ${res.digest}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  });
}
