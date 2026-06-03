import type { RequestHandler } from 'express';
import type { PaymentChallenge, ResourceConfig } from '@tollgate/shared/types';
import { readReceiptFromDigest, verifyReceipt } from '@tollgate/shared/receipts';
import { InMemoryNonceStore, type NonceStore } from './nonceStore';
import { TOLLGATE_HEADER } from './constants';

type SuiClient = Parameters<typeof readReceiptFromDigest>[0];

export interface TollgateOptions {
  suiClient: SuiClient;
  packageId: string;
  resource: ResourceConfig;
  nonceStore?: NonceStore;
  challengeTtlMs?: number;
}

export function tollgate(opts: TollgateOptions): RequestHandler {
  const store: NonceStore = opts.nonceStore ?? new InMemoryNonceStore();
  const ttl = opts.challengeTtlMs ?? 120_000;
  const { resource, packageId, suiClient } = opts;

  return (req, res, next) => {
    void (async () => {
      const digest = req.header(TOLLGATE_HEADER);
      if (!digest) {
        const { nonce, expiresAt } = store.issue(resource.resourceId, ttl);
        const challenge: PaymentChallenge = {
          resourceId: resource.resourceId,
          packageId,
          coinType: resource.coinType,
          price: resource.price,
          recipient: resource.recipient,
          nonce,
          expiresAt,
        };
        res.status(402).set('WWW-Authenticate', 'Tollgate').json(challenge);
        return;
      }

      let receipt;
      try {
        receipt = await readReceiptFromDigest(suiClient, digest, packageId);
      } catch {
        res.status(503).json({ error: 'rpc read failed' });
        return;
      }
      if (!receipt) {
        res.status(403).json({ error: 'no PaymentReceipt in transaction' });
        return;
      }

      const v = verifyReceipt(receipt, { resourceId: resource.resourceId, price: resource.price, nonce: receipt.nonce });
      if (!v.ok) {
        res.status(403).json({ error: v.reason });
        return;
      }

      const consume = store.validateAndConsume(receipt.nonce, resource.resourceId);
      if (consume !== 'ok') {
        res.status(403).json({ error: `nonce ${consume}` });
        return;
      }

      next();
    })().catch(next);
  };
}
