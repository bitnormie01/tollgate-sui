import type { RequestHandler } from 'express';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const cryptoPrice: RequestHandler = (_req, res) => {
  res.json({ tool: 'crypto-price', symbol: 'SUI', priceUsd: round2(2 + Math.random()), asOf: new Date().toISOString() });
};

export const fxRate: RequestHandler = (_req, res) => {
  res.json({ tool: 'fx-rate', pair: 'USD/EUR', rate: round2(0.9 + Math.random() * 0.05), asOf: new Date().toISOString() });
};

export const newsHeadlines: RequestHandler = (_req, res) => {
  res.json({
    tool: 'news-headlines',
    headlines: [
      'Sui throughput sets a new testnet record',
      'Stablecoin micropayment volume climbs',
      'Autonomous agents begin paying their own way',
    ],
    asOf: new Date().toISOString(),
  });
};
