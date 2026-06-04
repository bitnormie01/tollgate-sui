import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { writeDeployment } from './deployment';

export interface PublishedPackage {
  packageId: string;
  treasuryCapId: string;
  musdCoinType: string;
}

interface ObjectChange {
  type: string;
  packageId?: string;
  objectId?: string;
  objectType?: string;
}

export function parsePublishOutput(raw: string): PublishedPackage {
  const parsed = JSON.parse(raw) as { objectChanges?: ObjectChange[] };
  const changes = parsed.objectChanges ?? [];
  const published = changes.find((c) => c.type === 'published');
  if (!published?.packageId) throw new Error('no published package found in publish output');
  const packageId = published.packageId;
  const cap = changes.find(
    (c) => c.type === 'created' && (c.objectType ?? '').includes('TreasuryCap') && (c.objectType ?? '').includes('MOCK_USD'),
  );
  if (!cap?.objectId) throw new Error('no TreasuryCap<MOCK_USD> created in publish output');
  return { packageId, treasuryCapId: cap.objectId, musdCoinType: `${packageId}::mock_usd::MOCK_USD` };
}

export function main(): void {
  const raw = readFileSync('publish.json', 'utf8');
  const info = parsePublishOutput(raw);
  writeDeployment(info); // base file; `register` fills resources + ownerCaps
  console.log('Wrote deployment.json:');
  console.log(JSON.stringify(info, null, 2));
  console.log('\nNext: set TOLLGATE_PACKAGE_ID + MUSD_COIN_TYPE in .env, then run register.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
