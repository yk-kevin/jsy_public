import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders quote confirmation surface', () => {
    render(<App />);
    expect(screen.getAllByText('报价确认').length).toBeGreaterThan(0);
    expect(screen.getByText('確認する')).toBeTruthy();
  });
});
