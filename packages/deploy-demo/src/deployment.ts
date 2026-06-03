import { readFileSync, writeFileSync } from 'node:fs';
import type { ResourceConfig } from '@tollgate/shared/types';

export const DEPLOYMENT_FILE = 'deployment.json';

export interface ResourceTriple<T> {
  cryptoPrice: T;
  fxRate: T;
  newsHeadlines: T;
}

export interface DeploymentInfo {
  packageId: string;
  treasuryCapId: string;
  musdCoinType: string;
  // Filled by `register` after publish; optional so `publish` can write the base file first.
  resources?: ResourceTriple<ResourceConfig>;
  ownerCaps?: ResourceTriple<string>;
}

export function writeDeployment(info: DeploymentInfo, file: string = DEPLOYMENT_FILE): void {
  writeFileSync(file, `${JSON.stringify(info, null, 2)}\n`);
}

export function readDeployment(file: string = DEPLOYMENT_FILE): DeploymentInfo {
  return JSON.parse(readFileSync(file, 'utf8')) as DeploymentInfo;
}
