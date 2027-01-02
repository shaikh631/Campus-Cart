import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { PhotoUpload } from '../src/pages/Sell-tailwind/pages/Sell/PhotoUpload';
import ImageLightbox from '../src/pages/Sell-tailwind/pages/Sell/ImageLightbox';

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

function PhotoViewerHarness() {
  const [preview, setPreview] = useState(null);
  const file = new File(['photo'], 'campus-item.png', { type: 'image/png' });
  return (
    <>
      <PhotoUpload files={[file]} onSelect={() => {}} onPreview={(src, alt) => setPreview({ src, alt })}/>
      {preview && <ImageLightbox src={preview.src} alt={preview.alt} onClose={() => setPreview(null)}/>}
    </>
  );
}

afterEach(() => {
  cleanup();
  if (originalCreateObjectURL) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreateObjectURL });
  else delete URL.createObjectURL;
  if (originalRevokeObjectURL) Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: originalRevokeObjectURL });
  else delete URL.revokeObjectURL;
});

it('opens a selected photo at full size and closes the viewer with Escape', async () => {
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:campus-photo') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  render(<PhotoViewerHarness/>);

  await screen.findByAltText('Photo 1');
  fireEvent.click(screen.getByRole('button', { name: 'View photo 1 full size' }));
  const dialog = screen.getByRole('dialog', { name: 'Full-size image' });
  expect(dialog.querySelector('img').getAttribute('src')).toBe('blob:campus-photo');

  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});
