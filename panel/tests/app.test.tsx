import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';

afterEach(cleanup);

describe('panel shell', () => {
  it('names the product and says what it does not prove', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('İmza doğrulama');
    expect(screen.getByRole('contentinfo').textContent).toContain(
      'Nitelikli elektronik imza doğrulaması değildir',
    );
  });
});
