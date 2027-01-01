import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CatalogueImage from '../src/components/CatalogueImage';

describe('catalogue product images', () => {
  afterEach(cleanup);

  it('lazy-loads the matched image and falls back to a category illustration when it fails', () => {
    const product = {
      name: 'Portable Bluetooth Speaker',
      category: 'Electronics & Accessories',
      imageUrl: 'https://res.cloudinary.com/example/image/upload/catalogue/speaker.jpg'
    };
    const { container } = render(<CatalogueImage product={product}/>);
    const image = container.querySelector('img');

    expect(image.getAttribute('src')).toBe(product.imageUrl);
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.className).toContain('object-cover');

    fireEvent.error(image);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Product photo unavailable')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Category illustration for Electronics & Accessories/ })).toBeTruthy();
  });
});
