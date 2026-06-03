import { randomBytes } from 'node:crypto';

export interface IssuedNonce {
  nonce: string;
  expiresAt: number;
}

export type ConsumeResult = 'ok' | 'unknown' | 'expired' | 'consumed' | 'wrong-resource';

export interface NonceStore {
  issue(resourceId: string, ttlMs: number): IssuedNonce;
  validateAndConsume(nonce: string, resourceId: string): ConsumeResult;
}

interface NonceRecord {
  resourceId: string;
  expiresAt: number;
  consumed: boolean;
}

export class InMemoryNonceStore implements NonceStore {
  private readonly map = new Map<string, NonceRecord>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  issue(resourceId: string, ttlMs: number): IssuedNonce {
    const nonce = randomBytes(16).toString('hex');
    const expiresAt = this.now() + ttlMs;
    this.map.set(nonce, { resourceId, expiresAt, consumed: false });
    return { nonce, expiresAt };
  }

  validateAndConsume(nonce: string, resourceId: string): ConsumeResult {
    const rec = this.map.get(nonce);
    if (!rec) return 'unknown';
    if (rec.resourceId !== resourceId) return 'wrong-resource';
    if (rec.consumed) return 'consumed';
    if (this.now() > rec.expiresAt) return 'expired';
    rec.consumed = true;
    return 'ok';
  }
}
