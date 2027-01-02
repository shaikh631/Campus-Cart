import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../src/context/contextValue';
import api from '../src/services/api';
import Dashboard from '../src/pages/Dashboard';

const apiGet = vi.hoisted(() => vi.fn());
vi.mock('../src/services/api', () => ({ default: { get: apiGet } }));

const transaction = {
  _id: 'transaction-1',
  buyer: { _id: 'buyer-1', name: 'Buyer' },
  seller: { _id: 'seller-1', name: 'Seller' },
  product: { title: 'Campus textbook' },
  paymentMethod: 'cash_on_pickup',
  amount: 100,
  status: 'Pending',
  createdAt: '2027-01-01T10:00:00.000Z'
};

function renderDashboard(user) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user }}>
        <Dashboard/>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('dashboard transaction actions', () => {
  beforeEach(() => {
    apiGet.mockImplementation((path) => {
      if (path === '/transactions') return Promise.resolve({ data: { data: { transactions: [transaction] } } });
      return Promise.resolve({ data: { data: { products: [] } } });
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('does not show seller-only purchase request actions to a buyer with an _id auth shape', async () => {
    renderDashboard({ _id: 'buyer-1', name: 'Buyer' });

    expect(await screen.findByText(/Bought from Seller/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Approve request' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Decline request' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel transaction' })).toBeTruthy();
  });

  it('shows purchase request actions to the seller', async () => {
    renderDashboard({ _id: 'seller-1', name: 'Seller' });

    expect(await screen.findByText(/Sold to Buyer/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approve request' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decline request' })).toBeTruthy();
  });
});
