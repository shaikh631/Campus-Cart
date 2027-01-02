import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../src/context/contextValue';
import api from '../src/services/api';
import Marketplace from '../src/pages/Marketplace';

const apiGet = vi.hoisted(() => vi.fn());
const apiPost = vi.hoisted(() => vi.fn());
vi.mock('../src/services/api', () => ({ default: { get: apiGet, post: apiPost } }));

describe('marketplace store', () => {
  beforeEach(() => {
    apiGet.mockResolvedValue({
      data: {
        data: {
          items: [{
            _id: 'listing-1',
            title: 'Campus headphones',
            category: 'Electronics',
            condition: 'Good',
            location: 'North campus',
            description: 'Wireless headphones in good condition.',
            price: 800,
            images: []
          }],
          pagination: { page: 1, pages: 1, total: 1 }
        }
      }
    });
    apiPost.mockResolvedValue({ data: { data: { products: [] } } });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('filters listings through category chips while keeping the store layout', async () => {
    render(
      <MemoryRouter initialEntries={['/marketplace']}>
        <AuthContext.Provider value={{ user: null }}>
          <Marketplace/>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Store' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Campus headphones' })).toBeTruthy();
    expect(screen.getByText('Wireless headphones in good condition.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));
    await waitFor(() => expect(apiGet).toHaveBeenLastCalledWith('/products', { params: { category: 'Electronics' } }));
    expect(screen.getByRole('button', { name: 'Electronics' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByText('Filters'));
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Furniture' } });
    await waitFor(() => expect(apiGet).toHaveBeenLastCalledWith('/products', { params: { category: 'Furniture' } }));
  });
});
