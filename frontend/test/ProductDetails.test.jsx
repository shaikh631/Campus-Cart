import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../src/context/contextValue';
import api from '../src/services/api';
import ProductDetails from '../src/pages/ProductDetails';

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());
vi.mock('../src/services/api', () => ({ default: { get: apiGet, post: apiPost } }));

const product = {
  _id: 'product-1',
  title: 'Campus textbook',
  category: 'Books and Study Materials',
  price: 100,
  condition: 'Good',
  location: 'Library',
  description: 'Used textbook',
  status: 'active',
  images: ['https://images.example/cover.jpg', 'https://images.example/back.jpg'],
  seller: {
    _id: 'seller-1',
    name: 'Student Seller',
    college: 'Campus University',
    availablePaymentMethods: [{ key: 'cash_on_pickup', label: 'Cash on Pickup', instructions: 'Arrange pickup.' }]
  }
};

function renderDetails(user) {
  return render(
    <MemoryRouter initialEntries={['/product/product-1']}>
      <AuthContext.Provider value={{ user }}>
        <Routes><Route path="/product/:id" element={<ProductDetails/>}/></Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('product details', () => {
  beforeEach(() => {
    apiGet.mockImplementation((path) => {
      if (path === '/products/product-1') return Promise.resolve({ data: { data: { product } } });
      if (path === '/reviews/seller/seller-1') return Promise.resolve({ data: { data: { rating: 0, reviewCount: 0, reviews: [] } } });
      if (path === '/transactions') return Promise.resolve({ data: { data: { transactions: [] } } });
      return Promise.resolve({ data: { data: {} } });
    });
    apiPost.mockResolvedValue({ data: { data: {} } });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('hides purchase and self-contact actions and opens product images full size for the seller', async () => {
    const user = userEvent.setup();
    renderDetails({ _id: 'seller-1', name: 'Student Seller' });

    expect(await screen.findByRole('heading', { name: 'Your listing' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Purchase options' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Cash on Pickup' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Contact seller' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'View full-size image 1' }));
    expect(screen.getByRole('dialog', { name: 'Full-size image' }).querySelector('img').getAttribute('src')).toBe('https://images.example/cover.jpg');
    await user.click(screen.getByRole('button', { name: 'Close full-size image' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'View image 2 full size' }));
    expect(screen.getByRole('dialog', { name: 'Full-size image' }).querySelector('img').getAttribute('src')).toBe('https://images.example/back.jpg');
  });

  it('keeps payment choices visible to buyers', async () => {
    renderDetails({ id: 'buyer-1', name: 'Buyer' });
    const details = await screen.findByRole('region', { name: 'Product details' });
    expect(screen.getByRole('heading', { name: 'Purchase options' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Description' })).toBeTruthy();
    expect(details.contains(screen.getByRole('heading', { name: 'Purchase options' }))).toBe(true);
    expect(screen.getByRole('radio', { name: 'Cash on Pickup' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buy with Cash on Pickup' })).toBeTruthy();
  });
});
