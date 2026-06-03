import { z } from 'zod';

export const PaymentChallengeSchema = z.object({
  resourceId: z.string(),
  packageId: z.string(),
  coinType: z.string(),
  price: z.string(),
  recipient: z.string(),
  nonce: z.string(),
  expiresAt: z.number(),
});
export type PaymentChallenge = z.infer<typeof PaymentChallengeSchema>;

export interface ResourceConfig {
  resourceId: string;
  coinType: string;
  price: string;
  recipient: string;
}

export interface PaymentReceiptEvent {
  resourceId: string;
  payer: string;
  amount: string;
  nonce: string;
  timestampMs: string;
  txDigest: string;
}

export interface VerifyResult {
  ok: boolean;
  reason?: string;
}
