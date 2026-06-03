import { describe, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import { hexToBytes } from '@tollgate/shared/receipts';
import type { ResourceConfig } from '@tollgate/shared/types';
import { InMemoryNonceStore } from './nonceStore';
import { tollgate, type TollgateOptions } from './tollgate';

const PKG = '0xpkg';
const resource: ResourceConfig = { resourceId: '0xr', coinType: `${PKG}::mock_usd::MOCK_USD`, price: '1000', recipient: '0xowner' };

type SuiClient = TollgateOptions['suiClient'];

interface HandlerResult {
  status: number;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

async function callTool(suiClient: SuiClient, store: InMemoryNonceStore, digest?: string): Promise<HandlerResult> {
  const headers: Record<string, string> = {};
  let status = 200;

  return new Promise<HandlerResult>((resolve, reject) => {
    const req = {
      header: vi.fn((name: string) => (name.toLowerCase() === 'x-tollgate-payment' ? digest : undefined)),
    } as unknown as Request;
    const res = {
      status: vi.fn((code: number) => {
        status = code;
        return res;
      }),
      set: vi.fn((name: string, value: string) => {
        headers[name] = value;
        return res;
      }),
      json: vi.fn((body: Record<string, unknown>) => {
        resolve({ status, headers, body });
        return res;
      }),
    } as unknown as Response;

    tollgate({ suiClient, packageId: PKG, resource, nonceStore: store })(req, res, (err?: unknown) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ status, headers, body: { data: 'secret' } });
    });
  });
}

function receiptTx(nonceHex: string, amount: string, resourceId = '0xr') {
  return { events: [{ type: `${PKG}::tollgate::PaymentReceipt`, parsedJson: { resource_id: resourceId, payer: '0xb', amount, nonce: Array.from(hexToBytes(nonceHex)), timestamp_ms: '1' } }] };
}

it('returns 402 + challenge when unpaid', async () => {
  const store = new InMemoryNonceStore();
  const sui = { getTransactionBlock: vi.fn() } as unknown as SuiClient;
  const res = await callTool(sui, store);
  expect(res.status).toBe(402);
  expect(res.body.resourceId).toBe('0xr');
  expect(res.body.price).toBe('1000');
  expect(typeof res.body.nonce).toBe('string');
});

it('serves the resource on a valid receipt, then blocks replay', async () => {
  const store = new InMemoryNonceStore();
  const getTx = vi.fn();
  const sui = { getTransactionBlock: getTx } as unknown as SuiClient;

  const challenge = (await callTool(sui, store)).body;
  getTx.mockResolvedValue(receiptTx(challenge.nonce as string, '1000'));

  const ok = await callTool(sui, store, '0xdigest');
  expect(ok.status).toBe(200);
  expect(ok.body.data).toBe('secret');

  const replay = await callTool(sui, store, '0xdigest');
  expect(replay.status).toBe(403);
});

it('rejects an underpaid receipt with 403', async () => {
  const store = new InMemoryNonceStore();
  const getTx = vi.fn();
  const sui = { getTransactionBlock: getTx } as unknown as SuiClient;
  const challenge = (await callTool(sui, store)).body;
  getTx.mockResolvedValue(receiptTx(challenge.nonce as string, '500'));
  const res = await callTool(sui, store, '0xdigest');
  expect(res.status).toBe(403);
  expect(res.body.error).toBe('underpaid');
});

it('rejects when the tx has no receipt event', async () => {
  const store = new InMemoryNonceStore();
  const sui = { getTransactionBlock: vi.fn().mockResolvedValue({ events: [] }) } as unknown as SuiClient;
  const res = await callTool(sui, store, '0xdigest');
  expect(res.status).toBe(403);
});
