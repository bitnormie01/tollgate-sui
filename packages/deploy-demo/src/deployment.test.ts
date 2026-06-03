import { describe, it, expect } from 'vitest';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { writeDeployment, readDeployment, type DeploymentInfo } from './deployment';

const sample: DeploymentInfo = {
  packageId: '0xpkg',
  treasuryCapId: '0xcap',
  musdCoinType: '0xpkg::mock_usd::MOCK_USD',
  resources: {
    cryptoPrice: { resourceId: '0x1', coinType: '0xpkg::mock_usd::MOCK_USD', price: '1000', recipient: '0xo' },
    fxRate: { resourceId: '0x2', coinType: '0xpkg::mock_usd::MOCK_USD', price: '1500', recipient: '0xo' },
    newsHeadlines: { resourceId: '0x3', coinType: '0xpkg::mock_usd::MOCK_USD', price: '2000', recipient: '0xo' },
  },
  ownerCaps: { cryptoPrice: '0xcapA', fxRate: '0xcapB', newsHeadlines: '0xcapC' },
};

describe('deployment I/O', () => {
  it('round-trips through a file', () => {
    const file = join(tmpdir(), `tollgate-deploy-${Date.now()}.json`);
    try {
      writeDeployment(sample, file);
      expect(readDeployment(file)).toEqual(sample);
    } finally {
      rmSync(file, { force: true });
    }
  });
});
