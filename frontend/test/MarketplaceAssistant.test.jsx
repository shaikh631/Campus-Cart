import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../src/services/api';
import MarketplaceAssistant from '../src/components/MarketplaceAssistant';

vi.mock('../src/services/api', () => ({
  default: {
    post: vi.fn()
  }
}));

describe('marketplace assistant', () => {
  beforeEach(() => {
    api.post.mockResolvedValue({ data: { data: { answer: 'Use the marketplace filters to narrow listings.' } } });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('sends a question to local help and renders its response', async () => {
    const user = userEvent.setup();
    render(<MarketplaceAssistant/>);

    await user.click(screen.getByRole('button', { name: 'Open marketplace assistant' }));
    await user.type(screen.getByRole('textbox', { name: 'Ask the marketplace assistant' }), 'How do I find books?');
    await user.click(screen.getByRole('button', { name: 'Send question' }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/ai/chat', {
      messages: [
        { role: 'assistant', content: 'Ask about finding items or using Campus Cart. Replies use local help and listing data.' },
        { role: 'user', content: 'How do I find books?' }
      ]
    }));
    expect(await screen.findByText('Use the marketplace filters to narrow listings.')).toBeTruthy();
  });
});
