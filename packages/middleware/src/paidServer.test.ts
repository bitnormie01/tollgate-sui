import { describe, it, expect, vi } from 'vitest';
import type { Request, RequestHandler, Response } from 'express';
import type { ResourceConfig } from '@tollgate/shared/types';
import { readReceiptFromDigest } from '@tollgate/shared/receipts';
import { createPaidServer } from './paidServer';

const PKG = '0xpkg';
const mk = (id: string): ResourceConfig => ({ resourceId: id, coinType: `${PKG}::mock_usd::MOCK_USD`, price: '1000', recipient: '0xowner' });
type SuiClient = Parameters<typeof readReceiptFromDigest>[0];

function server() {
  const suiClient = { getTransactionBlock: vi.fn() } as unknown as SuiClient;
  return createPaidServer({ suiClient, packageId: PKG, resources: { cryptoPrice: mk('0x1'), fxRate: mk('0x2'), newsHeadlines: mk('0x3') } });
}

interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

interface RouteLayer {
  route?: {
    path: string;
    stack: Array<{ handle: RequestHandler }>;
  };
}

interface AppWithRouter {
  _router: {
    stack: RouteLayer[];
  };
}

async function get(path: string): Promise<HandlerResult> {
  const app = server() as unknown as AppWithRouter;
  const route = app._router.stack.find((layer) => layer.route?.path === path)?.route;
  if (!route) {
    throw new Error(`missing route ${path}`);
  }

  let status = 200;
  return new Promise<HandlerResult>((resolve, reject) => {
    const req = { header: vi.fn(() => undefined) } as unknown as Request;
    const res = {
      status: vi.fn((code: number) => {
        status = code;
        return res;
      }),
      set: vi.fn(() => res),
      json: vi.fn((body: Record<string, unknown>) => {
        resolve({ status, body });
        return res;
      }),
    } as unknown as Response;

    const handler = route.stack[0];
    if (!handler) {
      reject(new Error(`route ${path} has no handlers`));
      return;
    }

    handler.handle(req, res, (err?: unknown) => {
      if (err) {
        reject(err);
        return;
      }
      reject(new Error(`route ${path} unexpectedly called next`));
    });
  });
}

describe('createPaidServer', () => {
  it('serves /healthz unpaid', async () => {
    const res = await get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
  it('gates /tools/crypto-price with 402', async () => {
    const res = await get('/tools/crypto-price');
    expect(res.status).toBe(402);
    expect(res.body.resourceId).toBe('0x1');
  });
  it('gates all three tools', async () => {
    for (const [route, id] of [['/tools/crypto-price', '0x1'], ['/tools/fx-rate', '0x2'], ['/tools/news-headlines', '0x3']] as const) {
      const res = await get(route);
      expect(res.status).toBe(402);
      expect(res.body.resourceId).toBe(id);
    }
  });
});
