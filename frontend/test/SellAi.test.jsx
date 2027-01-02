import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../src/services/api';
import Sell from '../src/pages/Sell-tailwind/pages/Sell/index';
import { useListingForm } from '../src/pages/Sell-tailwind/pages/Sell/useListingForm';

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn()
  }
}));

function DuplicateRequestHarness() {
  const { generateDescription } = useListingForm(false);
  return (
    <button onClick={() => {
      void generateDescription();
      void generateDescription();
    }}>
      Generate twice
    </button>
  );
}

describe('listing local assistance', () => {
  beforeEach(() => {
    api.post.mockResolvedValue({
      data: { data: { description: 'A clean, gently used textbook for campus study.' } }
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('uses the configured AI endpoint to fill a seller-editable description', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/sell']}>
        <Routes><Route path="/sell" element={<Sell/>}/></Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Product title'), 'Physics textbook');
    await user.type(screen.getByLabelText('Price (₹)'), '300');
    await user.selectOptions(screen.getByLabelText('Category'), 'Books and Study Materials');
    await user.selectOptions(screen.getByLabelText('Condition'), 'Good');
    await user.click(screen.getByRole('button', { name: 'Create description' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/ai/listing/description', {
      title: 'Physics textbook',
      category: 'Books and Study Materials',
      condition: 'Good',
      price: '300',
      location: ''
    }));
    await waitFor(() => expect(screen.getByLabelText('Description').value).toBe('A clean, gently used textbook for campus study.'));
  });

  it('explains when there is not enough local data for a price estimate', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        data: {
          suggestedPrice: null,
          minPrice: null,
          maxPrice: null,
          reason: 'There are no active campus listings with this category and condition yet, so there is not enough data for a local estimate.',
          comparableCount: 0
        }
      }
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/sell']}>
        <Routes><Route path="/sell" element={<Sell/>}/></Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Estimate from listings' }));
    expect((await screen.findByRole('status')).textContent).toContain('not enough data');
  });

  it('prevents duplicate AI requests while a request is in flight', async () => {
    let finishRequest;
    api.post.mockReturnValueOnce(new Promise((resolve) => { finishRequest = resolve; }));
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <DuplicateRequestHarness/>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Generate twice' }));
    expect(api.post).toHaveBeenCalledTimes(1);
    finishRequest({ data: { data: { description: 'Generated copy.' } } });
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
  });
});
