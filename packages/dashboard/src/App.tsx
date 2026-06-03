import { useMemo } from 'react';
import { getSuiClient, defaultRpcUrl } from '@tollgate/shared/client';
import type { SuiNetwork } from '@tollgate/shared/config';
import { useReceipts } from './receiptsFeed';
import { PaymentTimeline } from './PaymentTimeline';

export function App(): JSX.Element {
  const network = (import.meta.env.VITE_SUI_NETWORK ?? 'testnet') as SuiNetwork;
  const packageId = import.meta.env.VITE_TOLLGATE_PACKAGE_ID ?? '';
  const rpcUrl = import.meta.env.VITE_SUI_RPC_URL ?? defaultRpcUrl(network);
  const client = useMemo(() => getSuiClient({ rpcUrl }), [rpcUrl]);
  const rows = useReceipts(client, packageId);
  const total = rows.reduce((sum, r) => sum + BigInt(r.amount), 0n).toString();

  return (
    <main className="app">
      <h1>Tollgate — machine-payable web on Sui</h1>
      <p className="totals">
        On-chain micropayments: {rows.length} · total paid: {total} base units
      </p>
      <PaymentTimeline rows={rows} network={network} />
    </main>
  );
}
