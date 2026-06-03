import { describe, it, expect } from 'vitest';
import { PaymentChallengeSchema } from './types';

const valid = {
  resourceId: '0xr', packageId: '0xp', coinType: '0xp::mock_usd::MOCK_USD',
  price: '1000', recipient: '0xo', nonce: 'a1b2', expiresAt: 1750000000000,
};

describe('PaymentChallengeSchema', () => {
  it('parses a valid challenge', () => {
    expect(PaymentChallengeSchema.parse(valid)).toEqual(valid);
  });
  it('rejects a challenge missing nonce', () => {
    const { nonce, ...rest } = valid;
    expect(PaymentChallengeSchema.safeParse(rest).success).toBe(false);
  });
});
