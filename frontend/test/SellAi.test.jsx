import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api from '../src/services/api';
import Sell from '../src/pages/Sell-tailwind/pages/Sell/index';

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn()
  }
}));

describe('listing AI assistance', () => {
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
    await user.click(screen.getByRole('button', { name: 'Generate with AI' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/ai/listing/description', {
      title: 'Physics textbook',
      category: 'Books and Study Materials',
      condition: 'Good',
      price: '300',
      location: ''
    }));
    await waitFor(() => expect(screen.getByLabelText('Description').value).toBe('A clean, gently used textbook for campus study.'));
  });

  it('shows provider configuration errors from the backend', async () => {
    api.post.mockRejectedValue({ message: 'AI provider rejected the configured credentials or model access (HTTP 401)' });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/sell']}>
        <Routes><Route path="/sell" element={<Sell/>}/></Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Generate with AI' }));
    expect((await screen.findByRole('alert')).textContent).toContain('AI provider rejected the configured credentials or model access (HTTP 401)');
  });
});
