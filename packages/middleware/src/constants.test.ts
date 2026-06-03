import { describe, it, expect } from 'vitest';
import { TOLLGATE_HEADER } from './constants';

describe('constants', () => {
  it('uses a lowercase header name', () => {
    expect(TOLLGATE_HEADER).toBe('x-tollgate-payment');
  });
});
