import { describe, it, expect, vi } from 'vitest';
import type { SuiClient } from '@mysten/sui/client';
import { bytesToHex, hexToBytes, readReceiptFromDigest, verifyReceipt } from './receipts';

const PKG = '0xpkg';

describe('hex helpers', () => {
  it('round-trips', () => {
    expect(bytesToHex([1, 2, 255])).toBe('0102ff');
    expect(Array.from(hexToBytes('0102ff'))).toEqual([1, 2, 255]);
    expect(Array.from(hexToBytes('0x0102ff'))).toEqual([1, 2, 255]);
  });
});

describe('readReceiptFromDigest', () => {
  it('parses a PaymentReceipt event', async () => {
    const client = {
      getTransactionBlock: vi.fn().mockResolvedValue({
        events: [{
          type: `${PKG}::tollgate::PaymentReceipt`,
          parsedJson: { resource_id: '0xr', payer: '0xb', amount: '1500', nonce: [161, 178], timestamp_ms: '123' },
        }],
      }),
    } as unknown as SuiClient;
    const r = await readReceiptFromDigest(client, '0xdig', PKG);
    expect(r).toEqual({ resourceId: '0xr', payer: '0xb', amount: '1500', nonce: 'a1b2', timestampMs: '123', txDigest: '0xdig' });
  });
  it('returns null when no receipt event present', async () => {
    const client = { getTransactionBlock: vi.fn().mockResolvedValue({ events: [] }) } as unknown as SuiClient;
    expect(await readReceiptFromDigest(client, '0xdig', PKG)).toBeNull();
  });
});

describe('verifyReceipt', () => {
  const r = { resourceId: '0xr', payer: '0xb', amount: '1500', nonce: 'a1b2', timestampMs: '1', txDigest: '0xd' };
  it('accepts a matching, sufficient payment', () => {
    expect(verifyReceipt(r, { resourceId: '0xr', price: '1000', nonce: 'a1b2' })).toEqual({ ok: true });
  });
  it('rejects underpayment', () => {
    expect(verifyReceipt(r, { resourceId: '0xr', price: '2000', nonce: 'a1b2' })).toEqual({ ok: false, reason: 'underpaid' });
  });
  it('rejects wrong resource', () => {
    expect(verifyReceipt(r, { resourceId: '0xz', price: '1000', nonce: 'a1b2' }).ok).toBe(false);
  });
  it('rejects nonce mismatch', () => {
    expect(verifyReceipt(r, { resourceId: '0xr', price: '1000', nonce: 'ffff' }).ok).toBe(false);
  });
});
