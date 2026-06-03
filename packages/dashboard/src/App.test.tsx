import { describe, it, expect, vi } from 'vitest';

vi.mock('@tollgate/shared/client', () => ({
  getSuiClient: () => ({ queryEvents: vi.fn().mockResolvedValue({ data: [] }) }),
  defaultRpcUrl: () => 'https://fullnode.testnet.sui.io:443',
}));

import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders the header and an empty timeline', () => {
    render(<App />);
    expect(screen.getByText(/machine-payable web on Sui/)).toBeTruthy();
    expect(screen.getByText(/No payments yet/)).toBeTruthy();
  });
});
