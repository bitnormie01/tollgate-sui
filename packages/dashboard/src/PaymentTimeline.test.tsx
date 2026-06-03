import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PaymentTimeline, suiscanTxUrl } from './PaymentTimeline';
import type { ReceiptRow } from './receiptsFeed';

const rows: ReceiptRow[] = [
  { resourceId: '0xresource', payer: '0xpayeraddress', amount: '1000', nonce: 'a1', timestampMs: '1', txDigest: '0xdigest123' },
];

describe('PaymentTimeline', () => {
  it('builds a Suiscan url', () => {
    expect(suiscanTxUrl('testnet', '0xa')).toBe('https://suiscan.xyz/testnet/tx/0xa');
  });
  it('renders a payment row with an explorer link', () => {
    render(<PaymentTimeline rows={rows} network="testnet" />);
    expect(screen.getByText('1000')).toBeTruthy();
    const link = screen.getByText('receipt ↗');
    expect(link.getAttribute('href')).toContain('0xdigest123');
  });
  it('shows an empty state with no rows', () => {
    render(<PaymentTimeline rows={[]} network="testnet" />);
    expect(screen.getByText(/No payments yet/)).toBeTruthy();
  });
});
