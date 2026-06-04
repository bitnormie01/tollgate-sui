import { pathToFileURL } from 'node:url';
import type { Transaction } from '@mysten/sui/transactions';
import { buildRegisterTx } from '@tollgate/shared/ptb';
import type { ResourceConfig } from '@tollgate/shared/types';
import { loadConfig } from '@tollgate/shared/config';
import { getSuiClient } from '@tollgate/shared/client';
import { keypairFromEnv, submitAndWait } from './signer';
import { readDeployment, writeDeployment, type ResourceTriple } from './deployment';

export interface RegisteredResource {
  resourceId: string;
  ownerCapId: string;
}

interface ObjectChange {
  type: string;
  objectType?: string;
  objectId?: string;
}

export function registerTx(packageId: string, musdCoinType: string, price: string): Transaction {
  return buildRegisterTx({ packageId, coinType: musdCoinType, price });
}

export function parseRegisterOutput(raw: string): RegisteredResource {
  const changes = (JSON.parse(raw) as { objectChanges?: ObjectChange[] }).objectChanges ?? [];
  const res = changes.find((c) => (c.objectType ?? '').includes('::tollgate::MeteredResource<'));
  const cap = changes.find((c) => (c.objectType ?? '').includes('::tollgate::OwnerCap'));
  if (!res?.objectId) throw new Error('no MeteredResource created');
  if (!cap?.objectId) throw new Error('no OwnerCap created');
  return { resourceId: res.objectId, ownerCapId: cap.objectId };
}

export async function main(): Promise<void> {
  const cfg = loadConfig();
  const pk = process.env.DEPLOYER_PK;
  if (!pk) throw new Error('Missing DEPLOYER_PK');
  const signer = keypairFromEnv(pk);
  const client = getSuiClient({ rpcUrl: cfg.rpcUrl });
  const owner = signer.toSuiAddress();

  const prices = { cryptoPrice: '1000', fxRate: '1500', newsHeadlines: '2000' } as const;
  const resources = {} as ResourceTriple<ResourceConfig>;
  const ownerCaps = {} as ResourceTriple<string>;
  for (const key of Object.keys(prices) as (keyof typeof prices)[]) {
    const price = prices[key];
    const res = await submitAndWait(client, signer, registerTx(cfg.packageId, cfg.musdCoinType, price));
    const { resourceId, ownerCapId } = parseRegisterOutput(JSON.stringify(res));
    resources[key] = { resourceId, coinType: cfg.musdCoinType, price, recipient: owner };
    ownerCaps[key] = ownerCapId;
    console.log(`registered ${key}: resource ${resourceId}, cap ${ownerCapId} @ ${price}`);
  }

  const existing = readDeployment();
  writeDeployment({ ...existing, resources, ownerCaps });
  console.log('wrote deployment.json resources + ownerCaps');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  });
}
