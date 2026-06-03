import { describe, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import { cryptoPrice, fxRate, newsHeadlines } from './tools';

function run(handler: (req: Request, res: Response, next: () => void) => void) {
  const json = vi.fn();
  handler({} as Request, { json } as unknown as Response, () => {});
  return json.mock.calls[0]?.[0] as Record<string, unknown>;
}

describe('paid tools', () => {
  it('crypto-price returns a numeric price', () => {
    const body = run(cryptoPrice);
    expect(body.tool).toBe('crypto-price');
    expect(typeof body.priceUsd).toBe('number');
  });
  it('fx-rate returns a numeric rate', () => {
    const body = run(fxRate);
    expect(body.tool).toBe('fx-rate');
    expect(typeof body.rate).toBe('number');
  });
  it('news-headlines returns a non-empty list', () => {
    const body = run(newsHeadlines);
    expect(body.tool).toBe('news-headlines');
    expect(Array.isArray(body.headlines)).toBe(true);
    expect((body.headlines as string[]).length).toBeGreaterThan(0);
  });
});
