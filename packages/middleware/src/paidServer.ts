import express, { type Express } from 'express';
import cors from 'cors';
import type { ResourceConfig } from '@tollgate/shared/types';
import { readReceiptFromDigest } from '@tollgate/shared/receipts';
import { tollgate } from './tollgate';
import { cryptoPrice, fxRate, newsHeadlines } from './tools';

type SuiClient = Parameters<typeof readReceiptFromDigest>[0];

export interface PaidServerConfig {
  suiClient: SuiClient;
  packageId: string;
  resources: {
    cryptoPrice: ResourceConfig;
    fxRate: ResourceConfig;
    newsHeadlines: ResourceConfig;
  };
}

export function createPaidServer(cfg: PaidServerConfig): Express {
  const app = express();
  app.use(cors());
  app.get('/healthz', (_req, res) => { res.json({ ok: true }); });

  const gate = (resource: ResourceConfig) => tollgate({ suiClient: cfg.suiClient, packageId: cfg.packageId, resource });

  app.get('/tools/crypto-price', gate(cfg.resources.cryptoPrice), cryptoPrice);
  app.get('/tools/fx-rate', gate(cfg.resources.fxRate), fxRate);
  app.get('/tools/news-headlines', gate(cfg.resources.newsHeadlines), newsHeadlines);
  return app;
}
