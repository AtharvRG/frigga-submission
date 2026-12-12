import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const mockServices = [
  {
    _id: 'svc-1',
    name: 'Auth Gateway',
    environment: 'production',
    status: 'operational',
    owner: 'Platform Security',
    slaTarget: 99.99
  }
];

const mockIncidents = [
  {
    _id: 'inc-1',
    title: 'Elevated 502 errors',
    description: 'Upstream timeout',
    service: mockServices[0],
    severity: 'high',
    status: 'investigating',
    assignee: 'Atharv G.',
    timeline: [{ message: 'Started investigation', status: 'investigating', author: 'Atharv G.', createdAt: new Date().toISOString() }],
    createdAt: new Date().toISOString()
  }
];

const mockAnalytics = {
  services: { total: 1, operational: 1, degraded: 0, outage: 0, operationalPercent: 100 },
  incidents: {
    total: 1,
    active: 1,
    resolved: 0,
    avgResolutionMinutes: 0,
    severityBreakdown: { critical: 0, high: 1, medium: 0, low: 0 }
  }
};

describe('IncidentPulse App', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn((url) => {
      if (url.includes('/api/services')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, count: 1, data: mockServices })
        });
      }
      if (url.includes('/api/incidents')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, count: 1, data: mockIncidents })
        });
      }
      if (url.includes('/api/analytics')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: mockAnalytics })
        });
      }
      return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
    });
  });

  it('renders KPIs, incidents, and switches to Service Registry tab', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Elevated 502 errors')).toBeInTheDocument();
    });

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('System Health')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Service Registry/i }));

    await waitFor(() => {
      expect(screen.getByText('Platform Security')).toBeInTheDocument();
    });
  });

  it('opens the incident dialog from a keyboard-accessible incident control and closes on Escape', async () => {
    render(<App />);
    const openButton = await screen.findByRole('button', { name: 'View incident: Elevated 502 errors' });
    fireEvent.click(openButton);

    expect(screen.getByRole('dialog', { name: 'Elevated 502 errors' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Elevated 502 errors' }), { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Elevated 502 errors' })).not.toBeInTheDocument();
    });
  });
});
