import type { ReceiptRow } from './receiptsFeed';

function short(s: string): string {
  return s.length > 12 ? `${s.slice(0, 6)}…${s.slice(-4)}` : s;
}

export function suiscanTxUrl(network: string, digest: string): string {
  return `https://suiscan.xyz/${network}/tx/${digest}`;
}

export function PaymentTimeline(props: { rows: ReceiptRow[]; network: string }): JSX.Element {
  const { rows, network } = props;
  if (rows.length === 0) {
    return <p className="empty">No payments yet…</p>;
  }
  return (
    <ul className="timeline">
      {rows.map((r) => (
        <li key={r.txDigest} className="payment">
          <span className="amount">{r.amount}</span>
          <span className="payer">{short(r.payer)}</span>
          <span className="resource">{short(r.resourceId)}</span>
          <a className="explorer" href={suiscanTxUrl(network, r.txDigest)} target="_blank" rel="noreferrer">
            receipt ↗
          </a>
        </li>
      ))}
    </ul>
  );
}
