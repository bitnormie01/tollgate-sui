import { describe, it, expect, vi } from 'vitest';
import type { SuiClient } from '@tollgate/shared/client';
import type { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { createTollgateFetch, InsufficientBalanceError, ChallengeExpiredError } from './payAndRetry';

const PKG = '0xpkg';
const keypair = { toSuiAddress: () => '0xowner' } as unknown as Ed25519Keypair;

function challenge(extra: Partial<Record<string, unknown>> = {}) {
  return {
    resourceId: '0xr', packageId: PKG, coinType: `${PKG}::mock_usd::MOCK_USD`,
    price: '1000', recipient: '0xowner', nonce: 'a1b2', expiresAt: Date.now() + 60_000, ...extra,
  };
}
const r402 = (body: object) => new Response(JSON.stringify(body), { status: 402, headers: { 'content-type': 'application/json' } });
const r200 = () => new Response(JSON.stringify({ data: 'secret' }), { status: 200 });

function suiOk() {
  return {
    getCoins: vi.fn().mockResolvedValue({ data: [{ coinObjectId: '0xc1', balance: '5000' }] }),
    signAndExecuteTransaction: vi.fn().mockResolvedValue({ digest: '0xpaid' }),
    waitForTransaction: vi.fn().mockResolvedValue({}),
  } as unknown as SuiClient;
}

describe('createTollgateFetch', () => {
  it('pays on 402 and retries with the digest header', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(r402(challenge())).mockResolvedValueOnce(r200());
    const onPayment = vi.fn();
    const tfetch = createTollgateFetch({ keypair, suiClient: suiOk(), packageId: PKG, fetchImpl, onPayment });
    const res = await tfetch('http://x/tools/crypto-price');
    expect(res.status).toBe(200);
    expect(onPayment).toHaveBeenCalledWith(expect.objectContaining({ digest: '0xpaid', amount: '1000' }));
    const retryInit = fetchImpl.mock.calls[1]?.[1] as RequestInit;
    expect(new Headers(retryInit.headers).get('X-Tollgate-Payment')).toBe('0xpaid');
  });

  it('passes through non-402 responses unchanged', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(r200());
    const tfetch = createTollgateFetch({ keypair, suiClient: suiOk(), packageId: PKG, fetchImpl });
    expect((await tfetch('http://x')).status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('throws ChallengeExpiredError on a stale challenge', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(r402(challenge({ expiresAt: Date.now() - 1 })));
    const tfetch = createTollgateFetch({ keypair, suiClient: suiOk(), packageId: PKG, fetchImpl });
    await expect(tfetch('http://x')).rejects.toBeInstanceOf(ChallengeExpiredError);
  });

  it('throws InsufficientBalanceError when the wallet has no coins', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(r402(challenge()));
    const sui = { getCoins: vi.fn().mockResolvedValue({ data: [] }) } as unknown as SuiClient;
    const tfetch = createTollgateFetch({ keypair, suiClient: sui, packageId: PKG, fetchImpl });
    await expect(tfetch('http://x')).rejects.toBeInstanceOf(InsufficientBalanceError);
  });
});
