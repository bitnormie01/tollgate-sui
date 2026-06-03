import { useEffect, useState } from 'react';
import { bytesToHex } from '@tollgate/shared/receipts';

export interface ReceiptRow {
  resourceId: string;
  payer: string;
  amount: string;
  nonce: string;
  timestampMs: string;
  txDigest: string;
}

interface RawReceipt {
  resource_id: string;
  payer: string;
  amount: string;
  nonce: number[];
  timestamp_ms: string;
}

interface ReceiptEvent {
  parsedJson: unknown;
  id: { txDigest: string };
}

interface ReceiptClient {
  queryEvents(options: {
    query: { MoveEventType: string };
    order: 'descending';
    limit: number;
  }): Promise<{ data: ReceiptEvent[] }>;
}

export async function fetchReceipts(client: ReceiptClient, packageId: string, limit = 50): Promise<ReceiptRow[]> {
  const res = await client.queryEvents({
    query: { MoveEventType: `${packageId}::tollgate::PaymentReceipt` },
    order: 'descending',
    limit,
  });
  return res.data.map((e) => {
    const j = e.parsedJson as RawReceipt;
    return {
      resourceId: j.resource_id,
      payer: j.payer,
      amount: j.amount,
      nonce: bytesToHex(j.nonce),
      timestampMs: j.timestamp_ms,
      txDigest: e.id.txDigest,
    };
  });
}

export function useReceipts(client: ReceiptClient, packageId: string, intervalMs = 4000): ReceiptRow[] {
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  useEffect(() => {
    let active = true;
    const tick = async (): Promise<void> => {
      try {
        const next = await fetchReceipts(client, packageId);
        if (active) setRows(next);
      } catch {
        /* keep last known rows on transient RPC errors */
      }
    };
    void tick();
    const id = setInterval(() => void tick(), intervalMs);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [client, packageId, intervalMs]);
  return rows;
}
