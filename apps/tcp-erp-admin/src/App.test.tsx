import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the internal ERP dashboard shell', () => {
    render(<App />);
    expect(screen.getByText('TCP ERP')).toBeTruthy();
    expect(screen.getByText('案件到报价')).toBeTruthy();
  });
});
