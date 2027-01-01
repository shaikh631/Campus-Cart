import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthContext } from '../src/context/contextValue';

const apiGet = vi.hoisted(() => vi.fn());
vi.mock('../src/services/api', () => ({ default: { get: apiGet } }));

import MarketplaceSearch from '../src/components/MarketplaceSearch';
import Home from '../src/pages/Home/index';

const products = [
  { _id: 'p1', title: 'MacBook Laptop', category: 'Electronics', description: 'Laptop for study and lab work.', price: 52000, condition: 'Good', images: [], location: 'North Campus' },
  { _id: 'p2', title: 'Wooden Study Table', category: 'Furniture', description: 'Study table in good condition.', price: 2500, condition: 'Like New', images: [], location: 'Hostel Block B' },
  { _id: 'p3', title: 'Engineering Mathematics Textbook', category: 'Books and Study Materials', description: 'Course book for exam preparation.', price: 450, condition: 'Good', images: [], location: 'North Campus' },
  { _id: 'p4', title: 'Mountain Bicycle', category: 'Bicycles', description: 'Mountain bike for campus commute.', price: 7000, condition: 'Like New', images: [], location: 'North Campus' }
];

function LocationOutput() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

function mockHomeFeeds(items = products, sellers = [{ _id: 's1', name: 'Student Seller', college: 'North Campus', listingCount: 1 }]) {
  apiGet.mockImplementation((endpoint) => Promise.resolve({
    data: { data: endpoint === '/products/new-sellers' ? { sellers } : { items } }
  }));
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthContext.Provider value={{ user: null }}>
        <Home/>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('homepage layout and feeds', () => {
  afterEach(cleanup);
  beforeEach(() => {
    apiGet.mockReset();
  });

  it('searches student listings with the selected category', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<><MarketplaceSearch/><LocationOutput/></>}/>
          <Route path="/marketplace" element={<LocationOutput/>}/>
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search listings' }), { target: { value: 'Desk lamp' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by category' }), { target: { value: 'Electronics' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByTestId('location').textContent).toBe('/marketplace?search=Desk+lamp&category=Electronics');
  });

  it('renders the requested sections in order using live listings and seller data', async () => {
    mockHomeFeeds();
    const { container } = renderHome();

    expect(await screen.findByRole('heading', { name: 'Discover Something Worth Finding.' })).toBeTruthy();
    expect(screen.getByText('Buy, Sell and Discover Within Your Campus.')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Recently joined sellers' })).toBeTruthy();

    const sections = [...container.querySelectorAll('[data-home-section]')].map((section) => section.getAttribute('data-home-section'));
    expect(sections).toEqual([
      'category-menu',
      'hero',
      'trust',
      'categories',
      'category-products',
      'promos',
      'shop-by-need',
      'books',
      'story',
      'sellers',
      'recent',
      'sell-banner'
    ]);

    fireEvent.click(screen.getByRole('button', { name: /02 Find something useful/ }));
    expect(await screen.findByRole('heading', { name: 'Find something useful, close to campus.' })).toBeTruthy();
  });

  it('filters the product row by the selected category tab', async () => {
    mockHomeFeeds();
    renderHome();

    const panel = await screen.findByRole('tabpanel');
    expect(within(panel).getByRole('heading', { name: 'MacBook Laptop' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Books and Study Materials' }));
    expect(within(panel).getByRole('heading', { name: 'Engineering Mathematics Textbook' })).toBeTruthy();
    expect(within(panel).queryByRole('heading', { name: 'MacBook Laptop' })).toBeNull();
  });

  it('hides product and seller sections when their real feeds are empty', async () => {
    mockHomeFeeds([], []);
    const { container } = renderHome();

    await waitFor(() => expect(apiGet).toHaveBeenCalledWith('/products', expect.objectContaining({ params: { limit: 50, sort: 'newest' } })));
    await waitFor(() => expect(container.querySelector('[data-home-section="sellers"]')).toBeNull());

    for (const section of ['categories', 'category-products', 'promos', 'shop-by-need', 'books', 'recent']) {
      expect(container.querySelector(`[data-home-section="${section}"]`)).toBeNull();
    }
    expect(screen.getByRole('heading', { name: 'Discover Something Worth Finding.' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Good things find their next student.' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sell your item to someone on campus.' })).toBeTruthy();
  });

  it('shows retryable errors instead of failing silently', async () => {
    apiGet.mockRejectedValue(new Error('Service unavailable'));
    renderHome();

    expect((await screen.findAllByText('Service unavailable')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Try again' }).length).toBeGreaterThan(0);
  });
});
