import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { App } from '../src/App';

describe('App', () => {
  it('renders AirPitch header and displays API health status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'ok',
          service: 'airpitch-api',
          mode: 'demo',
          timestampUtc: '2026-12-18T10:30:00.000Z'
        })
      })
    );

    render(<App />);

    expect(screen.getByText('AirPitch')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API OK · DEMO/i)).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  });
});
