import type { PaymentReceiptEvent, VerifyResult } from './types';

export function bytesToHex(bytes: Uint8Array | number[]): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

interface RawReceipt {
  resource_id: string;
  payer: string;
  amount: string;
  nonce: number[];
  timestamp_ms: string;
}

interface TransactionEvent {
  type: string;
  parsedJson: unknown;
}

interface ReceiptClient {
  getTransactionBlock(options: {
    digest: string;
    options: { showEvents: true };
  }): Promise<{ events?: TransactionEvent[] | null }>;
}

export async function readReceiptFromDigest(
  client: ReceiptClient,
  digest: string,
  packageId: string,
): Promise<PaymentReceiptEvent | null> {
  const tx = await client.getTransactionBlock({ digest, options: { showEvents: true } });
  const wanted = `${packageId}::tollgate::PaymentReceipt`;
  const ev = tx.events?.find((e) => e.type === wanted);
  if (!ev) return null;
  const j = ev.parsedJson as RawReceipt;
  return {
    resourceId: j.resource_id,
    payer: j.payer,
    amount: j.amount,
    nonce: bytesToHex(j.nonce),
    timestampMs: j.timestamp_ms,
    txDigest: digest,
  };
}

export function verifyReceipt(
  receipt: PaymentReceiptEvent,
  expected: { resourceId: string; price: string; nonce: string },
): VerifyResult {
  if (receipt.resourceId !== expected.resourceId) return { ok: false, reason: 'resource mismatch' };
  if (BigInt(receipt.amount) < BigInt(expected.price)) return { ok: false, reason: 'underpaid' };
  if (receipt.nonce.toLowerCase() !== expected.nonce.toLowerCase()) return { ok: false, reason: 'nonce mismatch' };
  return { ok: true };
}
