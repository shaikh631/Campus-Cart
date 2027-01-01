import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import CatalogueProductCard from '../src/components/CatalogueProductCard';

describe('catalogue product card', () => {
  afterEach(cleanup);

  it('labels demo catalogue products, uses a category illustration, and links only to catalogue details', () => {
    const product = {
          _id: 'catalogue-1',
          productSource: 'HUGGINGFACE',
          isDemoProduct: true,
          name: 'Wireless headphones',
          brand: 'Aptdot',
          category: 'Electronics & Accessories',
          availability: 'in_stock',
          inventoryQuantity: 3,
          price: '99.99',
          currency: 'USD',
          imageUrl: ''
        };
    const { container, rerender } = render(<MemoryRouter><CatalogueProductCard product={product}/></MemoryRouter>);

    expect(screen.getByText('Catalogue Product')).toBeTruthy();
    expect(screen.getByText('Product photo unavailable')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Category illustration for Electronics & Accessories/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Wireless headphones/ }).getAttribute('href')).toBe('/catalogue/catalogue-1');
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();

    rerender(<MemoryRouter><CatalogueProductCard product={{ ...product, imageUrl: 'https://example.test/unavailable.jpg' }}/></MemoryRouter>);
    const image = container.querySelector('img');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('decoding')).toBe('async');
    fireEvent.error(image);
    expect(screen.getByText('Product photo unavailable')).toBeTruthy();
  });
});
