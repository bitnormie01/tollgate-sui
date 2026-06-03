import { readFileSync } from 'node:fs';
import { loadConfig } from '@tollgate/shared/config';
import { getSuiClient } from '@tollgate/shared/client';
import type { ResourceConfig } from '@tollgate/shared/types';
import { createPaidServer } from './paidServer';

interface Deployment {
  resources: { cryptoPrice: ResourceConfig; fxRate: ResourceConfig; newsHeadlines: ResourceConfig };
}

const cfg = loadConfig();
const deployment = JSON.parse(readFileSync('deployment.json', 'utf8')) as Deployment;
const app = createPaidServer({
  suiClient: getSuiClient({ rpcUrl: cfg.rpcUrl }),
  packageId: cfg.packageId,
  resources: deployment.resources,
});
const port = Number(process.env.PORT ?? 8402);
app.listen(port, () => { console.log(`Tollgate paid server listening on :${port}`); });
