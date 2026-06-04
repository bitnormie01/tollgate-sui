import type { SuiClient } from '@tollgate/shared/client';
import type { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { PaymentChallengeSchema } from '@tollgate/shared/types';
import { buildPayTx } from '@tollgate/shared/ptb';

export class InsufficientBalanceError extends Error {}
export class ChallengeExpiredError extends Error {}
export class VerificationRejectedError extends Error {}

export interface TollgateFetchDeps {
  keypair: Ed25519Keypair;
  suiClient: SuiClient;
  packageId: string;
  fetchImpl?: typeof fetch;
  onPayment?: (info: { url: string; digest: string; amount: string; resourceId: string }) => void;
}

export type TollgateFetch = (url: string, init?: RequestInit) => Promise<Response>;

const HEADER = 'X-Tollgate-Payment';

export function createTollgateFetch(deps: TollgateFetchDeps): TollgateFetch {
  const doFetch = deps.fetchImpl ?? fetch;
  return async (url, init) => {
    const first = await doFetch(url, init);
    if (first.status !== 402) return first;

    const challenge = PaymentChallengeSchema.parse(await first.json());
    if (Date.now() > challenge.expiresAt) {
      throw new ChallengeExpiredError(`challenge for ${url} expired`);
    }

    let tx;
    try {
      tx = await buildPayTx(deps.suiClient, {
        packageId: deps.packageId,
        coinType: challenge.coinType,
        resourceObjectId: challenge.resourceId,
        owner: deps.keypair.toSuiAddress(),
        amount: challenge.price,
        nonceHex: challenge.nonce,
      });
    } catch (e) {
      if (e instanceof Error && /insufficient|no .* coins/.test(e.message)) {
        throw new InsufficientBalanceError(e.message);
      }
      throw e;
    }

    const result = await deps.suiClient.signAndExecuteTransaction({
      signer: deps.keypair,
      transaction: tx,
      options: { showEffects: true, showEvents: true },
    });
    await deps.suiClient.waitForTransaction({ digest: result.digest });
    deps.onPayment?.({ url: String(url), digest: result.digest, amount: challenge.price, resourceId: challenge.resourceId });

    const headers = new Headers(init?.headers);
    headers.set(HEADER, result.digest);
    const retry = await doFetch(url, { ...init, headers });
    if (retry.status === 402 || retry.status === 403) {
      throw new VerificationRejectedError(`payment rejected for ${url}: ${retry.status} ${await retry.text()}`);
    }
    return retry;
  };
}
