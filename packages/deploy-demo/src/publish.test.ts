import { describe, it, expect } from 'vitest';
import { parsePublishOutput } from './publish';

const raw = JSON.stringify({
  objectChanges: [
    { type: 'published', packageId: '0xPKG' },
    { type: 'created', objectType: '0x2::coin::TreasuryCap<0xPKG::mock_usd::MOCK_USD>', objectId: '0xCAP' },
    { type: 'created', objectType: '0x2::coin::CoinMetadata<0xPKG::mock_usd::MOCK_USD>', objectId: '0xMETA' },
  ],
});

describe('parsePublishOutput', () => {
  it('extracts package id, treasury cap, and coin type', () => {
    expect(parsePublishOutput(raw)).toEqual({
      packageId: '0xPKG',
      treasuryCapId: '0xCAP',
      musdCoinType: '0xPKG::mock_usd::MOCK_USD',
    });
  });
  it('throws when no package was published', () => {
    expect(() => parsePublishOutput(JSON.stringify({ objectChanges: [] }))).toThrow(/published/);
  });
});
