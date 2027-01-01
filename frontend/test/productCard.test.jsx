import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from '../src/components/ProductCard';
import { AuthContext } from '../src/context/contextValue';

describe('student marketplace product card', () => {
  afterEach(cleanup);

  it('uses a local category illustration instead of a fabricated image URL when a listing has no photo', () => {
    const product = {
      _id: 'listing-1',
      title: 'Used course textbook',
      category: 'Books and Study Materials',
      condition: 'Good',
      location: 'North campus',
      price: 250,
      images: []
    };
    const { container } = render(
      <AuthContext.Provider value={{ user: null }}>
        <MemoryRouter><ProductCard product={product}/></MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText('Photo unavailable')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Category illustration for Books and Study Materials/ })).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('link', { name: /Used course textbook/ }).getAttribute('href')).toBe('/product/listing-1');
  });
});
