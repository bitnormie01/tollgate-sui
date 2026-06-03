import { describe, it, expect } from 'vitest';
import { InMemoryNonceStore } from './nonceStore';

describe('InMemoryNonceStore', () => {
  it('issues a nonce that validates once', () => {
    const s = new InMemoryNonceStore();
    const { nonce } = s.issue('0xr', 60_000);
    expect(s.validateAndConsume(nonce, '0xr')).toBe('ok');
    expect(s.validateAndConsume(nonce, '0xr')).toBe('consumed');
  });

  it('rejects unknown and wrong-resource nonces', () => {
    const s = new InMemoryNonceStore();
    const { nonce } = s.issue('0xr', 60_000);
    expect(s.validateAndConsume('deadbeef', '0xr')).toBe('unknown');
    expect(s.validateAndConsume(nonce, '0xother')).toBe('wrong-resource');
  });

  it('rejects expired nonces', () => {
    let t = 1_000;
    const s = new InMemoryNonceStore(() => t);
    const { nonce } = s.issue('0xr', 5_000);
    t = 7_000;
    expect(s.validateAndConsume(nonce, '0xr')).toBe('expired');
  });
});
