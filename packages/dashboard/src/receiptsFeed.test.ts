import { describe, it, expect, vi } from 'vitest';
import type { SuiClient } from '@mysten/sui/client';
import { fetchReceipts } from './receiptsFeed';

const PKG = '0xpkg';

describe('fetchReceipts', () => {
  it('maps PaymentReceipt events to rows', async () => {
    const client = {
      queryEvents: vi.fn().mockResolvedValue({
        data: [{
          parsedJson: { resource_id: '0xr', payer: '0xb', amount: '1000', nonce: [161, 178], timestamp_ms: '7' },
          id: { txDigest: '0xdig' },
        }],
      }),
    } as unknown as SuiClient;
    const rows = await fetchReceipts(client, PKG);
    expect(rows).toEqual([{ resourceId: '0xr', payer: '0xb', amount: '1000', nonce: 'a1b2', timestampMs: '7', txDigest: '0xdig' }]);
    expect(client.queryEvents).toHaveBeenCalledWith(expect.objectContaining({ query: { MoveEventType: `${PKG}::tollgate::PaymentReceipt` } }));
  });
});
