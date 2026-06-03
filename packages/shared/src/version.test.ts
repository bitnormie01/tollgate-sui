import { describe, it, expect } from 'vitest';
import { SHARED_VERSION } from './version';

describe('shared', () => {
  it('exposes a version string', () => {
    expect(SHARED_VERSION).toBe('0.1.0');
  });
});
