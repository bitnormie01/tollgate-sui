import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Hello } from './Hello';

describe('Hello', () => {
  it('renders the brand', () => {
    render(<Hello />);
    expect(screen.getByText('tollgate')).toBeTruthy();
  });
});
